"""QT FRACTAL V6.17.2 — event study by logic part (OB PRO, MSNR, QM, CRT, Sweep, PSP).

Each part's signal is turned into one standard trade so parts can be compared fairly:
  entry = signal price (zone/level touch = limit at the edge, bar-close signals = next M5 open)
  SL    = the part's own invalidation (OB far edge / sweep or CRT wick / PSP extreme) ± 0.1 ATR(M15);
          MSNR/QM levels have no wick, so SL = level ± 1 ATR(M15)
  exit  = fixed RR (1, 2, 3) checked independently, SL first on same bar, else close at 17:00 NY.
Results in R; spread charged as spread / risk.
"""
import sys, argparse
import numpy as np
import pandas as pd
from qtcore_bt import load_histdata, resample, h4_bars, rma_atr, pivot, NY

RRS = (1.0, 2.0, 3.0)


def bars(m1):
    return {"5": resample(m1, "5min"), "15": resample(m1, "15min"), "60": resample(m1, "60min"),
            "240": h4_bars(m1), "D": resample(m1.tz_convert(NY), "1D", origin="start_day").tz_convert("UTC")}


TFMIN = {"5": 5, "15": 15, "60": 60, "240": 240, "D": 1440}


def ob_zones(df, at, maxH=3.0):
    H, L, O, C = (df[k].to_numpy() for k in "hloc")
    out = []
    for n in range(4, len(C)):
        h2, l2 = H[n - 2], L[n - 2]
        if not (at[n] == at[n] and h2 - l2 <= maxH * at[n]):
            continue
        if C[n - 1] < O[n - 1] and H[n] < l2 and C[n - 1] < l2 and h2 > H[n - 3] and H[n - 4] <= h2:
            out.append((n, -1, h2, l2))   # supply
        elif C[n - 1] > O[n - 1] and L[n] > h2 and C[n - 1] > h2 and l2 < L[n - 3] and L[n - 4] >= l2:
            out.append((n, 1, h2, l2))    # demand
    return out


def msnr_levels(df, L=3):
    """A/V/QM levels of a HTF frame. Returns (bar index known, kind, price). kind: 1 A, -1 V, 3 QM sell, -3 QM buy."""
    H, Lw, O, C = (df[k].to_numpy() for k in "hloc")
    bh, bl = np.maximum(O, C), np.minimum(O, C)
    out = []
    qH = qL = np.nan; qHB = qLB = -1; qmS = qmSx = qmB = qmBx = np.nan
    for n in range(2 * L, len(C)):
        a, v = pivot(bh, n, L, True), pivot(bl, n, L, False)
        ph, pl = pivot(H, n, L, True), pivot(Lw, n, L, False)
        if ph == ph:
            if qH == qH and ph > qH and qLB > qHB:
                qmS, qmSx = qH, qL
            qH, qHB = ph, n
        if pl == pl:
            if qL == qL and pl < qL and qHB > qLB:
                qmB, qmBx = qL, qH
            qL, qLB = pl, n
        if qmS == qmS and C[n] < qmSx:
            out.append((n, 3, qmS)); qmS = np.nan
        if qmB == qmB and C[n] > qmBx:
            out.append((n, -3, qmB)); qmB = np.nan
        if a == a: out.append((n, 1, a))
        if v == v: out.append((n, -1, v))
    return out


def crt(df, inside=True):
    H, L, C = (df[k].to_numpy() for k in "hlc")
    out = []
    for n in range(1, len(C)):
        bu = L[n] < L[n - 1] and C[n] > L[n - 1] and C[n] < H[n - 1] and (not inside or H[n] <= H[n - 1])
        be = H[n] > H[n - 1] and C[n] < H[n - 1] and C[n] > L[n - 1] and (not inside or L[n] >= L[n - 1])
        if bu: out.append((n, 1, L[n], H[n - 1]))
        if be: out.append((n, -1, H[n], L[n - 1]))
    return out


def sweeps(df, at, ln=2, age=20, gp=2):
    H, L, C = (df[k].to_numpy() for k in "hlc")
    out = []; hP = lP = np.nan; hB = lB = -1
    for n in range(len(C)):
        if hP == hP and H[n] > hP:
            if C[n] < hP and gp <= n - hB <= age and H[n] - hP <= 2 * at[n]:
                out.append((n, -1, H[n]))
            hP = np.nan
        if lP == lP and L[n] < lP:
            if C[n] > lP and gp <= n - lB <= age and lP - L[n] <= 2 * at[n]:
                out.append((n, 1, L[n]))
            lP = np.nan
        ph, pl = pivot(H, n, ln, True), pivot(L, n, ln, False)
        if ph == ph: hP, hB = ph, n - ln
        if pl == pl: lP, lB = pl, n - ln
    return out


def psp(df, pr, N=10):
    j = df.join(pr, rsuffix="_p", how="inner")
    H, L, O, C = (j[k].to_numpy() for k in "hloc")
    Op, Cp = j["o_p"].to_numpy(), j["c_p"].to_numpy()
    out = []
    for n in range(N, len(C)):
        if H[n] >= H[n - N + 1:n + 1].max() and C[n] < O[n] and Cp[n] > Op[n]:
            out.append((j.index[n], -1, H[n]))
        if L[n] <= L[n - N + 1:n + 1].min() and C[n] > O[n] and Cp[n] < Op[n]:
            out.append((j.index[n], 1, L[n]))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("main"); ap.add_argument("pair", nargs="?")
    ap.add_argument("--spread", type=float, default=0.0)
    ap.add_argument("--out", default="")
    A = ap.parse_args(argv)
    m1 = load_histdata(A.main)
    B = bars(m1)
    m5 = B["5"]
    o, h, l, c = (m5[k].to_numpy() for k in "ohlc")
    t5 = m5.index
    ny = t5.tz_convert(NY)
    hr = ny.hour.to_numpy()
    day = (ny - pd.Timedelta(hours=17)).normalize()        # trading day ends 17:00 NY
    dcode = pd.factorize(day)[0]
    # day end index for each bar
    last = np.zeros(len(c), dtype=int)
    ends = np.r_[np.flatnonzero(np.diff(dcode)), len(c) - 1]
    s = 0
    for e in ends:
        last[s:e + 1] = e; s = e + 1
    # TDO = first M5 open at/after 00:00 NY of the trading day
    tdo = np.full(len(c), np.nan); cur = np.nan
    for i in range(len(c)):
        if i == 0 or dcode[i] != dcode[i - 1]: cur = np.nan
        if cur != cur and hr[i] < 17 and (i == 0 or hr[i - 1] >= 17 or hr[i] == 0): cur = o[i]
        tdo[i] = cur
    kz = ((hr >= 2) & (hr < 5)) | ((hr >= 7) & (hr < 10))
    a15 = pd.Series(rma_atr(*(B["15"][k].to_numpy() for k in "hlc")), index=B["15"].index)
    atr15 = a15.shift(1).reindex(t5, method="ffill").to_numpy()   # last closed M15 ATR

    rows = []

    def trade(i, d, e, sl, tag, fill_bar=True):
        """i = first bar the order can live on. limit-touch trades enter on bar i itself."""
        risk = (e - sl) * d
        if not (risk > 0) or atr15[i] != atr15[i] or risk < 0.1 * atr15[i] or risk > 4 * atr15[i]:
            return
        j1 = last[i]
        res = []
        for rr in RRS:
            tp = e + d * rr * risk
            r = None
            for k in range(i, j1 + 1):
                hitS = (l[k] <= sl) if d > 0 else (h[k] >= sl)
                hitT = (h[k] >= tp) if d > 0 else (l[k] <= tp)
                if k == i and fill_bar:      # entry bar: SL can hit, TP only if bar closes beyond (conservative)
                    hitT = hitT and ((c[k] >= tp) if d > 0 else (c[k] <= tp))
                if hitS: r = -1.0; break
                if hitT: r = rr; break
            if r is None: r = (c[j1] - e) * d / risk
            res.append(r)
        side = 0 if tdo[i] != tdo[i] else (1 if (e - tdo[i]) * d < 0 else -1)   # buy below / sell above TDO = with (discount/premium)
        rows.append(dict(t=t5[i], tag=tag, d=d, e=e, risk=risk, kz=bool(kz[i]), tdo=side,
                         r1=res[0], r2=res[1], r3=res[2], sp=A.spread / risk))

    def first_idx(ts):
        return t5.searchsorted(ts)

    # ── OB PRO (M5, M15): first touch of a fresh zone, limit at near edge
    for tf in ("5", "15"):
        df = B[tf]; at = rma_atr(*(df[k].to_numpy() for k in "hlc"))
        for n, d, zt, zb in ob_zones(df, at):
            i0 = first_idx(df.index[n] + pd.Timedelta(minutes=TFMIN[tf]))
            e = zt if d > 0 else zb
            sl = (zb if d > 0 else zt) - d * 0.1 * (atr15[min(i0, len(c) - 1)] if i0 < len(c) else 0)
            for k in range(i0, min(i0 + 288 * 5, len(c))):   # zone lives ≤ 5 days
                if (h[k] > zt and l[k] < zb):                 # fully through on one bar = treat as touch+SL
                    trade(k, d, e, sl, "OB M" + tf); break
                if (l[k] <= e) if d > 0 else (h[k] >= e):
                    trade(k, d, e, sl, "OB M" + tf); break
    # ── MSNR / QM (H1, H4): unused level, first wick touch, fade
    for tf, nm in (("60", "H1"), ("240", "H4")):
        df = B[tf]
        for n, k_, p in msnr_levels(df):
            i0 = first_idx(df.index[n] + pd.Timedelta(minutes=TFMIN[tf]))
            if i0 >= len(c): continue
            res = k_ > 0
            d = -1 if res else 1
            # A/V that price already closed through before touching flip → we keep it simple: first touch only
            for k in range(i0, min(i0 + 288 * 10, len(c))):
                if (h[k] >= p) if res else (l[k] <= p):
                    a = atr15[k]
                    if a == a:
                        lab = ("QM " if abs(k_) == 3 else "MSNR ") + nm
                        trade(k, d, p, p - d * a, lab)
                    break
    # ── CRT (H1, H4, D): confirmed at bar-2 close, enter next open, SL = bar-2 wick
    for tf, nm in (("60", "H1"), ("240", "H4"), ("D", "D")):
        df = B[tf]
        for n, d, wick, tgt in crt(df):
            i0 = first_idx(df.index[n] + pd.Timedelta(minutes=TFMIN[tf]))
            if i0 >= len(c): continue
            trade(i0, d, o[i0], wick - d * 0.1 * atr15[i0], "CRT " + nm, fill_bar=False)
    # ── Sweep (M15, H1, H4)
    for tf, nm in (("15", "M15"), ("60", "H1"), ("240", "H4")):
        df = B[tf]; at = rma_atr(*(df[k].to_numpy() for k in "hlc"))
        for n, d, wick in sweeps(df, at):
            i0 = first_idx(df.index[n] + pd.Timedelta(minutes=TFMIN[tf]))
            if i0 >= len(c): continue
            trade(i0, d, o[i0], wick - d * 0.1 * atr15[i0], "Sweep " + nm, fill_bar=False)
    # ── PSP (M15, H1) vs pair
    if A.pair:
        p1 = load_histdata(A.pair)
        PB = {"15": resample(p1, "15min"), "60": resample(p1, "60min")}
        for tf, nm in (("15", "M15"), ("60", "H1")):
            for ts, d, ext in psp(B[tf], PB[tf]):
                i0 = first_idx(ts + pd.Timedelta(minutes=TFMIN[tf]))
                if i0 >= len(c): continue
                trade(i0, d, o[i0], ext - d * 0.1 * atr15[i0], "PSP " + nm, fill_bar=False)

    df = pd.DataFrame(rows)
    if A.out: df.to_csv(A.out, index=False)
    print(f"bars M5 {len(c)}  {t5[0].date()} → {t5[-1].date()}  spread {A.spread}")
    report(df)
    return df


def summ(g, col, sp):
    r = g[col] - (g["sp"] if sp else 0)
    w = r[r > 0].sum(); ls = -r[r < 0].sum()
    return len(r), (r > 0).mean() * 100 if len(r) else 0, r.sum(), r.mean() if len(r) else 0, (w / ls if ls > 0 else np.inf)


def report(df, sp_too=True):
    if df.empty:
        print("no trades"); return
    print(f"{'part':<10}{'n':>6}{'win2R%':>8}{'R@1':>8}{'R@2':>8}{'R@3':>8}{'PF2':>6}{'R@2 sp':>9}{'KZ R@2':>8}{'TDO+ R@2':>10}")
    for tag, g in df.groupby("tag", sort=False):
        n, wr, t2, a2, pf = summ(g, "r2", False)
        t1 = g["r1"].sum(); t3 = g["r3"].sum()
        t2s = summ(g, "r2", True)[2]
        kz = g[g.kz]["r2"].sum(); td = g[g.tdo > 0]["r2"].sum()
        print(f"{tag:<10}{n:>6}{wr:>8.1f}{t1:>8.1f}{t2:>8.1f}{t3:>8.1f}{pf:>6.2f}{t2s:>9.1f}{kz:>8.1f}{td:>10.1f}")


if __name__ == "__main__":
    main()
