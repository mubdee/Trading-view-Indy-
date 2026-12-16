"""Daily Profile (QT CONTEXT f_dpk) prediction check at NY open."""
import sys, numpy as np, pandas as pd
sys.path.insert(0, __import__("os").path.dirname(__file__))
from ctx_smt import prep, outcome
from qtcore_bt import load_histdata

def run(path, nyM0, tag, ax=0.45, lx=0.6):
    m = prep(path)
    H, L, O, C, at = (m[k].to_numpy() for k in ("h", "l", "o", "c", "at"))
    day, mn = m.day.to_numpy(), m.mn.to_numpy()
    st = np.r_[0, np.nonzero(np.diff(day))[0] + 1]; en = np.r_[st[1:], len(day)]
    rng = np.array([H[a:b].max() - L[a:b].min() for a, b in zip(st, en)])
    res = {}
    for q in range(15, len(st)):
        a, b = st[q], en[q]; M = mn[a:b]
        ad = rng[q - 14:q].mean()
        ia = np.nonzero((M >= 120) & (M < 360))[0]; il = np.nonzero((M >= 360) & (M < nyM0))[0]; iny = np.nonzero(M >= nyM0)[0]
        if len(ia) < 10 or len(il) < 10 or len(iny) < 10: continue
        ia, il, iny = ia + a, il + a, iny + a
        aH, aL, aO, aC = H[ia].max(), L[ia].min(), O[ia[0]], C[ia[-1]]
        lH, lL = H[il].max(), L[il].min()
        aR = aH - aL; aD = 1 if aC > aO else -1 if aC < aO else 0
        aX = aR >= ax * ad; lU, lD = lH > aH, lL < aL
        if lU and lD: k = 9
        elif aX: k = 3 if (lH - lL < aR and not (lD if aD > 0 else lU)) else 4
        elif lU or lD: k = 6 if lH - lL >= lx * ad else 5
        else: k = 7
        d = aD if k == 3 else (1 if lD else -1) if k == 5 else (-1 if lD else 1) if k == 6 else 0
        i0 = iny[0] - 1  # last London bar close = NY open
        r = res.setdefault(k, [0, 0, 0, 0, 0, 0])
        r[0] += 1
        if d:
            w, n = outcome(H, L, C, at, [i0], [d], N=b - i0 - 1)
            r[1] += w; r[2] += n
            r[3] += (C[b - 1] - C[i0]) * d > 0
        if k == 6:  # reaches London mid before new London extreme in London direction
            mid = (lH + lL) / 2; ext = lL if lD else lH
            hh, ll = H[i0 + 1:b], L[i0 + 1:b]
            if lD: hm = np.argmax(hh >= mid) if (hh >= mid).any() else 1e9; he = np.argmax(ll < ext) if (ll < ext).any() else 1e9
            else: hm = np.argmax(ll <= mid) if (ll <= mid).any() else 1e9; he = np.argmax(hh > ext) if (hh > ext).any() else 1e9
            if hm < 1e9 or he < 1e9: r[4] += 1; r[5] += hm < he
    nm = {3: "Trend", 4: "Asia กว้าง อื่นๆ", 5: "Classic", 6: "London Ext", 7: "London ในกรอบ", 9: "S&D 2 ฝั่ง"}
    for k in sorted(res):
        n, w, nn, cl, mn6, mw6 = res[k]
        s = f"[{tag}] {nm[k]:16s} days={n:3d}"
        if nn: s += f" ทายทิศ 1ATR {w/nn*100:4.1f}% (n{nn}) · ปิดวันตามทิศ {cl/n*100:4.1f}%"
        if mn6: s += f" · ถึงกลาง London ก่อน {mw6/mn6*100:4.1f}% (n{mn6})"
        print(s)
if __name__ == "__main__":
    run(sys.argv[1], int(sys.argv[2]), sys.argv[3])
