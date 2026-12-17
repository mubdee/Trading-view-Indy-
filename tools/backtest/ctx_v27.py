"""QT CONTEXT V2.6/V2.7 checks: SSMT tags L / star, PSP 6H, H4 Profiling (SMART ICT 02 rule).
Same outcome as ctx_smt.py: from event close, price moves 1 ATR(M15) in the expected direction before 1 ATR against (1 trading day max).
Usage: python ctx_v27.py GOLD_M1.csv SILVER_M1.csv tag     (HistData M1 files, same format as ctx_smt.py)
A result only counts as an edge if it beats the random line by a few points in BOTH years (2024 and 2025)."""
import os, sys, numpy as np, pandas as pd
sys.path.insert(0, "/home/user/bt")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qtcore_bt import load_histdata, resample
from ctx_smt import prep, outcome, layer_events


def rate(H, L, C, at, ev):
    if not ev:
        return "n=0"
    w, n = outcome(H, L, C, at, [i for i, _ in ev], [s for _, s in ev])
    return f"{w / max(n, 1) * 100:5.1f}% n={n}"


def run(gpath, ppath, tag):
    m = prep(gpath)
    p = load_histdata(ppath)
    j = m.join(p, rsuffix="_p", how="inner")
    pr = j[["o_p", "h_p", "l_p", "c_p"]].rename(columns=lambda c: c[0])
    m = j[m.columns]
    H, L, C, at = (m[k].to_numpy() for k in ("h", "l", "c", "at"))
    day, mn = m.day.to_numpy(), m.mn.to_numpy()
    rng = np.random.default_rng(1)
    ri = rng.integers(0, len(C) - 2000, 3000)
    rd = rng.choice([-1, 1], 3000)
    w, n = outcome(H, L, C, at, ri, rd)
    print(f"[{tag}] random                {w / n * 100:5.1f}% n={n}")

    # ---- reference levels per bar: previous day H/L, today's Asia H/L (20:00-00:00 NY = mn 120..360) ----
    df = pd.DataFrame({"day": day, "mn": mn, "h": H, "l": L})
    dhl = df.groupby("day").agg(h=("h", "max"), l=("l", "min"))
    pdh = df.day.map(dhl.h.shift(1)).to_numpy()
    pdl = df.day.map(dhl.l.shift(1)).to_numpy()
    asia = df[(df.mn >= 120) & (df.mn < 360)].groupby("day").agg(h=("h", "max"), l=("l", "min"))
    ash = np.where(mn >= 360, df.day.map(asia.h).to_numpy(), np.nan)
    asl = np.where(mn >= 360, df.day.map(asia.l).to_numpy(), np.nan)

    # ---- SSMT: L tag (extreme beyond PDH/PDL or Asia H/L) and star (D + 6h layer same side, same 6h Q) ----
    lays = {"D(6h Q)": day * 4 + mn // 360, "6h(90m Q)": day * 16 + mn // 90}
    evs = {}
    for nm, g in lays.items():
        ev = [(i, s) for i, s, k in layer_events(m, pr, g) if k in ("smt_g", "smt_p")]
        evs[nm] = ev
        lt, ln = [], []
        for i, s in ev:
            # s = -1: bearish SSMT at highs (expect down) · s = +1: bullish at lows
            if s < 0:
                swept = (H[i] > pdh[i]) or (ash[i] == ash[i] and H[i] > ash[i])
            else:
                swept = (L[i] < pdl[i]) or (asl[i] == asl[i] and L[i] < asl[i])
            (lt if swept else ln).append((i, s))
        print(f"[{tag}] SSMT {nm:10s} all   {rate(H, L, C, at, ev)}")
        print(f"[{tag}] SSMT {nm:10s} L     {rate(H, L, C, at, lt)}")
        print(f"[{tag}] SSMT {nm:10s} no L  {rate(H, L, C, at, ln)}")
    q6 = day * 4 + mn // 360
    dset = {(q6[i], s) for i, s in evs["D(6h Q)"]}
    star = [(i, s) for i, s in evs["6h(90m Q)"] if (q6[i], s) in dset]
    print(f"[{tag}] SSMT star (6h layer with D layer same side, same 6h Q) {rate(H, L, C, at, star)}")

    # ---- PSP 6H: 6h candle (daily quarter) new high/low vs previous 4, gold/silver close opposite; next candle confirms ----
    gq = m[["o", "h", "l", "c"]].groupby(q6).agg(o=("o", "first"), h=("h", "max"), l=("l", "min"), c=("c", "last"))
    pq = pr.groupby(q6).agg(o=("o", "first"), c=("c", "last"))
    last = pd.Series(np.arange(len(q6))).groupby(q6).max()
    gq, pq = gq.join(last.rename("ix")), pq.reindex(gq.index)
    k = gq.index.to_numpy()
    ev6 = []
    for t in range(4, len(gq) - 1):
        if k[t] - k[t - 4] > 6 or k[t + 1] - k[t] != 1:
            continue  # need consecutive quarters (skip weekend gaps)
        g, pp, nx = gq.iloc[t], pq.iloc[t], gq.iloc[t + 1]
        gu, pu = g.c > g.o, pp.c > pp.o
        if gu == pu or g.c == g.o or pp.c == pp.o:
            continue
        hi4, lo4 = gq.h.iloc[t - 4:t].max(), gq.l.iloc[t - 4:t].min()
        if g.h > hi4 and nx.h <= g.h:
            ev6.append((int(nx.ix), -1))
        elif g.l < lo4 and nx.l >= g.l:
            ev6.append((int(nx.ix), 1))
    print(f"[{tag}] PSP 6H (confirmed by next 6h candle)  {rate(H, L, C, at, ev6)}")

    # ---- H4 Profiling (OANDA forex H4: 17,21,1,5,9,13 NY): candle sweeps previous H4 high/low and closes back inside → next H4 goes the other way ----
    h4id = day * 6 + (mn + 60) // 240   # 17:00 NY start = mn -60 → shift by 60 min
    g4 = m[["o", "h", "l", "c"]].groupby(h4id).agg(o=("o", "first"), h=("h", "max"), l=("l", "min"), c=("c", "last"))
    l4 = pd.Series(np.arange(len(h4id))).groupby(h4id).max()
    g4 = g4.join(l4.rename("ix"))
    k4 = g4.index.to_numpy()
    evh = []
    for t in range(1, len(g4)):
        if k4[t] - k4[t - 1] != 1:
            continue
        a, b = g4.iloc[t - 1], g4.iloc[t]
        if b.h > a.h and b.c < a.h and not (b.l < a.l):
            evh.append((int(b.ix), -1))
        elif b.l < a.l and b.c > a.l and not (b.h > a.h):
            evh.append((int(b.ix), 1))
    print(f"[{tag}] H4 Profiling (sweep prev H4 + close back)  {rate(H, L, C, at, evh)}")


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2], sys.argv[3])
