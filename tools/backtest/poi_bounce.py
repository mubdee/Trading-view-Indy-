"""POI bounce study for QT CONTEXT: first M1 touch of each unused level → +1 ATR15 away (bounce) before 1 ATR15 through (break).
Also RR 1:2 (2 ATR away before 1 through). Window: level valid 14 days, outcome within 1440 M1 bars.
Confluence: other POI types active within 0.3 ATR15 at touch time."""
import sys, numpy as np, pandas as pd
from qtcore_bt import load_histdata, resample, h4_bars, rma_atr
from qf_parts import ob_zones, msnr_levels
from parts2 import fvgs

def run(path, seed=1):
    m1 = load_histdata(path); T = m1.index
    h, l, c = (m1[k].to_numpy() for k in "hlc"); N = len(c)
    m15 = resample(m1, "15min")
    a15 = pd.Series(rma_atr(*(m15[k].to_numpy() for k in "hlc")), index=m15.index).shift(1)
    atr = a15.reindex(T, method="ffill").to_numpy()
    fr = {"5": resample(m1, "5min"), "15": m15, "30": resample(m1, "30min"), "60": resample(m1, "60min"), "240": h4_bars(m1), "1440": resample(m1, "1440min", origin=pd.Timestamp("2000-01-01 17:00", tz=m1.index.tz))}
    dur = {"5": 5, "15": 15, "30": 30, "60": 60, "240": 240, "1440": 1440}
    NM = {"5": "M5", "15": "M15", "30": "M30", "60": "H1", "240": "H4", "1440": "D"}
    lv = []  # (type, k_m1_known, price)
    def at_tf(tf):
        d = fr[tf]; return d, rma_atr(*(d[k].to_numpy() for k in "hlc"))
    def kidx(tf, n): return np.searchsorted(T.values, (fr[tf].index[n] + pd.Timedelta(minutes=dur[tf])).to_datetime64())
    for tf in ("5", "15", "30", "60", "240", "1440"):   # V1.7: A/V ทุก TF (แสดงแค่ H1/H4) เพื่อ RBS/SBR · QM ทุก TF
        d = fr[tf].dropna(); cl = d[["c"]].copy(); cl["o"] = cl["h"] = cl["l"] = cl["c"]
        fr[tf] = d
        for n, kind, p in msnr_levels(cl, 3):
            if abs(kind) == 1: lv.append(("MSNR " + NM[tf], kidx(tf, n), p))
            if abs(kind) == 3: lv.append(("QM " + NM[tf], kidx(tf, n), p))
    for tf, nm in (("5", "OB M5"), ("15", "OB M15")):
        d, a = at_tf(tf)
        for n, dr, top, bot in ob_zones(d, a): lv.append((nm, kidx(tf, n), top if dr > 0 else bot))
    for tf, nm in (("60", "FVG H1"), ("240", "FVG H4")):
        d, a = at_tf(tf)
        for n, dr, top, bot in fvgs(d, a): lv.append((nm, kidx(tf, n), top if dr > 0 else bot))
    rng = np.random.default_rng(seed)
    for k in rng.integers(2000, N - 2000, 6000): lv.append(("สุ่ม (ฐาน)", k + 1, c[k]))
    W = 14 * 1440
    pc = np.r_[c[0], c[:-1]]
    lo_, hi_ = np.minimum(l, pc), np.maximum(h, pc)
    def touch(P, k0, k1):
        s = slice(k0, min(k1, N))
        m = (lo_[s] <= P) & (hi_[s] >= P)
        j = np.argmax(m)
        return k0 + j if m[j] else -1
    def outcome(i, P, d, a):
        if d > 0 and l[i] <= P - a: return 0, 0, i
        if d < 0 and h[i] >= P + a: return 0, 0, i
        e = min(i + 1441, N)
        for j in range(i + 1, e):
            if (d > 0 and l[j] <= P - a) or (d < 0 and h[j] >= P + a): return 0, 0, j
            if (d > 0 and h[j] >= P + a) or (d < 0 and l[j] <= P - a):
                # 1R reached; continue for 2R
                for q in range(j, e):
                    if (d > 0 and l[q] <= P - a) or (d < 0 and h[q] >= P + a): return 1, 0, q
                    if (d > 0 and h[q] >= P + 2 * a) or (d < 0 and l[q] <= P - 2 * a): return 1, 1, q
                return 1, -1, e
        return -1, -1, e
    ev = []
    for typ, k, P in lv:
        if k >= N - 2: continue
        i = touch(P, k, k + W)
        if i < 1: continue
        a = atr[i]
        if not a == a or a <= 0: continue
        d = 1 if pc[i] > P else -1
        b1, b2, j = outcome(i, P, d, a)
        if b1 >= 0 and not (typ.startswith("MSNR") and typ[5:] not in ("H1", "H4")): ev.append((typ, i, P, a, b1, b2))
        if typ.startswith("MSNR") and b1 == 0:   # broken → next touch from other side = RBS/SBR
            i2 = touch(P, j + 1, k + W)
            if i2 > 0 and atr[i2] == atr[i2]:
                d2 = 1 if pc[i2] > P else -1
                x1, x2, _ = outcome(i2, P, d2, atr[i2])
                if x1 >= 0: ev.append(("RBS/SBR " + typ[5:], i2, P, atr[i2], x1, x2))
    E = pd.DataFrame(ev, columns=["t", "i", "P", "a", "b1", "b2"])
    # confluence: other real types with a live (created before i, not yet touched) level within 0.3 ATR — approx by touches within ±0.3 ATR in the next/prev 30 min
    real = E[~E.t.str.startswith("สุ่ม")].sort_values("i").reset_index(drop=True)
    ii, PP, aa, tt = real.i.to_numpy(), real.P.to_numpy(), real.a.to_numpy(), real.t.to_numpy()
    conf = np.zeros(len(real), int)
    for n in range(len(real)):
        s, e = np.searchsorted(ii, ii[n] - 30), np.searchsorted(ii, ii[n] + 31)
        near = (np.abs(PP[s:e] - PP[n]) <= 0.3 * aa[n])
        conf[n] = len(set(t.split()[0] for t in tt[s:e][near]))
    real["conf"] = conf
    return E, real

for path in sys.argv[1:]:
    E, R = run(path)
    yr = path[-8:-4]
    g = E.groupby("t").agg(n=("b1", "size"), bounce=("b1", "mean"))
    g2 = E[E.b2 >= 0].groupby("t").b2.mean()
    g["rr2"] = g2
    print(yr); print((g.assign(bounce=lambda x: (x.bounce * 100).round(1), rr2=lambda x: (x.rr2 * 100).round(1))).to_string())
    cg = R.assign(cb=np.minimum(R.conf, 3)).groupby("cb").agg(n=("b1", "size"), bounce=("b1", "mean"))
    print("confluence (distinct families)"); print((cg.bounce * 100).round(1).to_string(), cg.n.to_string())
