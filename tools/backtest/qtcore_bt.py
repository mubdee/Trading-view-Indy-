"""QT CORE V1.2 backtester (Python port of tradingview/qt-core/qt-core-dev.pine).

Data: histdata.com Generic ASCII M1 (EST fixed UTC-5, "YYYYMMDD HHMMSS;O;H;L;C;V").
Runs on M5 bars built from M1. Pair (SSMT) data is aligned by timestamp and forward-filled.
Trade results are in R (risk = |entry - SL|). Spread is charged once per trade as spread / risk.
Same-bar ambiguity: SL first, then TP (conservative). After TP1 half is closed and SL moves to entry.
"""
import sys, math, json, argparse
from dataclasses import dataclass, field
from datetime import timezone, timedelta
import numpy as np
import pandas as pd

NY = "America/New_York"


# ─────────────────────────── data ───────────────────────────
def load_histdata(path):
    df = pd.read_csv(path, sep=";", header=None, names=["dt", "o", "h", "l", "c", "v"], dtype={"dt": str})
    t = pd.to_datetime(df["dt"], format="%Y%m%d %H%M%S") + pd.Timedelta(hours=5)  # EST fixed → UTC
    df.index = t.dt.tz_localize("UTC")
    return df[["o", "h", "l", "c"]].astype(float)


def resample(df, rule, origin=None):
    kw = dict(label="left", closed="left")
    if origin is not None:
        kw["origin"] = origin
    r = df.resample(rule, **kw).agg({"o": "first", "h": "max", "l": "min", "c": "last"}).dropna()
    return r


def h4_bars(m1):
    # TradingView forex H4 bars start at 17:00 New York
    ny = m1.tz_convert(NY)
    r = ny.resample("4h", label="left", closed="left", offset="1h").agg({"o": "first", "h": "max", "l": "min", "c": "last"}).dropna()
    return r.tz_convert("UTC")


# ─────────────────────────── helpers ───────────────────────────
def rma_atr(h, l, c, n=14):
    tr = np.empty(len(c))
    tr[0] = h[0] - l[0]
    tr[1:] = np.maximum(h[1:] - l[1:], np.maximum(abs(h[1:] - c[:-1]), abs(l[1:] - c[:-1])))
    out = np.full(len(c), np.nan)
    if len(c) >= n:
        out[n - 1] = tr[:n].mean()
        for i in range(n, len(c)):
            out[i] = (out[i - 1] * (n - 1) + tr[i]) / n
    return out


def pivot(src, i, L, high=True):
    """Pine ta.pivothigh/low evaluated at bar i → value of bar i-L if pivot else nan."""
    p = i - L
    if p - L < 0 or i >= len(src):
        return np.nan
    v = src[p]
    for k in range(p - L, i + 1):
        if k == p:
            continue
        if high and (src[k] > v or (k > p and src[k] == v)):
            return np.nan
        if not high and (src[k] < v or (k > p and src[k] == v)):
            return np.nan
    return v


def f_lt(a, b):
    if a < 0 or b < 0:
        return 0
    if a == b:
        return 1
    return 2 if (a == 3 and b == 0) or (a == 0 and b == 3) else 0


def f_pr(x, y):
    return x > 0 and y > 0 and not (x == 2 and y == 2)


def f_chain(a, b, c, d):
    k1, k2, k3 = f_lt(a, b), f_lt(b, c), f_lt(c, d)
    ok4 = k1 > 0 and k2 > 0 and k3 > 0 and (k1 == 2) + (k2 == 2) + (k3 == 2) <= 1
    n = 4 if ok4 else 3 if (f_pr(k1, k2) or f_pr(k2, k3)) else 2 if (k1 > 0 or k2 > 0 or k3 > 0) else 1
    return n


# ─────────────────────────── state types ───────────────────────────
@dataclass
class Sd:
    m: float = np.nan; mb: float = np.nan; p: float = np.nan; pb: float = np.nan
    mP: float = np.nan; mbP: float = np.nan; pP: float = np.nan; pbP: float = np.nan
    xB: int = -1; xBP: int = -1; xL: float = np.nan


@dataclass
class Smt:
    st: int = 0; uid: int = -1; std: bool = False; hid: bool = False
    rM: float = np.nan; rP: float = np.nan; rMb: float = np.nan; rPb: float = np.nan
    mx: float = np.nan; px: float = np.nan; mbx: float = np.nan; pbx: float = np.nan
    ext: float = np.nan; extBar: int = -1; cisd: float = np.nan
    chAt: int = 0; qdAt: int = -1; bornT: int = 0; left: int = 0; cU: bool = False; pU: bool = False


@dataclass
class Ly:
    hi: Sd = field(default_factory=Sd); lo: Sd = field(default_factory=Sd)
    be: Smt = field(default_factory=Smt); bu: Smt = field(default_factory=Smt)
    id: int = -1


def nmax(a, b):
    if a != a:
        return b
    if b != b:
        return a
    return max(a, b)


DEF = dict(chainMin=3, toW=True, toD=True, toS=True, toM=False, toMin=2, dfrOn=True, dfrN=20, dfrLo=0.75, dfrHi=1.25,
           lyW=True, lyD=True, lyS=True, lyU=False, hidOn=True, ssLife=2, entOn=True, trgLy="D6", toReq=True, chReq=True,
           req2=False, dfrReq=False, trgC=True, trgP=True, slBuf=0.1, minRR=1.5, rrReq=True, fvgMin=0.3, qjOn=True, qjF=0.618,
           obOn=True, obMaxH=3.0, msOn=True, qmOn=True, msLen=3, obReq=False, msReq=False, msTp=False, tf="5min")


def run(m1, p1, cfg=None, spread=0.0):
    c_ = dict(DEF)
    c_.update(cfg or {})
    C = type("C", (), c_)
    m5 = resample(m1, C.tf)
    pm5 = resample(p1, C.tf).reindex(m5.index).ffill()
    m15 = resample(m1, "15min")
    h1 = resample(m1, "1h")
    h4 = h4_bars(m1)
    o, h, l, c = (m5[k].to_numpy() for k in "ohlc")
    pO, pH, pL, pC = (pm5[k].to_numpy() for k in "ohlc")
    T = m5.index
    tms = (T.asi8 // 10**6).astype(np.int64)
    ny = T.tz_convert(NY)
    nyM = ((ny.hour * 60 + ny.minute + 360) % 1440).to_numpy()
    d6 = (T + pd.Timedelta(hours=6)).tz_convert(NY)
    dId = d6.day.to_numpy()
    dw = d6.dayofweek.to_numpy()  # Mon=0 … Sun=6
    wk = d6.isocalendar().week.to_numpy()
    mo = d6.month.to_numpy()
    qW = np.where(dw == 0, 0, np.where(dw == 1, 1, np.where(dw == 2, 2, np.where(dw == 3, 3, -1))))
    qD = nyM // 360
    qS = (nyM % 360) // 90
    qU = ((nyM % 90) / 22.5).astype(int)

    # M15 helpers: index of the M15 bar that each M5 bar sits in
    m15i = m15.index.get_indexer(T.floor("15min"))
    o15, h15, l15, c15 = (m15[k].to_numpy() for k in "ohlc")
    atr15 = rma_atr(h15, l15, c15)
    h1i = h1.index.get_indexer(T.floor("1h"))
    h4i = np.searchsorted(h4.index.asi8, T.asi8, side="right") - 1
    HT = {1: h1, 4: h4}
    HI = {1: h1i, 4: h4i}

    LY = [Ly() for _ in range(4)]
    lyOn = [C.lyW, C.lyD, C.lyS, C.lyU]
    wto = tdo = sto = mto = np.nan
    dH = dL = np.nan; dCls = 0; dRt = np.nan; dW = []
    wH = wL = np.nan; psH = psL = np.nan
    buT, buB, beT, beB = [], [], [], []
    oz = []  # [top, bot, isSup, mitig, createdBar, tf]
    ml = []  # [p, k, tf]
    us = []  # [p, k, t]
    pSt = 0; pD = 0; pE = pSL = pT1 = pT2 = np.nan; pRisk = np.nan; pTag = ""; pIdx = -1
    trades = []
    jhA = jlA = jhB = jlB = np.nan; jd = 0; jst = 0; je = jsl = jt1 = jt2 = np.nan; jTag = ""
    jtrades = []
    hadTP1 = False; jHadTP1 = False
    prev_inCh = False
    last15 = -1
    lastH = {1: -1, 4: -1}
    uD_prev = None; uS_prev = None

    def close_trade(lst, d, e, risk, exit_px, tp1hit, tp1px, tag, t, kind):
        if tp1hit:
            r = 0.5 * d * (tp1px - e) / risk + 0.5 * d * (exit_px - e) / risk
        else:
            r = d * (exit_px - e) / risk
        lst.append(dict(t=str(t), d=d, e=e, risk=risk, r=r, r_sp=r - spread / risk, tag=tag, kind=kind))

    def f_side(d, r, s, roll, uid, i, li, pHo, pBo, chLen, q_d):
        mh = h[i] if s > 0 else -l[i]
        mbh = max(s * o[i], s * c[i]); mbl = min(s * o[i], s * c[i])
        if roll:
            d.mP, d.mbP, d.pP, d.pbP, d.xBP = d.m, d.mb, d.p, d.pb, d.xB
            d.m, d.mb, d.p, d.pb, d.xB, d.xL = mh, mbh, pHo, pBo, i, mbl
            if r.st == 1:
                r.st = 2; r.left = C.ssLife
            elif r.st == 2:
                r.left -= 1
                if r.left <= 0:
                    r.st = 0
        else:
            if mh > d.m:
                d.m = mh; d.xB = i; d.xL = mbl
            d.mb = nmax(d.mb, mbh); d.p = nmax(d.p, pHo); d.pb = nmax(d.pb, pBo)
        nw = False
        if r.st > 0:
            r.mx = nmax(r.mx, mh); r.px = nmax(r.px, pHo); r.mbx = nmax(r.mbx, mbh); r.pbx = nmax(r.pbx, pBo)
            if mh > r.ext:
                r.ext = mh; r.extBar = i; r.cisd = mbl; r.chAt = chLen; r.qdAt = q_d
        if d.mP == d.mP:
            sv = (d.m > d.mP) != (d.p > d.pP)
            hv = C.hidOn and ((d.mb > d.mbP) != (d.pb > d.pbP))
            if (sv or hv) and (r.st == 0 or r.uid != uid):
                nw = True
                r.st, r.uid, r.std, r.hid = 1, uid, sv, hv
                r.rM, r.rP, r.rMb, r.rPb = d.mP, d.pP, d.mbP, d.pbP
                r.mx, r.px, r.mbx, r.pbx = d.m, d.p, d.mb, d.pb
                r.ext, r.extBar, r.cisd = d.m, d.xB, d.xL
                r.chAt, r.qdAt, r.bornT, r.left, r.cU, r.pU = chLen, q_d, tms[i], C.ssLife, False, False
            elif (sv or hv) and r.st == 1:
                r.std = r.std or sv; r.hid = r.hid or hv
        if r.st > 0 and not nw:
            sOK = r.std and not (r.mx > r.rM and r.px > r.rP)
            hOK = r.hid and not (r.mbx > r.rMb and r.pbx > r.rPb)
            if sOK or hOK:
                r.std, r.hid = sOK, hOK
            else:
                r.st = 0

    def f_two(bear):
        for a in range(3):
            A = LY[a]; ra = A.be if bear else A.bu
            if lyOn[a] and ra.st > 0:
                for b in range(a + 1, 4):
                    B = LY[b]; rb = B.be if bear else B.bu
                    if lyOn[b] and rb.st > 0 and rb.bornT >= ra.bornT:
                        return ("W" if a == 0 else "D" if a == 1 else "6") + "→" + ("D" if b == 1 else "6" if b == 2 else "9")
        return ""

    def obD(H, Lw, O, Cl, at, n):
        # OB candle = n-2
        if n < 4:
            return None
        h2, l2 = H[n - 2], Lw[n - 2]
        hOK = C.obMaxH <= 0 or (at[n] == at[n] and h2 - l2 <= C.obMaxH * at[n])
        if Cl[n - 1] < O[n - 1] and H[n] < l2:
            if hOK and Cl[n - 1] < l2 and h2 > H[n - 3] and H[n - 4] <= h2:
                return (True, h2, l2)
        elif Cl[n - 1] > O[n - 1] and Lw[n] > h2:
            if hOK and Cl[n - 1] > h2 and l2 < Lw[n - 3] and Lw[n - 4] >= l2:
                return (False, h2, l2)
        return None

    def ob_add(sp, t_, b_, i, tf):
        for z in list(oz):
            if z[2] == sp and z[5] == tf and b_ <= z[0] and t_ >= z[1]:
                oz.remove(z)
        oz.append([t_, b_, sp, False, i, tf])
        if len(oz) > 60:
            oz.pop(0)

    atr5 = rma_atr(h, l, c)
    qm_state = {tf: dict(qH=np.nan, qHB=-1, qL=np.nan, qLB=-1, qmS=np.nan, qmSx=np.nan, qmB=np.nan, qmBx=np.nan) for tf in (1, 4)}

    def ms_process(tf, n):
        """process closed HTF bar n (Pine f_msE evaluated there, values offset [1])."""
        df = HT[tf]
        Hh, Ll, Oo, Cc = df["h"].to_numpy(), df["l"].to_numpy(), df["o"].to_numpy(), df["c"].to_numpy()
        bh = np.maximum(Oo, Cc); bl = np.minimum(Oo, Cc)
        L = C.msLen
        lo_ = max(0, n - 2 * L - 2)
        seg = slice(lo_, n + 1)
        a = pivot(bh[seg], n - lo_, L, True)
        v = pivot(bl[seg], n - lo_, L, False)
        ph = pivot(Hh[seg], n - lo_, L, True)
        pl = pivot(Ll[seg], n - lo_, L, False)
        S = qm_state[tf]; qs = qb = np.nan
        if ph == ph:
            if S["qH"] == S["qH"] and ph > S["qH"] and S["qLB"] > S["qHB"]:
                S["qmS"], S["qmSx"] = S["qH"], S["qL"]
            S["qH"], S["qHB"] = ph, n
        if pl == pl:
            if S["qL"] == S["qL"] and pl < S["qL"] and S["qHB"] > S["qLB"]:
                S["qmB"], S["qmBx"] = S["qL"], S["qH"]
            S["qL"], S["qLB"] = pl, n
        if S["qmS"] == S["qmS"] and Cc[n] < S["qmSx"]:
            qs = S["qmS"]; S["qmS"] = np.nan
        if S["qmB"] == S["qmB"] and Cc[n] > S["qmBx"]:
            qb = S["qmB"]; S["qmB"] = np.nan
        cc, hh, ll = Cc[n], Hh[n], Ll[n]
        for z in list(ml):
            if z[2] != tf:
                continue
            p, k = z[0], z[1]
            if k == 1 and cc > p:
                z[1] = -2
            elif k == -1 and cc < p:
                z[1] = 2
            elif (k in (-2, -3) and cc < p) or (k in (2, 3) and cc > p):
                ml.remove(z)
            elif (hh >= p) if k > 0 else (ll <= p):
                us.append([p, k, tnow[0]])
                if len(us) > 40:
                    us.pop(0)
                ml.remove(z)
        if C.msOn:
            if a == a: ml.append([a, 1, tf])
            if v == v: ml.append([v, -1, tf])
        if C.qmOn:
            if qs == qs: ml.append([qs, 3, tf])
            if qb == qb: ml.append([qb, -3, tf])
        while len(ml) > 120:
            ml.pop(0)

    tnow = [0]
    for i in range(len(c)):
        tnow[0] = tms[i]
        dayChg = i > 0 and dId[i] != dId[i - 1]
        chLen = f_chain(qW[i], qD[i], qS[i], qU[i])
        inCh = chLen >= C.chainMin
        uW = dId[i]; uD = dId[i] * 10 + qD[i]; uS = uD * 10 + qS[i]; uU = uS * 10 + qU[i]
        uDchg = uD_prev is not None and uD != uD_prev
        uSchg = uS_prev is not None and uS != uS_prev
        # True Open
        if i > 0 and wk[i] != wk[i - 1]: wto = np.nan
        if dayChg: tdo = np.nan
        if uDchg: sto = np.nan
        if i > 0 and mo[i] != mo[i - 1]: mto = np.nan
        if C.toW and wto != wto and dw[i] != 0: wto = o[i]
        if C.toD and tdo != tdo and qD[i] >= 1: tdo = o[i]
        if C.toS and sto != sto and qS[i] >= 1: sto = o[i]
        sides = [0 if v != v else (1 if c[i] > v else -1 if c[i] < v else 0) for v in (wto, tdo, sto, mto)]
        toUp = sum(1 for x in sides if x > 0); toDn = sum(1 for x in sides if x < 0)
        bias = -1 if toUp >= C.toMin and toDn < C.toMin else 1 if toDn >= C.toMin and toUp < C.toMin else 0
        # DFR
        inDfr = 120 <= nyM[i] < 360
        if C.dfrOn:
            if dayChg: dCls = 0; dRt = np.nan
            prevIn = i > 0 and 120 <= nyM[i - 1] < 360
            if inDfr and (not prevIn or dayChg):
                dH, dL = h[i], l[i]
            elif inDfr:
                dH, dL = max(dH, h[i]), min(dL, l[i])
            if not inDfr and prevIn and dH == dH:
                w = dH - dL
                md = float(np.median(dW)) if len(dW) >= 5 else np.nan
                dRt = w / md if md == md and md > 0 else np.nan
                dCls = 3 if dRt != dRt else 1 if dRt <= C.dfrLo else 2 if dRt >= C.dfrHi else 3
                dW.append(w)
                if len(dW) > C.dfrN: dW.pop(0)
        dfrOK = lambda qd: qd == 1 if dCls == 1 else qd == 2 if dCls == 2 else False
        # SSMT
        if pC[i] == pC[i]:
            for li in range(4):
                ly = LY[li]
                if lyOn[li]:
                    uid = (uW, uD, uS, uU)[li]
                    roll = ly.id == -1 or uid != ly.id
                    f_side(ly.hi, ly.be, 1, roll, uid, i, li, pH[i], max(pO[i], pC[i]), chLen, qD[i])
                    f_side(ly.lo, ly.bu, -1, roll, uid, i, li, -pL[i], max(-pO[i], -pC[i]), chLen, qD[i])
                    ly.id = uid
        twoBe, twoBu = f_two(True), f_two(False)
        # prev sequence
        if inCh and not prev_inCh:
            wH, wL = h[i], l[i]
        elif inCh:
            wH, wL = max(wH, h[i]), min(wL, l[i])
        if prev_inCh and not inCh and wH == wH:
            psH, psL = wH, wL
        prev_inCh = inCh
        # M15: FVG + OB from the last closed M15 bar
        n15 = m15i[i]
        atrF = atr15[n15 - 1] if n15 >= 1 else np.nan
        if n15 != last15 and n15 >= 4:
            last15 = n15
            k = n15 - 1
            if atrF == atrF:
                if l15[k] > h15[k - 2] and l15[k] - h15[k - 2] >= C.fvgMin * atrF:
                    buT.append(l15[k]); buB.append(h15[k - 2])
                    if len(buT) > 12: buT.pop(0); buB.pop(0)
                if h15[k] < l15[k - 2] and l15[k - 2] - h15[k] >= C.fvgMin * atrF:
                    beT.append(l15[k - 2]); beB.append(h15[k])
                    if len(beT) > 12: beT.pop(0); beB.pop(0)
            if C.obOn:
                r_ = obD(h15, l15, o15, c15, atr15, k)
                if r_: ob_add(r_[0], r_[1], r_[2], i, "15M")
        for j in range(len(buT) - 1, -1, -1):
            if l[i] <= buT[j]: buT.pop(j); buB.pop(j)
        for j in range(len(beT) - 1, -1, -1):
            if h[i] >= beB[j]: beT.pop(j); beB.pop(j)
        if C.obOn:
            r_ = obD(h, l, o, c, atr5, i)
            if r_: ob_add(r_[0], r_[1], r_[2], i, "5M")
            for z in list(oz):
                if i > z[4]:
                    if (h[i] > z[0]) if z[2] else (l[i] < z[1]):
                        oz.remove(z)
                    elif (h[i] >= z[1]) if z[2] else (l[i] <= z[0]):
                        z[3] = True
        # MSNR / QM
        if C.msOn or C.qmOn:
            for tf in (1, 4):
                n = HI[tf][i]
                if n != lastH[tf] and n >= 1:
                    if lastH[tf] != -1:
                        ms_process(tf, n - 1)
                    lastH[tf] = n
        # trade management
        if pSt in (3, 4):
            d = pD
            if dayChg:
                close_trade(trades, d, pE, pRisk, c[i - 1], pSt == 4, pT1, pTag, T[pIdx], "main"); pSt = -3
            elif pSt == 3:
                if (h[i] >= pSL) if d < 0 else (l[i] <= pSL):
                    close_trade(trades, d, pE, pRisk, pSL, False, pT1, pTag, T[pIdx], "main"); pSt = -1
                elif (l[i] <= pT2) if d < 0 else (h[i] >= pT2):
                    close_trade(trades, d, pE, pRisk, pT2, True, pT1, pTag, T[pIdx], "main"); pSt = 5
                elif (l[i] <= pT1) if d < 0 else (h[i] >= pT1):
                    pSt = 4
            else:
                if (h[i] >= pE) if d < 0 else (l[i] <= pE):
                    close_trade(trades, d, pE, pRisk, pE, True, pT1, pTag, T[pIdx], "main"); pSt = 6
                elif (l[i] <= pT2) if d < 0 else (h[i] >= pT2):
                    close_trade(trades, d, pE, pRisk, pT2, True, pT1, pTag, T[pIdx], "main"); pSt = 5
        # entry
        t0 = {"D6": 1, "WD6": 0, "69": 2}[C.trgLy]; t1i = 3 if C.trgLy == "69" else 2
        if C.entOn and pC[i] == pC[i] and pSt not in (3, 4) and i >= 3:
            pspBe = h[i-1] >= h[i-2] and h[i-1] > h[i] and o[i-1] != c[i-1] and pO[i-1] != pC[i-1] and (c[i-1] > o[i-1]) != (pC[i-1] > pO[i-1])
            pspBu = l[i-1] <= l[i-2] and l[i-1] < l[i] and o[i-1] != c[i-1] and pO[i-1] != pC[i-1] and (c[i-1] > o[i-1]) != (pC[i-1] > pO[i-1])
            done = False
            for li in range(t0, t1i + 1):
                ly = LY[li]
                if not lyOn[li]:
                    continue
                for k in (0, 1):
                    r = ly.be if k == 0 else ly.bu
                    s = 1 if k == 0 else -1
                    d = -s
                    if r.st > 0 and not done:
                        cis = C.trgC and not r.cU and i > r.extBar and s * c[i] < r.cisd
                        px1 = h[i-1] if s > 0 else -l[i-1]
                        aF = 0.0 if atrF != atrF else atrF
                        psp = C.trgP and not r.pU and (pspBe if s > 0 else pspBu) and i - 1 >= r.extBar and px1 >= r.ext - 0.5 * aF
                        if cis: r.cU = True
                        if psp: r.pU = True
                        two = twoBe if k == 0 else twoBu
                        okTO = not C.toReq or bias == d
                        okCh = not C.chReq or r.chAt >= C.chainMin
                        ok2 = not C.req2 or two != ""
                        okDF = not C.dfrReq or dfrOK(r.qdAt)
                        if (cis or psp) and okTO and okCh and ok2 and okDF:
                            e = c[i]
                            sw = s * r.ext if cis else (h[i-1] if s > 0 else l[i-1])
                            sl = sw + s * C.slBuf * aF
                            rk = s * (sl - e)
                            lo_, hi_ = min(sw, e), max(sw, e)
                            obHit = any(z[2] == (d < 0) and z[1] <= hi_ and z[0] >= lo_ for z in oz)
                            msHit = any((u[1] < 0 if d > 0 else u[1] > 0) and lo_ <= u[0] <= hi_ and u[2] >= tms[i] - 21600000 for u in us)
                            if rk > 0 and (not C.obReq or obHit) and (not C.msReq or msHit):
                                od = ly.lo if s > 0 else ly.hi
                                # nearest FVGs
                                a_ = b_ = np.nan
                                pool = [v for v in buT if v < e] if d < 0 else [v for v in beB if v > e]
                                pool.sort(reverse=(d < 0))
                                if pool: a_ = pool[0]
                                if len(pool) > 1: b_ = pool[1]
                                cand = [-od.mP if s > 0 else od.mP, psL if s > 0 else psH, a_, b_]
                                if C.msTp:
                                    mp = sorted([z[0] for z in ml if z[1] > 0 and z[0] > e]) if d > 0 else sorted([z[0] for z in ml if z[1] < 0 and z[0] < e], reverse=True)
                                    cand += mp[:2]
                                ds = sorted(x for x in ((d * (v - e)) for v in cand if v == v) if x > 0)
                                tp1 = tp2 = np.nan
                                for x in ds:
                                    if tp1 != tp1 and x / rk >= C.minRR:
                                        tp1 = x
                                    elif tp1 == tp1 and tp2 != tp2 and x > tp1:
                                        tp2 = x
                                if tp1 != tp1 and not C.rrReq:
                                    tp1 = ds[0] if ds else C.minRR * rk
                                if tp1 == tp1:
                                    done = True
                                    pD, pSt, pE, pSL, pRisk, pIdx = d, 3, e, sl, rk, i
                                    pT1 = e + d * tp1
                                    pT2 = e + d * (tp2 if tp2 == tp2 else 2 * tp1)
                                    pTag = ("tCISD" if cis else "PSP") + f" L{li}" + (" OB" if obHit else "") + (" MSNR" if msHit else "") + (" 2S" if two else "") + (" DFR" if dfrOK(r.qdAt) else "") + (" HID" if (r.hid and not r.std) else "")
        # Q3 Judas
        if C.qjOn:
            qa = 0 if qD[i] == 3 else 1
            if uDchg:
                jhA = jlA = jhB = jlB = np.nan
                if jst == 2: jst = -2
            if dayChg and jst in (3, 4):
                close_trade(jtrades, jd, je, abs(je - jsl), c[i - 1], jst == 4, jt1, jTag, T[i], "judas"); jst = -3
            if qS[i] == qa:
                jhA = h[i] if jhA != jhA else max(jhA, h[i]); jlA = l[i] if jlA != jlA else min(jlA, l[i])
            elif qS[i] == qa + 1:
                jhB = h[i] if jhB != jhB else max(jhB, h[i]); jlB = l[i] if jlB != jlB else min(jlB, l[i])
            if qS[i] == qa + 2 and i > 0 and qS[i - 1] == qa + 1 and jhA == jhA and jhB == jhB and jst not in (3, 4):
                cB = c[i - 1]
                up = jlB < jlA and jhB <= jhA and cB > jlA
                dn = jhB > jhA and jlB >= jlA and cB < jhA
                if up or dn:
                    f = 0.5 if qD[i] == 0 else C.qjF
                    jd = 1 if up else -1; jst = 2
                    jsl = jlB if up else jhB
                    je = cB + (jsl - cB) * f
                    jt1 = jhA if up else jlA
                    jt2 = jt1 + (jt1 - je)
                    jTag = ["Asia", "London", "NYAM", "NYPM"][qD[i]]
            elif jst == 2:
                if (l[i] <= je) if jd > 0 else (h[i] >= je):
                    if (l[i] <= jsl) if jd > 0 else (h[i] >= jsl):
                        close_trade(jtrades, jd, je, abs(je - jsl), jsl, False, jt1, jTag, T[i], "judas"); jst = -1
                    else:
                        jst = 3
                elif (h[i] >= jt1) if jd > 0 else (l[i] <= jt1):
                    jst = -2
            elif jst in (3, 4):
                rj = abs(je - jsl)
                if jst == 3 and ((l[i] <= jsl) if jd > 0 else (h[i] >= jsl)):
                    close_trade(jtrades, jd, je, rj, jsl, False, jt1, jTag, T[i], "judas"); jst = -1
                elif jst == 4 and ((l[i] <= je) if jd > 0 else (h[i] >= je)):
                    close_trade(jtrades, jd, je, rj, je, True, jt1, jTag, T[i], "judas"); jst = 6
                elif (h[i] >= jt2) if jd > 0 else (l[i] <= jt2):
                    close_trade(jtrades, jd, je, rj, jt2, True, jt1, jTag, T[i], "judas"); jst = 5
                elif (h[i] >= jt1) if jd > 0 else (l[i] <= jt1):
                    jst = 4
        uD_prev, uS_prev = uD, uS
    return pd.DataFrame(trades), pd.DataFrame(jtrades)


def stats(df, col="r"):
    if df is None or len(df) == 0:
        return dict(n=0)
    r = df[col].to_numpy()
    eq = np.cumsum(r)
    dd = float(np.max(np.maximum.accumulate(np.concatenate([[0], eq])) - np.concatenate([[0], eq])))
    gp, gl = r[r > 0].sum(), -r[r < 0].sum()
    return dict(n=len(r), win=round(float((r > 0).mean() * 100), 1), pf=round(float(gp / gl), 2) if gl > 0 else None,
                totR=round(float(r.sum()), 2), avgR=round(float(r.mean()), 3), maxDD=round(dd, 2))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("main"); ap.add_argument("pair")
    ap.add_argument("--spread", type=float, default=0.0)
    ap.add_argument("--cfg", default="{}")
    a = ap.parse_args()
    m1, p1 = load_histdata(a.main), load_histdata(a.pair)
    tr, jt = run(m1, p1, json.loads(a.cfg), a.spread)
    print("main", stats(tr), stats(tr, "r_sp"))
    print("judas", stats(jt), stats(jt, "r_sp"))
