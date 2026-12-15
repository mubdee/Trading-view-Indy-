"""Daily context event study: does a context feature known at 08:00 NY predict the rest of the day (to 17:00 NY)?"""
import sys, numpy as np, pandas as pd
from qtcore_bt import load_histdata, NY
def days(path):
    m = load_histdata(path).tz_convert(NY).tz_localize(None)
    m["td"] = (m.index + pd.Timedelta(hours=7)).normalize()        # trading day starts 17:00 NY
    m["hm"] = m.index.hour * 60 + m.index.minute
    return m
def run(mp, pp):
    m = days(mp); p = days(pp)
    rows = []
    g = dict(tuple(m.groupby("td"))); gp = dict(tuple(p.groupby("td")))
    keys = sorted(g)
    for k in keys:
        d = g[k]
        if len(d) < 600: continue
        pre = d[(d.hm < 8 * 60) | (d.hm >= 17 * 60)]            # 17:00/18:00 .. 08:00
        post = d[(d.hm >= 8 * 60) & (d.hm < 17 * 60)]
        if len(pre) < 300 or len(post) < 300: continue
        tdo = d[d.hm == 0].o
        asia = d[(d.hm >= 20 * 60)]; lon = d[(d.hm >= 120) & (d.hm < 300)]
        pd_ = p.get(k)
        rows.append(dict(td=k, o=d.o.iloc[0], h=d.h.max(), l=d.l.min(), c=d.c.iloc[-1],
            p0=post.o.iloc[0], c1=post.c.iloc[-1], hpre=pre.h.max(), lpre=pre.l.min(), hpost=post.h.max(), lpost=post.l.min(),
            tdo=tdo.iloc[0] if len(tdo) else np.nan, aH=asia.h.max(), aL=asia.l.min(), aC=asia.c.iloc[-1] if len(asia) else np.nan,
            lH=lon.h.max(), lL=lon.l.min(), dow=(k.dayofweek),
            ph=pd_.h.max() if pd_ is not None else np.nan, pl=pd_.l.min() if pd_ is not None else np.nan,
            phpre=pd_[(pd_.hm < 480) | (pd_.hm >= 1020)].h.max() if pd_ is not None else np.nan,
            plpre=pd_[(pd_.hm < 480) | (pd_.hm >= 1020)].l.min() if pd_ is not None else np.nan,
            # first touch order of PDH/PDL handled below via minute data
            ))
        r = rows[-1]; r["_d"] = d
    D = pd.DataFrame(rows).set_index("td")
    D["PDH"] = D.h.shift(1); D["PDL"] = D.l.shift(1); D["PDC"] = D.c.shift(1)
    D["P2H"] = D.h.shift(2); D["P2L"] = D.l.shift(2)
    D["pPH"] = D.ph.shift(1); D["pPL"] = D.pl.shift(1)
    D["adr"] = (D.h - D.l).rolling(14).mean().shift(1)
    e = D.c.ewm(span=20, adjust=False).mean()
    D["trend"] = np.where((D.c > e) & (e > e.shift(3)), 1, np.where((D.c < e) & (e < e.shift(3)), -1, 0)); D["trend"] = D.trend.shift(1)
    wk = D.index.to_period("W-FRI")
    W = D.groupby(wk).agg(H=("h", "max"), L=("l", "min"), C=("c", "last"))
    D["PWH"] = wk.map(W.H.shift(1)); D["PWL"] = wk.map(W.L.shift(1))
    D["r20H"] = D.h.rolling(20).max().shift(1); D["r20L"] = D.l.rolling(20).min().shift(1)
    y = np.sign(D.c1 - D.p0)          # rest-of-day direction from 08:00
    D["y"] = y; D["mv"] = (D.c1 - D.p0) / D.adr
    D["hitPDH"] = D.hpost >= D.PDH; D["hitPDL"] = D.lpost <= D.PDL
    out = []
    def rep(name, sig):   # sig: +1 predicts up, -1 down, 0 none
        s = pd.Series(sig, index=D.index).fillna(0)
        m = (s != 0) & D.y.ne(0) & D.adr.notna()
        if m.sum() < 15: out.append((name, int(m.sum()), np.nan, np.nan, np.nan)); return
        hit = (np.sign(s[m]) == D.y[m]).mean() * 100
        mv = (s[m] * D.mv[m]).mean()
        # draw on liquidity: predicted side's PDH/PDL reached after 08:00
        dl = np.where(s[m] > 0, D.hitPDH[m], D.hitPDL[m]).mean() * 100
        out.append((name, int(m.sum()), round(hit, 1), round(mv, 3), round(dl, 1)))
    rep("01 TDO side (below=up)", -np.sign(D.p0 - D.tdo))
    rep("02 Daily trend EMA20", D.trend)
    rep("03 TDO + trend agree", np.where(-np.sign(D.p0 - D.tdo) == D.trend, D.trend, 0))
    crt = np.where((D.PDH > D.P2H) & (D.PDC < D.P2H) & ~((D.PDL < D.P2L)), -1, np.where((D.PDL < D.P2L) & (D.PDC > D.P2L) & ~(D.PDH > D.P2H), 1, 0))
    rep("04 Daily CRT (yday swept & closed back)", crt)
    rep("05 Yesterday close location (top third=up)", np.where((D.PDC - D.PDL) / (D.PDH - D.PDL) > 2 / 3, 1, np.where((D.PDC - D.PDL) / (D.PDH - D.PDL) < 1 / 3, -1, 0)))
    pos = (D.aC - D.aL) / (D.aH - D.aL)
    rep("06 Asia close near low=up (TakeProfit rule)", np.where(pos < 0.3, 1, np.where(pos > 0.7, -1, 0)))
    lsH = (D.lH > D.aH) & ~(D.lL < D.aL); lsL = (D.lL < D.aL) & ~(D.lH > D.aH)
    rep("07 London swept Asia H only=down / L only=up", np.where(lsH, -1, np.where(lsL, 1, 0)))
    rep("08 London swept Asia → continuation (opposite of 07)", np.where(lsH, 1, np.where(lsL, -1, 0)))
    pwm = (D.PWH + D.PWL) / 2
    rep("09 Prior-week premium/discount (below mid=up)", -np.sign(D.p0 - pwm))
    r20m = (D.r20H + D.r20L) / 2
    rep("10 IPDA 20-day premium/discount", -np.sign(D.p0 - r20m))
    rep("11 Yesterday direction (momentum)", np.sign(D.PDC - D.PDH.shift(0) * 0 - D.o.shift(1)))
    # Power of 3 / Judas: before 08:00 price went below TDO first (for up trend) etc → trend continuation
    rep("12 Judas pre-NY against trend → trend", np.where((D.trend > 0) & (D.lpre < D.tdo) & (D.p0 > D.tdo), 1, np.where((D.trend < 0) & (D.hpre > D.tdo) & (D.p0 < D.tdo), -1, 0)))
    rep("13 PDL taken pre-NY, PDH not → up (Judas)", np.where((D.lpre < D.PDL) & ~(D.hpre > D.PDH), 1, np.where((D.hpre > D.PDH) & ~(D.lpre < D.PDL), -1, 0)))
    rep("14 PDL taken pre-NY → continuation down", np.where((D.lpre < D.PDL) & ~(D.hpre > D.PDH), -1, np.where((D.hpre > D.PDH) & ~(D.lpre < D.PDL), 1, 0)))
    smt = np.where((D.hpre > D.PDH) & ~(D.phpre > D.pPH), -1, np.where((D.lpre < D.PDL) & ~(D.plpre < D.pPL), 1, 0))
    rep("15 Daily SMT vs silver (gold took PDH, silver not=down)", smt)
    exh = (D.hpre - D.lpre) / D.adr
    rep("16 ADR used ≥80% by 08:00 → fade pre-NY move", np.where(exh >= 0.8, -np.sign(D.p0 - D.o), 0))
    rep("17 ADR used <50% → continue pre-NY move", np.where(exh < 0.5, np.sign(D.p0 - D.o), 0))
    # Weekly profile: share of week high/low set Mon/Tue
    D["wk"] = wk
    wh = D.groupby("wk").h.idxmax().map(lambda t: t.dayofweek); wl = D.groupby("wk").l.idxmin().map(lambda t: t.dayofweek)
    wprof = (pd.concat([wh, wl]).value_counts(normalize=True).sort_index() * 50).round(1).to_dict()
    # NDOG fill same day (gap = today's first open vs yesterday close) and NWOG fill within week
    gap = D.o - D.PDC
    ndog = ((gap > 0) & (D.l <= D.PDC)) | ((gap < 0) & (D.h >= D.PDC))
    big = gap.abs() > 0.05 * D.adr
    ndogfill = round(ndog[big].mean() * 100, 1), int(big.sum())
    base = round((D.y > 0).mean() * 100, 1)
    pdhr = round(D.hitPDH.mean() * 100, 1), round(D.hitPDL.mean() * 100, 1)
    return out, base, wprof, ndogfill, pdhr
if __name__ == "__main__":
    out, base, wprof, nd, pdhr = run(sys.argv[1], sys.argv[2])
    print("base P(up 08:00->17:00)", base, "| PDH hit after 08:00 %", pdhr[0], "PDL", pdhr[1])
    print("weekly profile: % of week H/L by weekday (0=Mon):", wprof)
    print("NDOG (gap >5% ADR) filled same day %:", nd)
    for r in out: print(f"{r[0]:52s} n={r[1]:4d} hit%={r[2]} mv(ADR)={r[3]} drawLiq%={r[4]}")
