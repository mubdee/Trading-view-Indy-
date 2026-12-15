"""QT FRACTAL V6.17.2 — port of its own engine (f_level, f_seq, plan ●) for backtesting.
Model A (stat): per layer, limit entry at TO after confirmation, SL = protected swing, TP = T50 capped by liquidity
               (exactly the script's built-in stats; unresolved at round end -> closed at round-end close).
Model B (plan ●): day plan (else 6h), entry at M5 close when 'พร้อมเข้า ●' turns on.
PSP is not ported (confirmation = SSMT only, or switched off). DXY SMT off (default)."""
import sys, argparse
import numpy as np
import pandas as pd
from qtcore_bt import load_histdata, resample, rma_atr, NY
from parts2 import frame

MNSW, MNJD, MXQ1 = 5.0, 25.0, 1.5


def nytime(idx):
    ny = idx.tz_convert(NY)
    nyM = ((ny.hour * 60 + ny.minute + 360) % 1440).to_numpy()
    t6 = (idx + pd.Timedelta(hours=6)).tz_convert(NY)
    return nyM, t6.day.to_numpy(), t6.dayofweek.to_numpy()   # dayofweek: Mon=0


def qx(L, nyM, dId, dw):
    if L == 1:
        q = np.where(dw == 0, 0, np.where(dw == 1, 1, np.where(dw == 2, 2, 3))); cid = np.zeros_like(q)
        # week id: change when Monday starts (q<q[1] handled in engine)
    elif L == 2:
        q = nyM // 360; cid = dId
    elif L == 3:
        q = (nyM % 360) // 90; cid = dId * 10 + nyM // 360
    else:
        q = ((nyM % 90) * 2) // 45; cid = dId * 100 + nyM // 90
    return q.astype(int), cid.astype(int)


def level(df, L):
    O, H, Lo, C = (df[k].to_numpy() for k in "ohlc")
    n = len(C)
    nyM, dId, dw = nytime(df.index)
    q, cid = qx(L, nyM, dId, dw)
    at = rma_atr(H, Lo, C, {1: 120, 2: 24, 3: 72, 4: 18}[L])
    out = {k: np.full(n, np.nan) for k in ("tOp", "tgt", "sl", "rH", "rL")}
    for k in ("q", "md", "typ", "b", "res", "fs", "dr", "rid"):
        out[k] = np.zeros(n, dtype=int)
    trades = []
    r1H = r1L = r2H = r2L = tO2 = tOp = rH = rL = av = lqT = mHi = mLo = aH = aL = cH = cL = pcH = pcL = np.nan
    md = fs = typ = res = 0; vld = ds = wk = wd = ent = False
    q1V, q1S, exV, exK = [], [], [], []
    nN = [0] * 4; pT = [np.nan] * 12
    rid = 0; tr = None
    for i in range(n):
        nc = i == 0 or cid[i] != cid[i - 1] or (L == 1 and q[i] < q[i - 1])
        nq = (not nc) and q[i] != q[i - 1]
        sn = cid[i] % 10 if L == 3 else (cid[i] % 100) // 4 if L == 4 else 0
        cH1, cL1 = cH, cL
        if nc:
            if tr is not None:          # open trade at round end: close at last close
                tr["x"] = C[i - 1]; tr["xi"] = i - 1; tr["how"] = "end"; trades.append(tr); tr = None
            pcH, pcL = cH, cL
            if typ != 0 and md > 0 and not np.isnan(tOp) and not np.isnan(aH):
                dr0 = fs if typ == 1 else -fs
                k0 = (md - 1) * 2 + typ - 1
                if av > 0:
                    exV.append(max(aH - tOp if dr0 > 0 else tOp - aL, 0.0) / av); exK.append(k0)
                if len(exV) > 300: exV.pop(0); exK.pop(0)
                nN[k0] += 1
                for kk in range(4):
                    ty = nN[kk] < 5
                    if kk == k0 or (ty and kk % 2 == k0 % 2):
                        so = sorted(v for v, kx in zip(exV, exK) if (kx % 2 == kk % 2 if ty else kx == kk))
                        sz = len(so)
                        for j in range(3):
                            pT[kk * 3 + j] = so[max(int(np.ceil(sz * 0.25 * (j + 1))) - 1, 0)] if sz else np.nan
            rid += 1
            vld = q[i] == 0
            r1H, r1L = H[i], Lo[i]
            r2H = r2L = tO2 = tOp = rH = rL = av = lqT = mHi = mLo = aH = aL = np.nan
            md = fs = typ = res = 0; ds = wk = wd = ent = False
            cH, cL = H[i], Lo[i]
        else:
            cH = max(cH, H[i]); cL = min(cL, Lo[i])
            if q[i] == 0:
                r1H = max(r1H, H[i]); r1L = min(r1L, Lo[i])
        if q[i] == 1 and np.isnan(tO2):
            tO2, r2H, r2L = O[i], H[i], Lo[i]
            if vld:
                q1R = r1H - r1L
                q1T = [v for v, s in zip(q1V, q1S) if s == sn]
                wd = MXQ1 > 0 and len(q1T) >= 5 and q1R > MXQ1 * np.median(q1T)
                q1V.append(q1R); q1S.append(sn)
                if len(q1V) > 80: q1V.pop(0); q1S.pop(0)
            if md == 0 and vld:
                md, tOp, rH, rL = 1, O[i], r1H, r1L
                aH = aL = np.nan
        elif q[i] == 1:
            r2H = max(r2H, H[i]); r2L = min(r2L, Lo[i])
        if nq:
            pq = q[i - 1]
            if typ == 0 and fs != 0 and pq == (2 if md == 2 else 1):
                typ = 1 if (C[i - 1] > rL if fs == 1 else C[i - 1] < rH) else 2
                av = at[i - 1]
                d0 = fs if typ == 1 else -fs
                if d0 > 0:
                    lqT = pcH if cH1 < pcH else (cH1 if typ == 1 else np.nan)
                else:
                    lqT = pcL if cL1 > pcL else (cL1 if typ == 1 else np.nan)
                wk = typ == 1 and MNJD > 0 and ((C[i - 1] - rL) if fs == 1 else (rH - C[i - 1])) < (rH - rL) * MNJD / 100
            if md == 1 and fs == 0 and pq == 1:
                md = 2; tOp = tO2; rH, rL = r2H, r2L
                mHi = mLo = aH = aL = np.nan
        inM = (md == 1 and q[i] == 1) or (md == 2 and q[i] == 2)
        if inM and not np.isnan(rH):
            sm = (rH - rL) * MNSW / 100
            nH = H[i] > rH + sm and (np.isnan(mHi) or H[i] > mHi)
            nL = Lo[i] < rL - sm and (np.isnan(mLo) or Lo[i] < mLo)
            mHi = H[i] if np.isnan(mHi) else max(mHi, H[i])
            mLo = Lo[i] if np.isnan(mLo) else min(mLo, Lo[i])
            if nH or nL:
                fs = (-1 if C[i] >= O[i] else 1) if (nH and nL) else (-1 if nH else 1)
            ds = mHi > rH + sm and mLo < rL - sm
        if typ != 0:
            aH = H[i] if np.isnan(aH) else max(aH, H[i]); aL = Lo[i] if np.isnan(aL) else min(aL, Lo[i])
        b = 0; tgt = sl = np.nan; dr = 0
        if typ != 0:
            dr = fs if typ == 1 else -fs
            b = 0 if (dr == 0 or np.isnan(tOp)) else dr * (2 if (C[i] > tOp if dr > 0 else C[i] < tOp) else 1)
            k = (md - 1) * 2 + typ - 1 if md > 0 else -1
            e50 = pT[max(k, 0) * 3 + 1] * av if k >= 0 else np.nan
            st = np.nan if (b == 0 or np.isnan(e50)) else tOp + (e50 if b > 0 else -e50)
            lq = (lqT if lqT > tOp else np.nan) if b > 0 else (lqT if lqT < tOp else np.nan) if b < 0 else np.nan
            tgt = lq if np.isnan(st) else st if np.isnan(lq) else (min(st, lq) if b > 0 else max(st, lq))
            sl0 = np.nan if dr == 0 else (mLo if dr > 0 else mHi)
            sl = np.nan if (np.isnan(sl0) or np.isnan(tOp)) else ((sl0 if sl0 < tOp else np.nan) if dr > 0 else (sl0 if sl0 > tOp else np.nan))
            if res == 0 and not ent and not np.isnan(sl) and not np.isnan(tgt):
                tch = Lo[i] <= tOp if dr > 0 else H[i] >= tOp
                opn = O[i] <= tOp if dr > 0 else O[i] >= tOp
                hT = H[i] >= tgt if dr > 0 else Lo[i] <= tgt
                hS = Lo[i] < sl if dr > 0 else H[i] > sl
                ent = tch and (opn or hS or not hT)
                if ent:
                    tr = dict(i=i, t=df.index[i], d=dr, e=tOp, sl=sl, tp=tgt, md=md, typ=typ,
                              fl=(1 if ds else 0) + (2 if (wd and md == 1) else 0) + (4 if wk else 0))
            if res == 0:
                if not np.isnan(sl) and (Lo[i] < sl if dr > 0 else H[i] > sl):
                    res = -1
                    if tr is not None: tr["x"] = sl; tr["xi"] = i; tr["how"] = "sl"; trades.append(tr); tr = None
                elif not np.isnan(tgt) and (H[i] >= tgt if dr > 0 else Lo[i] <= tgt):
                    res = 1 if ent else 2
                    if tr is not None: tr["x"] = tgt; tr["xi"] = i; tr["how"] = "tp"; trades.append(tr); tr = None
        o = out
        o["q"][i], o["md"][i], o["typ"][i], o["b"][i], o["res"][i], o["dr"][i], o["rid"][i] = q[i], md, typ, b, res, dr, rid
        o["fs"][i] = fs * (1 + (1 if ds else 0) + (2 if (wd and md == 1) else 0) + (4 if wk else 0))
        o["tOp"][i], o["tgt"][i], o["sl"][i], o["rH"][i], o["rL"][i] = tOp, tgt, sl, rH, rL
    if tr is not None:
        tr["x"] = C[-1]; tr["xi"] = n - 1; tr["how"] = "end"; trades.append(tr)
    T = pd.DataFrame(trades)
    if len(T):
        risk = (T.e - T.sl).abs()
        T["risk"] = risk
        T["r"] = (T.x - T.e) * T.d / risk
    return pd.DataFrame(out, index=df.index), T


def seq(m5, q0, c0, nP, xh, xl, at):
    """f_seq on M5 (all decisions from previous closed bar). Returns per-bar arrays d, st(sx), ss, zT, zB, sl, rH, rL, ex."""
    O, H, Lo, C = (m5[k].to_numpy() for k in "ohlc")
    n = len(C)
    from qtcore_bt import pivot
    # pivots confirmed at bar j (value at j-nP)
    ph = np.full(n, np.nan); pl = np.full(n, np.nan)
    for j in range(2 * nP, n):
        c = j - nP
        w = H[c - nP:j + 1]
        if H[c] == w.max() and (w[:nP] < H[c]).all() and (w[nP + 1:] <= H[c]).all(): ph[j] = H[c]
        w = Lo[c - nP:j + 1]
        if Lo[c] == w.min() and (w[:nP] > Lo[c]).all() and (w[nP + 1:] >= Lo[c]).all(): pl[j] = Lo[c]
    hh = pd.Series(H).rolling(nP + 1).max().to_numpy(); ll = pd.Series(Lo).rolling(nP + 1).min().to_numpy()
    R = {k: np.full(n, np.nan) for k in ("zT", "zB", "sl", "rH", "rL", "ex")}
    Rd = np.zeros(n, int); Rs = np.zeros(n, int); Rss = np.zeros(n, bool)
    lpH = lpL = np.nan
    vd = False; d = 0; st = 0; mq = 1; ss = False
    rH = rL = yH = yL = bH = bL = yBH = yBL = mH = mL = ex = lv = fT = fB = oT = oB = zT = zB = aM = eH = eL = np.nan
    fv = False
    nan = np.isnan
    for i in range(1, n):
        q = q0[i - 1]; c = c0[i - 1]; cprev = c0[i - 2] if i >= 2 else -1
        o1, h1, l1, k1, yh, yl = O[i - 1], H[i - 1], Lo[i - 1], C[i - 1], xh[i - 1], xl[i - 1]
        if not nan(ph[i - 1]): lpH = ph[i - 1]
        if not nan(pl[i - 1]): lpL = pl[i - 1]
        if c != cprev:
            vd = q == 0; d = 0; st = 0 if vd else 9; mq = 1; ss = False
            rH, rL, yH, yL = h1, l1, yh, yl
            bH = bL = yBH = yBL = mH = mL = eH = eL = ex = lv = fT = fB = zT = zB = np.nan
        elif vd and q == 0:
            rH = max(rH, h1); rL = min(rL, l1)
            yH = yh if nan(yH) else max(yH, yh); yL = yl if nan(yL) else min(yL, yl)
        if vd and q == 1:
            bH = h1 if nan(bH) else max(bH, h1); bL = l1 if nan(bL) else min(bL, l1)
            yBH = yh if nan(yBH) else max(yBH, yh); yBL = yl if nan(yBL) else min(yBL, yl)
        if vd and q == 2 and mq == 1 and d == 0:
            mq = 2; rH, rL, yH, yL = bH, bL, yBH, yBL
            mH = mL = eH = eL = np.nan
        if vd and q > mq and d == 0 and q >= 2 and st == 0:
            st = 9
        if vd and q == mq:
            mH = yh if nan(mH) else max(mH, yh); mL = yl if nan(mL) else min(mL, yl)
        if vd and q == mq and not nan(rH):
            sm = (rH - rL) * MNSW / 100
            nH = h1 > rH + sm and (nan(eH) or h1 > eH)
            nL = l1 < rL - sm and (nan(eL) or l1 < eL)
            eH = h1 if nan(eH) else max(eH, h1); eL = l1 if nan(eL) else min(eL, l1)
            sd = (-1 if k1 >= o1 else 1) if (nH and nL) else -1 if nH else 1 if nL else 0
            if sd != 0 and sd != d:
                d = sd; st = 2; ex = zT = zB = np.nan; fv = False
            elif st in (5, 6) and (l1 < ex if d > 0 else h1 > ex):
                st = 2; zT = zB = np.nan; fv = False
        if d != 0 and st in (2, 5, 6):
            ss = (mL >= yL) if d > 0 else (mH <= yH)   # ssInv false (gold vs silver)
        if st == 2:
            nx = nan(ex) or (l1 < ex if d > 0 else h1 > ex)
            if nx and q > mq:
                st = 8
            elif nx:
                ex = l1 if d > 0 else h1
                hf = (ex + (rH if d > 0 else rL)) / 2
                if d > 0:
                    lv = lpH if (not nan(lpH) and lpH > l1 and lpH <= hf) else min(hh[i - 3] if i >= 3 else hf, hf)
                else:
                    lv = lpL if (not nan(lpL) and lpL < h1 and lpL >= hf) else max(ll[i - 3] if i >= 3 else hf, hf)
                fT = fB = oT = oB = np.nan
                for j in range(1, 7):
                    ii = i - j
                    if ii < 1: break
                    if (C[ii] < O[ii]) if d > 0 else (C[ii] > O[ii]):
                        okH = H[ii] - Lo[ii] <= 3.0 * at[ii]
                        okS = (Lo[ii] < Lo[ii - 1]) if d > 0 else (H[ii] > H[ii - 1])
                        if okH and okS: oT, oB = H[ii], Lo[ii]
                        break
            else:
                if i >= 4:
                    if d > 0 and l1 - H[i - 4] >= 0.1 * at[i - 1]: fT, fB = l1, H[i - 4]
                    elif d < 0 and Lo[i - 4] - h1 >= 0.1 * at[i - 1]: fT, fB = Lo[i - 4], h1
            if st == 2 and not nx and (k1 > lv if d > 0 else k1 < lv) and (not nan(fT) or abs(k1 - o1) >= 0.6 * at[i - 1]):
                st = 5; fv = not nan(fT)
                zT, zB = (fT, fB) if fv else (oT, oB); aM = at[i - 1]
        elif st in (5, 6):
            if (l1 < ex if d > 0 else h1 > ex): st = 8
            elif (h1 >= rH if d > 0 else l1 <= rL): st = 7
            elif fv and (k1 < zB if d > 0 else k1 > zT): fv = False; zT, zB = oT, oB; st = 5
            elif st == 5 and not nan(zT) and (l1 <= zT if d > 0 else h1 >= zB): st = 6
        sx = st
        if st in (5, 6) and not nan(zT):
            sx = ((2 if q0[i] == mq else 8) if (Lo[i] < ex if d > 0 else H[i] > ex) else
                  7 if (H[i] >= rH if d > 0 else Lo[i] <= rL) else
                  6 if (Lo[i] <= zT if d > 0 else H[i] >= zB) else st)
        sv = ss and not (q0[i] == mq and ((xl[i] < yL) if d > 0 else (xh[i] > yH)))
        ro = c0[i] != c
        if d > 0:
            ot = zB if nan(oB) else min(oB, zB if fv else oB)
        else:
            ot = zT if nan(oT) else max(oT, zT if fv else oT)
        bf = 0.3 * (0 if nan(aM) else aM); am = 0 if nan(aM) else aM
        if nan(ex) or nan(zT): slv = ex
        elif d > 0: slv = (min(ot, ex) - bf) if ot - ex <= am else ot - bf
        else: slv = (max(ot, ex) + bf) if ex - ot <= am else ot + bf
        Rd[i] = 0 if ro else d; Rs[i] = 0 if ro else sx; Rss[i] = sv and not ro
        R["zT"][i], R["zB"][i], R["sl"][i], R["ex"][i] = zT, zB, slv, ex
        R["rH"][i], R["rL"][i] = (np.nan, np.nan) if ro else (rH, rL)
        R["aM"] = R.get("aM", np.full(n, np.nan)); R["aM"][i] = aM
    R["d"], R["st"], R["ss"] = Rd, Rs, Rss
    return R


def align_h1(h1lv, m5idx, shift=1):
    """value of H1 level as of last CLOSED H1 bar (lookahead_on + [1])."""
    s = h1lv.copy(); s.index = s.index + pd.Timedelta(hours=1)   # available at close
    return s.reindex(m5idx, method="ffill")


def build(main, pair):
    m1 = load_histdata(main); p1 = load_histdata(pair)
    m5 = resample(m1, "5min"); p5 = resample(p1, "5min").reindex(m5.index, method="ffill")
    h1 = resample(m1, "60min")
    D = frame(m1, "D")
    return m1, m5, p5, h1, D


def run(m5, p5, h1, D, cfg):
    W, wT = level(h1, 1)
    Dl, dT = level(h1, 2)
    S, sT = level(m5, 3)
    U, uT = level(m5, 4)
    stat = {"W": wT, "D": dT, "6h": sT, "90m": uT}
    idx = m5.index
    w = align_h1(W, idx); dd = align_h1(Dl, idx)
    nyM, dId, dw = nytime(idx)
    at = rma_atr(m5.h.to_numpy(), m5.l.to_numpy(), m5.c.to_numpy(), 14)
    xh, xl = p5.h.to_numpy(), p5.l.to_numpy()
    qa, ca = qx(2, nyM, dId, dw); qb, cb = qx(3, nyM, dId, dw); qe, ce = qx(4, nyM, dId, dw)
    sqD = seq(m5, qa, ca, 4, xh, xl, at); sq6 = seq(m5, qb, cb, 2, xh, xl, at); sq9 = seq(m5, qe, ce, 1, xh, xl, at)
    # daily trend (EMA20 on D, prior completed day) and ADR(14)
    e = D.c.ewm(span=20, adjust=False).mean()
    tr = np.where((D.c > e) & (e > e.shift(3)), 1, np.where((D.c < e) & (e < e.shift(3)), -1, 0))
    trS = pd.Series(tr, index=D.index).shift(1); adrS = (D.h - D.l).rolling(14).mean().shift(1)
    dstart = D.index
    trD = trS.reindex(idx, method="ffill").fillna(0).to_numpy().astype(int)
    adr = adrS.reindex(idx, method="ffill").to_numpy()
    # running day high/low (trading day 17:00 NY)
    dayid = np.searchsorted(dstart.values, idx.values, side="right")
    g = pd.Series(dayid, index=idx)
    dHi = m5.h.groupby(g.values).cummax().to_numpy(); dLo = m5.l.groupby(g.values).cummin().to_numpy()
    O, H, Lo, C = (m5[k].to_numpy() for k in "ohlc")
    dTv, dRS, dB, dTO, dSL, d50, dFS, dq, dMD = (dd[k].to_numpy() for k in ("typ", "res", "b", "tOp", "sl", "tgt", "fs", "q", "md"))
    wTv, wRS, wB = (w[k].to_numpy() for k in ("typ", "res", "b"))
    sTv, sRS, sB, sTO, sSL, s50, sFS, sq_, sMD = (S[k].to_numpy() for k in ("typ", "res", "b", "tOp", "sl", "tgt", "fs", "q", "md"))
    uTv, uRS, uB, uTO = (U[k].to_numpy() for k in ("typ", "res", "b", "tOp"))
    dTv = np.nan_to_num(dTv).astype(int); wTv = np.nan_to_num(wTv).astype(int)
    dRS = np.nan_to_num(dRS).astype(int); wRS = np.nan_to_num(wRS).astype(int)
    dB = np.nan_to_num(dB).astype(int); wB = np.nan_to_num(wB).astype(int)
    dFS = np.nan_to_num(dFS).astype(int); dq = np.nan_to_num(dq).astype(int); dMD = np.nan_to_num(dMD).astype(int)

    def fg(f, bit):
        a = abs(int(f)) - 1
        return a > 0 and (a // bit) % 2 == 1

    def sqN(o, i):
        d = o["d"][i]
        if o["st"][i] != 6 or np.isnan(o["zT"][i]) or np.isnan(o["sl"][i]): return False
        zT, zB, sl, am = o["zT"][i], o["zB"][i], o["sl"][i], o["aM"][i]
        if not np.isnan(am) and zT - zB > 3.0 * am: return False
        return C[i] <= zT + 0.25 * (zT - sl) if d > 0 else C[i] >= zB - 0.25 * (sl - zB)

    inv = {"D": [np.nan, False, False, False], "6": [np.nan, False, False, False], "9": [np.nan, False, False, False]}

    def inv3(key, o, i, tv):
        st_ = inv[key]
        ex = o["ex"][i]
        if (np.isnan(st_[0]) != np.isnan(ex)) or (not np.isnan(ex) and ex != st_[0]):
            inv[key] = st_ = [ex, False, False, False]
        d = o["d"][i]
        if d != 0 and o["st"][i] == 6: st_[3] = True
        if st_[3] and d != 0 and o["st"][i] in (5, 6) and not np.isnan(tv):
            if (C[i] > max(tv, np.nan_to_num(o["zT"][i], nan=tv))) if d > 0 else (C[i] < min(tv, np.nan_to_num(o["zB"][i], nan=tv))):
                st_[1] = True
            elif st_[1] and (C[i] < tv if d > 0 else C[i] > tv):
                st_[2] = True
        return st_[2]

    def inPh(q, md):
        return (q in (2, 3)) if md == 2 else (q in (1, 2))

    trades = []; pos = None; last_sig = False
    cf = cfg
    for i in range(300, len(C)):
        # manage open position (SL first)
        if pos is not None:
            d = pos["d"]
            if (Lo[i] <= pos["sl"]) if d > 0 else (H[i] >= pos["sl"]):
                pos.update(x=pos["sl"], how="sl")
            elif (H[i] >= pos["tp"]) if d > 0 else (Lo[i] <= pos["tp"]):
                pos.update(x=pos["tp"], how="tp")
            elif dayid[i] != pos["day"]:
                pos.update(x=C[i - 1], how="eod")
            if "x" in pos:
                trades.append(pos); pos = None
        cfW = (1 if wB[i] > 0 else -1) if (wTv[i] != 0 and wRS[i] != -1) else 0
        cfD = (1 if dB[i] > 0 else -1) if (dTv[i] != 0 and dRS[i] == 0) else 0
        cf6 = (1 if sB[i] > 0 else -1) if (sTv[i] != 0 and sRS[i] == 0) else 0
        bsD = cfD if cfD else ((1 if dFS[i] > 0 else -1) if (dRS[i] == 0 and dFS[i] != 0) else 0)
        bs6 = cf6 if cf6 else ((1 if sFS[i] > 0 else -1) if (sRS[i] == 0 and sFS[i] != 0) else 0)
        ow = lambda t, rs, b: ((1 if b > 0 else -1) if (t != 0 and rs in (0, 2)) else 0)
        owD, ow6, ow9 = ow(dTv[i], dRS[i], dB[i]), ow(sTv[i], sRS[i], sB[i]), ow(uTv[i], uRS[i], uB[i])
        dD, d6, d9 = sqD["d"][i], sq6["d"][i], sq9["d"][i]
        lvD = abs(dRS[i]) != 1 and (dD == 0 or owD != -dD)
        lv6 = abs(sRS[i]) != 1 and (d6 == 0 or ow6 != -d6)
        lv9 = abs(uRS[i]) != 1 and (d9 == 0 or ow9 != -d9)
        cxD = dD != 0 and cfW != -dD
        cx6 = d6 != 0 and bsD != -d6
        cx9 = d9 != 0 and bsD != -d9 and bs6 != -d9
        mn6 = not inPh(dq[i], dMD[i]); mn9 = not inPh(sq_[i], sMD[i])
        iv3D = inv3("D", sqD, i, dTO[i]); iv36 = inv3("6", sq6, i, sTO[i]); iv39 = inv3("9", sq9, i, uTO[i])
        conf = (lambda o: (not cf["ssReq"]) or bool(o["ss"][i]))
        seqOK = lambda o: sqN(o, i) if cf["seq"] else (o["d"][i] != 0)
        trgD = lvD and seqOK(sqD) and conf(sqD) and (cxD or not cf["ctx"]) and not iv3D
        trg6 = lv6 and seqOK(sq6) and conf(sq6) and (cx6 or not cf["ctx"]) and (not mn6 or not cf["phase"]) and not iv36
        trg9 = lv9 and seqOK(sq9) and conf(sq9) and (cx9 or not cf["ctx"]) and (not mn9 or not cf["phase"]) and not iv39
        plDk = dTv[i] != 0 and dRS[i] == 0
        plSk = sTv[i] != 0 and sRS[i] == 0 and cf["use6"]
        if not cf["useD"]: plDk = False
        plB = dB[i] if plDk else (sB[i] if plSk else 0)
        plD = 1 if plB > 0 else -1 if plB < 0 else 0
        if plD == 0 or pos is not None:
            last_sig = False; continue
        plS = (1 if sB[i] > 0 else -1) if (sTv[i] != 0 and sRS[i] == 0) else 0
        plTO = dTO[i] if plDk else sTO[i]; plSL = dSL[i] if plDk else sSL[i]; plTP = d50[i] if plDk else s50[i]
        plF = dFS[i] if plDk else (int(sFS[i]) if plSk else 0)
        plQ = fg(plF, 1) or fg(plF, 2) or fg(plF, 4)
        plAd = (not np.isnan(adr[i])) and ((plTP > dLo[i] + adr[i]) if plD > 0 else (plTP < dHi[i] - adr[i]))
        X = []
        if cf["wX"] and cfW == -plD: X.append("W")
        if cf["d6X"] and plDk and plS == -plD: X.append("6")
        if cf["qX"] and plQ: X.append("Q")
        if cf["adX"] and plAd: X.append("A")
        if cf["trX"] and trD[i] == -plD: X.append("T")
        plIn = abs(plB) == 1 or not cf["side"]
        if cf["seq"] or cf["ssReq"]:
            cands = [(plDk and trgD and dD == plD, sqD), (trg6 and d6 == plD, sq6), (trg9 and d9 == plD, sq9)]
            if not cf["u9"]: cands = cands[:2]
            plO = next((o for ok, o in cands if ok), None)
            plU = plO is not None
        else:
            plO = None; plU = True
        slx = plO["sl"][i] if (plO is not None and not np.isnan(plO["sl"][i]) and cf["seqSL"]) else plSL
        tp = plTP
        if cf.get("tpMode") and cf["tpMode"] != "t50":
            tp = cf["tpFn"](i, plD, C[i])
        if np.isnan(slx) or np.isnan(tp): last_sig = False; continue
        rk = C[i] - slx if plD > 0 else slx - C[i]
        rw = tp - C[i] if plD > 0 else C[i] - tp
        rr = rw / rk if (rk > 0 and rw > 0) else np.nan
        ok = plIn and plU and not X and (cf["rrMin"] <= 0 or (not np.isnan(rr) and rr >= cf["rrMin"]))
        if cf.get("extra") and ok: ok = cf["extra"](i, plD)
        if ok and not last_sig and rk > 0.1 * at[i] and rk < 6 * at[i] * 12 ** 0.5:
            pos = dict(i=i, t=idx[i], d=plD, e=C[i], sl=slx, tp=tp, day=dayid[i], lay="D" if plDk else "6h",
                       src=("-" if plO is None else "seq"), rr=rr)
        last_sig = ok
    if pos is not None:
        pos.update(x=C[-1], how="end"); trades.append(pos)
    T = pd.DataFrame(trades)
    if len(T):
        T["risk"] = (T.e - T.sl).abs(); T["r"] = (T.x - T.e) * T.d / T.risk
    return T, stat


DEF = dict(seq=True, ssReq=True, ctx=True, phase=True, useD=True, use6=True, u9=True, seqSL=True,
           wX=True, d6X=True, qX=True, adX=True, trX=False, side=True, rrMin=1.5)


def st(T, sp, col="r"):
    if T is None or len(T) == 0: return dict(n=0, R=0.0, Rsp=0.0, win=0.0, pf=0.0, dd=0.0)
    r = T[col].to_numpy(); rs = r - sp / T.risk.to_numpy()
    eq = np.cumsum(rs); dd = (np.maximum.accumulate(eq) - eq).max()
    g = rs[rs > 0].sum(); l = -rs[rs < 0].sum()
    return dict(n=len(r), R=round(r.sum(), 1), Rsp=round(rs.sum(), 1), win=round((r > 0).mean() * 100, 1),
                pf=round(g / l, 2) if l else 99, dd=round(dd, 1))
