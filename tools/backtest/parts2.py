"""Event study of every logic part (QT FRACTAL + common ICT parts) on every timeframe, executed on M1.

Same trade model for every part (so parts are comparable):
  zone / level parts  : limit at the near edge on first touch, SL at far edge (or level ± 1 ATR15 for lines)
  bar-close parts     : market at next M1 open after the signal bar closes, SL at the signal's wick ± 0.1 ATR15
  exits               : fixed RR 1 / 2 / 3, each checked separately, SL first on the same minute, else close 17:00 NY
Spread charged once per trade as spread / risk. Risk must be 0.1–4 ATR(M15).
Output: one row per trade (part, tf, year, kz, tdo side, r1 r2 r3, spread in R, MFE in R).
"""
import sys, argparse
import numpy as np
import pandas as pd
from qtcore_bt import load_histdata, resample, h4_bars, rma_atr, pivot, NY
from qf_parts import ob_zones, msnr_levels, crt, sweeps, psp

TFR = {"1": "1min", "5": "5min", "15": "15min", "60": "60min"}
TFMIN = {"1": 1, "5": 5, "15": 15, "60": 60, "240": 240, "D": 1440}


def frame(m1, tf):
    if tf == "240": return h4_bars(m1)
    if tf == "D":
        ny = m1.tz_convert(NY).tz_localize(None)
        sh = ny.copy(); sh.index = sh.index + pd.Timedelta(hours=7)        # 17:00 NY → next day 00:00
        r = sh.resample("1D", label="left", closed="left").agg({"o": "first", "h": "max", "l": "min", "c": "last"}).dropna()
        r.index = (r.index - pd.Timedelta(hours=7)).tz_localize(NY, ambiguous="NaT", nonexistent="shift_forward")
        return r[r.index.notna()].tz_convert("UTC")
    return resample(m1, TFR[tf])


def fvgs(df, at, kmin=0.3):
    H, L = df["h"].to_numpy(), df["l"].to_numpy()
    out = []
    for n in range(2, len(H)):
        if L[n] > H[n - 2] and L[n] - H[n - 2] >= kmin * at[n]: out.append((n, 1, L[n], H[n - 2]))     # bull gap: top, bottom
        if H[n] < L[n - 2] and L[n - 2] - H[n] >= kmin * at[n]: out.append((n, -1, L[n - 2], H[n]))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("main"); ap.add_argument("pair")
    ap.add_argument("--spread", type=float, default=0.3)
    ap.add_argument("--year", default="")
    ap.add_argument("--out", required=True)
    A = ap.parse_args(argv)
    m1 = load_histdata(A.main); p1 = load_histdata(A.pair)
    o, h, l, c = (m1[k].to_numpy() for k in "ohlc")
    T = m1.index; N = len(c)
    ny = T.tz_convert(NY); hr = ny.hour.to_numpy()
    dcode = pd.factorize((ny - pd.Timedelta(hours=17)).normalize())[0]
    ends = np.r_[np.flatnonzero(np.diff(dcode)), N - 1]
    last = np.repeat(ends, np.diff(np.r_[-1, ends]))
    # TDO: first open at/after 00:00 NY each trading day
    tdo = np.full(N, np.nan)
    mid = np.flatnonzero((hr == 0) & (np.r_[True, hr[:-1] != 0]))
    for s in mid:
        tdo[s:last[s] + 1] = o[s]
    # weekly true open: first open at/after Monday 18:00 NY (QT week Q2 open = Tue 06:00 Thai)
    wto = np.full(N, np.nan); dwk = ny.dayofweek.to_numpy()
    wst = np.flatnonzero((dwk == 0) & (hr == 18) & (np.r_[True, hr[:-1] != 18]))
    wk_id = pd.factorize((ny - pd.Timedelta(hours=17)).to_period("W-FRI").astype(str))[0] if False else None
    for k_, s0 in enumerate(wst):
        e0 = wst[k_ + 1] if k_ + 1 < len(wst) else N
        # valid until the week closes (Friday 17:00 NY) — next Monday start is a fine bound
        wto[s0:e0] = o[s0]
    # previous trading day H/L/O/C per minute
    dg = pd.DataFrame({"d": dcode, "h": h, "l": l, "o": o, "c": c}).groupby("d").agg(h=("h", "max"), l=("l", "min"), o=("o", "first"), c=("c", "last"))
    pv = dg.shift(1)
    pdh, pdl, pdo, pdc = (pv[k].to_numpy()[dcode] for k in ("h", "l", "o", "c"))
    # trend: yesterday's daily close vs SMA20 of daily closes (known at the day open)
    dcl = dg["c"]; sma = dcl.rolling(20).mean()
    tr_d = np.sign((dcl - sma).shift(1)).to_numpy()[dcode]
    kz = ((hr >= 2) & (hr < 5)) | ((hr >= 7) & (hr < 10))
    m15 = resample(m1, "15min")
    a15 = pd.Series(rma_atr(*(m15[k].to_numpy() for k in "hlc")), index=m15.index).shift(1)
    atr = a15.reindex(T, method="ffill").to_numpy()
    rows = []

    def trade(i, d, e, sl, part, tf, limit):
        if i >= N: return
        risk = (e - sl) * d
        a = atr[i]
        if not (risk > 0) or a != a or risk < 0.1 * a or risk > 4 * a: return
        j = last[i] + 1
        hh, ll, cc = h[i:j], l[i:j], c[i:j]
        if d > 0:
            sh = np.flatnonzero(ll <= sl); mfe_a = hh
        else:
            sh = np.flatnonzero(hh >= sl); mfe_a = -ll
        ks = sh[0] if len(sh) else len(cc)
        mfe = ((np.max(mfe_a[:ks + 1]) if d > 0 else np.max(mfe_a[:ks + 1])) - (e if d > 0 else -e)) / risk if ks < len(cc) else ((np.max(mfe_a)) - (e if d > 0 else -e)) / risk
        res = []
        for rr in (1.0, 2.0, 3.0):
            tp = e + d * rr * risk
            th = np.flatnonzero(hh >= tp) if d > 0 else np.flatnonzero(ll <= tp)
            if limit and len(th) and th[0] == 0:          # entry minute: TP only if it closes beyond
                ok = (cc[0] >= tp) if d > 0 else (cc[0] <= tp)
                if not ok: th = th[1:]
            kt = th[0] if len(th) else len(cc)
            if ks <= kt and ks < len(cc): res.append(-1.0)
            elif kt < len(cc): res.append(rr)
            else: res.append((cc[-1] - e) * d / risk)
        # liquidity TP: previous day high (buys) / low (sells) if it gives RR >= 1.5
        tgt = pdh[i] if d > 0 else pdl[i]
        rl = np.nan
        if tgt == tgt and (tgt - e) * d >= 1.5 * risk:
            th = np.flatnonzero(hh >= tgt) if d > 0 else np.flatnonzero(ll <= tgt)
            kt = th[0] if len(th) else len(cc)
            rl = -1.0 if (ks <= kt and ks < len(cc)) else ((tgt - e) * d / risk if kt < len(cc) else (cc[-1] - e) * d / risk)
        # partial: half at 1R then stop to entry, rest at 3R
        t1 = np.flatnonzero(hh >= e + d * risk) if d > 0 else np.flatnonzero(ll <= e - risk)
        k1 = t1[0] if len(t1) else len(cc)
        if ks <= k1 and ks < len(cc): rp = -1.0
        elif k1 >= len(cc): rp = (cc[-1] - e) * d / risk
        else:
            seg = slice(k1 + 1, len(cc))
            be = np.flatnonzero(ll[seg] <= e) if d > 0 else np.flatnonzero(hh[seg] >= e)
            t3 = np.flatnonzero(hh[seg] >= e + 3 * d * risk) if d > 0 else np.flatnonzero(ll[seg] <= e - 3 * risk)
            kb = be[0] if len(be) else 10**9; k3 = t3[0] if len(t3) else 10**9
            rest = 0.0 if kb <= k3 and kb < 10**9 else (3.0 if k3 < 10**9 else (cc[-1] - e) * d / risk)
            rp = 0.5 + 0.5 * rest
        pdir = 0 if pdc[i] != pdc[i] else (1 if (pdc[i] - pdo[i]) * d > 0 else -1)          # trade with yesterday's candle colour
        pmid = 0 if pdh[i] != pdh[i] else (1 if (e - (pdh[i] + pdl[i]) / 2) * d < 0 else -1)  # buy in lower half / sell in upper half of yesterday's range
        trd = 0 if tr_d[i] != tr_d[i] else int(tr_d[i] * d)
        side = 0 if tdo[i] != tdo[i] else (1 if (e - tdo[i]) * d < 0 else -1)
        wside = 0 if wto[i] != wto[i] else (1 if (e - wto[i]) * d < 0 else -1)
        rows.append((part, tf, T[i], d, bool(kz[i]), side, wside, pdir, pmid, trd, res[0], res[1], res[2], rl, rp, A.spread / risk, mfe))

    def idx_after(ts, tf):
        return T.searchsorted(ts + pd.Timedelta(minutes=TFMIN[tf]))

    def zone_touch(i0, d, near, far, part, tf, life):
        # first minute that touches `near`; vectorised
        j = min(i0 + life, N)
        if i0 >= j: return
        hit = np.flatnonzero(l[i0:j] <= near) if d > 0 else np.flatnonzero(h[i0:j] >= near)
        if len(hit):
            k = i0 + hit[0]
            trade(k, d, near, far - d * 0.1 * (atr[k] if atr[k] == atr[k] else 0), part, tf, True)

    F = {tf: frame(m1, tf) for tf in ("1", "5", "15", "60", "240", "D")}
    PF = {tf: (frame(p1, tf)) for tf in ("5", "15", "60", "240")}
    AT = {tf: rma_atr(*(F[tf][k].to_numpy() for k in "hlc")) for tf in F}
    DAY = 1440
    for tf in ("1", "5", "15", "60", "240"):
        for n, d, zt, zb in ob_zones(F[tf], AT[tf]):
            zone_touch(idx_after(F[tf].index[n], tf), d, zt if d > 0 else zb, zb if d > 0 else zt, "OB", tf, 5 * DAY)
    for tf in ("5", "15", "60", "240"):
        for n, d, top, bot in fvgs(F[tf], AT[tf]):
            zone_touch(idx_after(F[tf].index[n], tf), d, top if d > 0 else bot, bot if d > 0 else top, "FVG", tf, 3 * DAY)
    # FVG with displacement (middle candle body ≥ 70% of range) and FVG right after a sweep (sweep within 3 bars before)
    for tf in ("15", "60"):
        df = F[tf]; O_, H_, L_, C_ = (df[k].to_numpy() for k in "ohlc")
        sw = {}
        for n, d, wick in sweeps(df, AT[tf]): sw[n] = d
        for n, d, top, bot in fvgs(df, AT[tf]):
            rng = H_[n - 1] - L_[n - 1]
            disp = rng > 0 and abs(C_[n - 1] - O_[n - 1]) >= 0.7 * rng
            if not disp: continue
            i0 = idx_after(df.index[n], tf)
            zone_touch(i0, d, top if d > 0 else bot, bot if d > 0 else top, "FVG disp", tf, 3 * DAY)
            if any(sw.get(n - k) == d for k in range(1, 4)):
                zone_touch(i0, d, top if d > 0 else bot, bot if d > 0 else top, "Sweep+FVG disp", tf, 3 * DAY)
    for tf in ("15", "60", "240", "D"):
        df = F[tf]
        for n, k_, p in msnr_levels(df):
            i0 = idx_after(df.index[n], tf)
            if i0 >= N: continue
            d = -1 if k_ > 0 else 1
            j = min(i0 + 10 * DAY, N)
            hit = np.flatnonzero(h[i0:j] >= p) if d < 0 else np.flatnonzero(l[i0:j] <= p)
            if len(hit):
                k = i0 + hit[0]
                if atr[k] == atr[k]:
                    trade(k, d, p, p - d * atr[k], "QM" if abs(k_) == 3 else "MSNR", tf, True)
    for tf in ("15", "60", "240", "D"):
        for n, d, wick, tgt in crt(F[tf]):
            i = idx_after(F[tf].index[n], tf)
            if i < N: trade(i, d, o[i], wick - d * 0.1 * atr[i], "CRT", tf, False)
    for tf in ("5", "15", "60", "240"):
        for n, d, wick in sweeps(F[tf], AT[tf]):
            i = idx_after(F[tf].index[n], tf)
            if i < N: trade(i, d, o[i], wick - d * 0.1 * atr[i], "Sweep", tf, False)
        for ts, d, ext in psp(F[tf], PF[tf]):
            i = idx_after(ts, tf)
            if i < N: trade(i, d, o[i], ext - d * 0.1 * atr[i], "PSP", tf, False)
    # Asian range (19:00–00:00 NY) and previous-day H/L sweeps, judged on M15 close inside the London/NY killzones
    m = F["15"]; mh, ml_, mc = (m[k].to_numpy() for k in "hlc")
    mny = m.index.tz_convert(NY); mhr = mny.hour.to_numpy()
    mday = pd.factorize((mny - pd.Timedelta(hours=17)).normalize())[0]
    asH = asL = pdH = pdL = np.nan; dH = dL = np.nan; cur = -1; usedA = usedP = (False, False)
    for n in range(len(mc)):
        if mday[n] != cur:
            pdH, pdL = dH, dL; dH, dL = mh[n], ml_[n]; asH = asL = np.nan; cur = mday[n]
            usedA = [False, False]; usedP = [False, False]
        else:
            dH, dL = max(dH, mh[n]), min(dL, ml_[n])
        if mhr[n] >= 19 or mhr[n] == 23:
            asH = mh[n] if asH != asH else max(asH, mh[n]); asL = ml_[n] if asL != asL else min(asL, ml_[n])
        inkz = (2 <= mhr[n] < 5) or (7 <= mhr[n] < 11)
        if not inkz: continue
        for lvl, used, nm in ((asH, usedA, "AsiaSweep"), (pdH, usedP, "PDHL Sweep")):
            if lvl == lvl and not used[0] and mh[n] > lvl and mc[n] < lvl:
                used[0] = True; i = idx_after(m.index[n], "15")
                if i < N: trade(i, -1, o[i], mh[n] + 0.1 * atr[i], nm, "15", False)
        for lvl, used, nm in ((asL, usedA, "AsiaSweep"), (pdL, usedP, "PDHL Sweep")):
            if lvl == lvl and not used[1] and ml_[n] < lvl and mc[n] > lvl:
                used[1] = True; i = idx_after(m.index[n], "15")
                if i < N: trade(i, 1, o[i], ml_[n] - 0.1 * atr[i], nm, "15", False)
    m5 = F["5"]; m5ny = m5.index.tz_convert(NY); c5 = m5["c"].to_numpy()
    for (hh0, mm0, nm) in ((9, 30, "ORB NY"), (3, 0, "ORB London")):
        st = np.flatnonzero((m5ny.hour == hh0) & (m5ny.minute == mm0))
        for s0 in st:
            if s0 + 3 >= len(c5): continue
            rh = m5["h"].iloc[s0:s0 + 3].max(); rl_ = m5["l"].iloc[s0:s0 + 3].min()
            for k in range(s0 + 3, min(s0 + 3 + 36, len(c5))):     # break within 3 hours
                if c5[k] > rh or c5[k] < rl_:
                    d = 1 if c5[k] > rh else -1
                    i = idx_after(m5.index[k], "5")
                    if i < N: trade(i, d, o[i], (rl_ if d > 0 else rh) - d * 0.1 * atr[i], nm, "5", False)
                    break
    df = pd.DataFrame(rows, columns=["part", "tf", "t", "d", "kz", "tdo", "wto", "pdir", "pmid", "trd", "r1", "r2", "r3", "rliq", "rpart", "sp", "mfe"])
    df["year"] = A.year
    df.to_csv(A.out, index=False)
    print(A.year, len(df), "trades")


if __name__ == "__main__":
    main()
