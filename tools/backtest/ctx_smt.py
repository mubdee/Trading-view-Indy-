"""SSMT / PSP / sweep alternatives study (QT CONTEXT V1.7 checks).
Outcome: from event close, price moves 1 ATR(M15) in the predicted (reversal) direction before 1 ATR against. 1 trading day max."""
import sys, numpy as np, pandas as pd
sys.path.insert(0, "/home/user/bt")
from qtcore_bt import load_histdata, resample, rma_atr, NY
from qf_parts import psp

def prep(path):
    m = load_histdata(path)
    ny = m.index.tz_convert(NY)
    s = ny - pd.Timedelta(hours=18)
    day = (s.normalize().tz_localize(None).values.astype("datetime64[D]").astype(np.int64))
    mn = s.hour * 60 + s.minute
    m["day"], m["mn"] = day, np.asarray(mn)
    m = m[s.dayofweek < 5]
    m15 = resample(m[["o", "h", "l", "c"]], "15min")
    at = pd.Series(rma_atr(*(m15[k].to_numpy() for k in "hlc")), m15.index).shift(1)
    m["at"] = at.reindex(m.index, method="ffill").to_numpy()
    return m

def outcome(H, L, C, at, idx, d, N=1440, k=1.0):
    w = n = 0
    for i, s in zip(idx, d):
        a = at[i]
        if not a == a or i + 1 >= len(C): continue
        p = C[i]; up, dn = p + k * a, p - k * a
        hh, ll = H[i + 1:i + 1 + N], L[i + 1:i + 1 + N]
        hu = np.argmax(hh >= up) if (hh >= up).any() else 10**9
        hd = np.argmax(ll <= dn) if (ll <= dn).any() else 10**9
        if hu == hd == 10**9: continue
        n += 1
        if (s > 0 and hu < hd) or (s < 0 and hd < hu): w += 1
    return w, n

def layer_events(m, pr, gid):
    """per group: first bar where gold or pair breaks previous group's high/low.
    returns lists of (idx, dir, kind) kind: 'smt' if exactly one broke, 'both' if both at once, plus 'crt' at group end."""
    H, L, C = m.h.to_numpy(), m.l.to_numpy(), m.c.to_numpy()
    PH, PL = pr.h.to_numpy(), pr.l.to_numpy()
    g = gid
    starts = np.r_[0, np.nonzero(np.diff(g))[0] + 1]; ends = np.r_[starts[1:], len(g)]
    ev = []
    for q in range(1, len(starts)):
        a0, a1 = starts[q - 1], ends[q - 1]; b0, b1 = starts[q], ends[q]
        if g[b0] - g[a0] != 1: continue
        gh, gl, ph, pl = H[a0:a1].max(), L[a0:a1].min(), PH[a0:a1].max(), PL[a0:a1].min()
        for s, X, Y, rx, ry in ((-1, H, PH, gh, ph), (1, -L, -PL, -gl, -pl)):
            bx = np.nonzero(X[b0:b1] > rx)[0]; by = np.nonzero(Y[b0:b1] > ry)[0]
            fx = bx[0] if len(bx) else None; fy = by[0] if len(by) else None
            if fx is None and fy is None: continue
            if fx is not None and (fy is None or fy > fx): ev.append((b0 + fx, s, "smt_g"))   # gold swept, pair not (yet)
            elif fy is not None and (fx is None or fx > fy): ev.append((b0 + fy, s, "smt_p"))  # pair swept, gold not
            else: ev.append((b0 + fx, s, "both"))
            if (fx is None) != (fy is None): ev.append((b1 - 1, s, "conf"))  # confirmed SSMT at Q close
            # Q close: gold swept but closed back inside (CRT on the Q)
            cl = C[b1 - 1]
            if fx is not None and ((s < 0 and cl < rx) or (s > 0 and -cl < rx)):
                ev.append((b1 - 1, s, "crt" + ("+smt" if fy is None else "")))
    return ev

def run(gpath, ppath, tag):
    m = prep(gpath); p = load_histdata(ppath)
    j = m.join(p, rsuffix="_p", how="inner")
    pr = j[["o_p", "h_p", "l_p", "c_p"]].rename(columns=lambda c: c[0])
    m = j[m.columns]
    H, L, C, at = (m[k].to_numpy() for k in ("h", "l", "c", "at"))
    day, mn = m.day.to_numpy(), m.mn.to_numpy()
    wk = (day + 3) // 7  # monday-based week index
    lays = {"W(day vs day)": day, "D(6h Q)": day * 4 + mn // 360, "6h(90m Q)": day * 16 + mn // 90}
    rng = np.random.default_rng(1)
    ri = rng.integers(0, len(C) - 2000, 3000); rd = rng.choice([-1, 1], 3000)
    w, n = outcome(H, L, C, at, ri, rd); print(f"[{tag}] random {w/n*100:.1f}% n={n}")
    for nm, g in lays.items():
        ev = layer_events(m, pr, g)
        for kd in ("smt_g", "smt_p", "both", "conf", "crt", "crt+smt"):
            e = [(i, s) for i, s, k in ev if k == kd]
            if not e: continue
            w, n = outcome(H, L, C, at, [i for i, _ in e], [s for _, s in e])
            print(f"[{tag}] {nm:14s} {kd:8s} reversal {w/max(n,1)*100:5.1f}% n={n}")
    for tf in ("60min", "15min"):
        gm = resample(m[["o", "h", "l", "c"]], tf); pm = resample(pr, tf)
        ev = psp(gm, pm, 10)
        pos = m.index.get_indexer([t + pd.Timedelta(tf) - pd.Timedelta("1min") for t, _, _ in ev])
        ok = pos >= 0
        w, n = outcome(H, L, C, at, pos[ok], np.array([s for _, s, _ in ev])[ok])
        print(f"[{tag}] PSP {tf} reversal {w/max(n,1)*100:.1f}% n={n}")

if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2], sys.argv[3])
