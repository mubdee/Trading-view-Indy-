import sys, pickle
import numpy as np, pandas as pd
from qf_full import run, DEF, st
from qtcore_bt import h4_bars, rma_atr
from parts2 import frame
yr = sys.argv[1]
m1, m5, p5, h1, D = pickle.load(open(f"/tmp/qfdata{yr}.pkl", "rb"))
idx = m5.index; H = m5.h.to_numpy(); L = m5.l.to_numpy(); C = m5.c.to_numpy()
ff = lambda s: s.reindex(idx, method="ffill").to_numpy()
# previous day / week H-L (available from start of the next period)
pdh = ff(D.h.shift(1)); pdl = ff(D.l.shift(1))
Wk = D.resample("W-FRI").agg({"h": "max", "l": "min"})
wst = pd.Series(Wk.index - pd.Timedelta(days=4), index=Wk.index)  # approx week start
pwh = pd.Series(Wk.h.shift(1).to_numpy(), index=Wk.index - pd.Timedelta(days=5)).reindex(idx, method="ffill").to_numpy()
pwl = pd.Series(Wk.l.shift(1).to_numpy(), index=Wk.index - pd.Timedelta(days=5)).reindex(idx, method="ffill").to_numpy()
# H4 pivots (n=3), available after confirmation (bar close of the 3rd right bar)
h4 = h4_bars(m1)
hh, ll = h4.h.to_numpy(), h4.l.to_numpy()
piv = []
for j in range(6, len(hh)):
    c = j - 3
    if hh[c] == hh[c - 3:j + 1].max(): piv.append((h4.index[j] + pd.Timedelta(hours=4), hh[c], 1))
    if ll[c] == ll[c - 3:j + 1].min(): piv.append((h4.index[j] + pd.Timedelta(hours=4), ll[c], -1))
pivI = [(int(np.searchsorted(idx.values, t.to_datetime64())), p, s) for t, p, s in piv]
# H1/H4 FVGs (IRL)
def fvg_list(df, kmin=0.3):
    a = rma_atr(df.h.to_numpy(), df.l.to_numpy(), df.c.to_numpy(), 14)
    h_, l_ = df.h.to_numpy(), df.l.to_numpy(); out = []
    for n in range(2, len(h_)):
        t = df.index[n] + (df.index[1] - df.index[0])
        if l_[n] > h_[n - 2] and l_[n] - h_[n - 2] >= kmin * a[n]: out.append((t, 1, l_[n], h_[n - 2]))
        if h_[n] < l_[n - 2] and l_[n - 2] - h_[n] >= kmin * a[n]: out.append((t, -1, l_[n - 2], h_[n]))
    return [(int(np.searchsorted(idx.values, t.to_datetime64())), d, tp, bt) for t, d, tp, bt in out]
fv = fvg_list(h1) + fvg_list(h4)
dayHi = None
def erl_levels(i, d):
    """unswept external levels beyond price in direction d"""
    lv = []
    for v, ok in ((pdh[i], d > 0), (pwh[i], d > 0), (pdl[i], d < 0), (pwl[i], d < 0)):
        if ok and not np.isnan(v): lv.append(v)
    for j, p, s in pivI:
        if j > i or j < i - 12 * 24 * 10: continue
        if s == (1 if d > 0 else -1): lv.append(p)
    out = []
    for v in lv:
        if d > 0 and v > C[i]: out.append(v)
        if d < 0 and v < C[i]: out.append(v)
    # unswept since today start (approx: last 24h) for PD; pivots since formation
    res = []
    for v in out:
        seg = slice(max(0, i - 288), i + 1)
        if (d > 0 and H[seg].max() < v) or (d < 0 and L[seg].min() > v): res.append(v)
    return sorted(res, key=lambda v: abs(v - C[i]))
def tp_erl(rr):
    def f(i, d, c, sl=None):
        lv = erl_levels(i, d)
        return lv[0] if lv else np.nan
    return f
def irl_tap(i, d, hrs=6):
    lo = max(0, i - hrs * 12)
    for j, fd, tp, bt in fv:
        if fd != d or j > i or j < i - 12 * 24 * 5: continue
        a = max(j, lo)
        if a > i: continue
        if d > 0 and L[a:i + 1].min() <= tp and C[a:i + 1].min() > bt: return True
        if d < 0 and H[a:i + 1].max() >= bt and C[a:i + 1].max() < tp: return True
    return False
def erl_swept(i, d, hrs=24):
    seg = slice(max(0, i - hrs * 12), i + 1)
    lvs = [pdl[i], pwl[i]] if d > 0 else [pdh[i], pwh[i]]
    lvs += [p for j, p, s in pivI if j <= i and j > i - 12 * 24 * 10 and s == (-1 if d > 0 else 1)]
    for v in lvs:
        if np.isnan(v): continue
        if d > 0 and L[seg].min() < v < C[i]: return True
        if d < 0 and H[seg].max() > v > C[i]: return True
    return False
def discount(i, d):
    hi = next((p for j, p, s in reversed(pivI) if j <= i and s == 1), np.nan)
    lo = next((p for j, p, s in reversed(pivI) if j <= i and s == -1), np.nan)
    if np.isnan(hi) or np.isnan(lo) or hi <= lo: return False
    mid = (hi + lo) / 2
    return C[i] < mid if d > 0 else C[i] > mid
BASES = {"TO side (no seq)": dict(seq=False, ssReq=False),
         "seq no SSMT no ⚠": dict(ssReq=False, wX=False, d6X=False, qX=False, adX=False),
         "default ●": {}}
VAR = {"T50 (original)": {},
       "TP=ERL nearest": dict(tpMode="erl", tpFn=tp_erl(1.5)),
       "+IRL tap": dict(extra=irl_tap),
       "+ERL swept opp": dict(extra=erl_swept),
       "+discount/premium H4": dict(extra=discount),
       "ERL TP + ERL swept": dict(tpMode="erl", tpFn=tp_erl(1.5), extra=erl_swept),
       "ERL TP + IRL tap": dict(tpMode="erl", tpFn=tp_erl(1.5), extra=irl_tap),
       "ERL TP + swept + IRL": dict(tpMode="erl", tpFn=tp_erl(1.5), extra=lambda i, d: erl_swept(i, d) and irl_tap(i, d, 12))}
for b, bc in BASES.items():
    for v, vc in VAR.items():
        c = dict(DEF); c.update(bc); c.update(vc)
        T, _ = run(m5, p5, h1, D, c)
        s = st(T, 0.30)
        print(yr, f"{b:18s} | {v:22s}", s["n"], s["R"], s["Rsp"], s["win"], s["pf"], s["dd"], flush=True)
