"""Gold pattern scan 2021–2025 (HistData M1) — the techniques reversal_scan.py did not cover.
Same method as reversal_scan section B: entry at signal (or touch of a pattern level), win = +(ATR15+spread)
before -1 ATR15 within 1 day. Baseline = mean of long and short at the same moment. lift = win − base (pts %).
Ichimoku · EMA cross / pullback / 200 · harmonic XABCD (0.786) · Elliott ABC proxy (C = A) ·
double top/bottom · head & shoulders · triangle / flag breakout · base-and-breakout supply/demand ·
08:30 NY first 5-min move (news-time proxy; no news calendar in the data).
Pivots come from a bar zigzag (k × ATR); a pivot is only used after the bar that confirms it (no lookahead).
usage: python3 pattern_scan.py xau21.csv ... (year order)"""
import sys
import numpy as np
import pandas as pd
from qtcore_bt import resample, rma_atr
from reversal_scan import load, frame, ev, SP_XAU

S = SP_XAU


def bars(F, rule):
    m1 = pd.DataFrame({"o": F["o"], "h": F["h"], "l": F["l"], "c": F["c"]}, index=F["T"])
    B = resample(m1, rule)
    p = np.searchsorted(F["T"].values, B.index.values)
    e = np.r_[p[1:], F["N"]] - 1
    o, h, l, c = (B[k].to_numpy() for k in "ohlc")
    return dict(o=o, h=h, l=l, c=c, e=e, atr=rma_atr(h, l, c), n=len(c), tf=rule)


def ema(x, n):
    return pd.Series(x).ewm(span=n, adjust=False).mean().to_numpy()


def zz(B, k):
    """(pivot_bar, price, +1 high / -1 low, confirm_bar)"""
    h, l, a = B["h"], B["l"], B["atr"]
    piv, d, ep, ei = [], 1, h[0], 0
    for i in range(1, B["n"]):
        t = k * a[i - 1]
        if not t > 0:
            continue
        if d == 1:
            if h[i] > ep:
                ep, ei = h[i], i
            elif ep - l[i] >= t:
                piv.append((ei, ep, 1, i)); d, ep, ei = -1, l[i], i
        else:
            if l[i] < ep:
                ep, ei = l[i], i
            elif h[i] - ep >= t:
                piv.append((ei, ep, -1, i)); d, ep, ei = 1, h[i], i
    return piv


def sig(F, B, rows, name, i, d):
    if i < B["n"]:
        ev(F, rows, name + " " + B["tf"], int(B["e"][i]), d, S)


def touch_m1(F, i0, i1, L, d, inval):
    """first M1 index in [i0,i1) where price reaches L (d=+1: from above, long) before it crosses inval"""
    i1 = min(i1, F["N"])
    if i0 >= i1:
        return None
    hit = (F["l"][i0:i1] <= L) if d == 1 else (F["h"][i0:i1] >= L)
    bad = (F["l"][i0:i1] <= inval) if d == 1 else (F["h"][i0:i1] >= inval)
    if not hit.any():
        return None
    k = hit.argmax()
    if bad.any() and bad.argmax() < k:
        return None
    return i0 + k


def lvl(F, B, rows, name, conf, L, d, inval, nbars=96):
    i0 = int(B["e"][conf]) + 1
    i1 = int(B["e"][min(conf + nbars, B["n"] - 1)])
    j = touch_m1(F, i0, i1, L, d, inval)
    if j is not None:
        ev(F, rows, name + " " + B["tf"], j, d, S, E=L)


def ichimoku(F, B, rows):
    h, l, c = B["h"], B["l"], B["c"]
    hh = lambda n: pd.Series(h).rolling(n).max().to_numpy()
    ll = lambda n: pd.Series(l).rolling(n).min().to_numpy()
    tk, kj = (hh(9) + ll(9)) / 2, (hh(26) + ll(26)) / 2
    sa, sb = np.r_[np.full(26, np.nan), ((tk + kj) / 2)[:-26]], np.r_[np.full(26, np.nan), ((hh(52) + ll(52)) / 2)[:-26]]
    top, bot = np.fmax(sa, sb), np.fmin(sa, sb)
    for i in range(80, B["n"]):
        up, dn = tk[i] > kj[i] and tk[i - 1] <= kj[i - 1], tk[i] < kj[i] and tk[i - 1] >= kj[i - 1]
        if up and c[i] > top[i]:
            sig(F, B, rows, "Ichimoku TK cross เหนือเมฆ → ตาม", i, 1)
        if dn and c[i] < bot[i]:
            sig(F, B, rows, "Ichimoku TK cross เหนือเมฆ → ตาม", i, -1)
        if c[i] > top[i] and c[i - 1] <= top[i - 1]:
            sig(F, B, rows, "Ichimoku ทะลุเมฆ → ตาม", i, 1)
        if c[i] < bot[i] and c[i - 1] >= bot[i - 1]:
            sig(F, B, rows, "Ichimoku ทะลุเมฆ → ตาม", i, -1)


def mas(F, B, rows):
    h, l, c = B["h"], B["l"], B["c"]
    e20, e50, e200 = ema(c, 20), ema(c, 50), ema(c, 200)
    for i in range(210, B["n"]):
        if e20[i] > e50[i] and e20[i - 1] <= e50[i - 1]:
            sig(F, B, rows, "EMA 20/50 ตัดกัน → ตาม", i, 1)
        if e20[i] < e50[i] and e20[i - 1] >= e50[i - 1]:
            sig(F, B, rows, "EMA 20/50 ตัดกัน → ตาม", i, -1)
        upT, dnT = e20[i] > e50[i] > e200[i], e20[i] < e50[i] < e200[i]
        if upT and l[i - 1] > e20[i - 1] and l[i] <= e20[i] and c[i] > e20[i]:
            sig(F, B, rows, "ย่อแตะ EMA20 ในเทรนด์ → ตาม", i, 1)
        if dnT and h[i - 1] < e20[i - 1] and h[i] >= e20[i] and c[i] < e20[i]:
            sig(F, B, rows, "ย่อแตะ EMA20 ในเทรนด์ → ตาม", i, -1)
        if l[i - 1] > e200[i - 1] and l[i] <= e200[i] and c[i] > e200[i]:
            sig(F, B, rows, "แตะ EMA200 แล้วปิดกลับ → เด้ง", i, 1)
        if h[i - 1] < e200[i - 1] and h[i] >= e200[i] and c[i] < e200[i]:
            sig(F, B, rows, "แตะ EMA200 แล้วปิดกลับ → เด้ง", i, -1)


def pivots(F, B, rows, k=2.0, tag=""):
    P = zz(B, k)
    a, c, n = B["atr"], B["c"], B["n"]
    legs = np.abs(np.diff([p[1] for p in P]))
    med = np.median(legs) if len(legs) else np.nan
    for m in range(4, len(P)):
        X, A, Bp, C = P[m - 3], P[m - 2], P[m - 1], P[m]
        conf = C[3]; at = a[conf]
        if not at > 0:
            continue
        # harmonic XABCD: X low, A high, B low, C high → long at D = A − 0.786 XA (mirror)
        d = 1 if X[2] == -1 else -1
        XA = (A[1] - X[1]) * d
        if XA > 0:
            ab = (A[1] - Bp[1]) * d / XA
            bc = (C[1] - Bp[1]) * d / max((A[1] - Bp[1]) * d, 1e-9)
            D = A[1] - d * 0.786 * XA
            if 0.382 <= ab <= 0.786 and 0.382 <= bc <= 0.886 and (D - Bp[1]) * d < 0:
                lvl(F, B, rows, "Harmonic XABCD (D=0.786) → กลับ", conf, D, d, X[1] - d * 0.1 * XA)
        # Elliott ABC proxy: impulse L0→H1 (X→A), A-leg A→B 38–79%, B-leg 38–89% → long at C = B − |A-leg| above L0
        if XA > 0 and 0.382 <= (A[1] - Bp[1]) * d / XA <= 0.786:
            al = (A[1] - Bp[1]) * d
            br = (C[1] - Bp[1]) * d / al
            Cl = C[1] - d * al
            if 0.382 <= br <= 0.886 and (Cl - X[1]) * d > 0:
                lvl(F, B, rows, "Elliott ABC (C=A) → กลับตามเทรนด์", conf, Cl, d, X[1])
        # double top / bottom: Bp ≈ ... use A (peak1), Bp (trough), C (peak2)
        if A[2] == C[2] and abs(A[1] - C[1]) <= 0.3 * at:
            dd = -A[2]; neck = Bp[1]; ext = max(A[1], C[1]) if A[2] == 1 else min(A[1], C[1])
            for i in range(conf, min(conf + 48, n)):
                if (B["h"][i] > ext) if A[2] == 1 else (B["l"][i] < ext):
                    break
                if (c[i] < neck) if A[2] == 1 else (c[i] > neck):
                    sig(F, B, rows, "Double top/bottom หลุดคอ → ตาม", i, dd); break
        # triangle: highs descending, lows ascending over last 4 pivots → breakout follow
        hs = [p for p in (X, A, Bp, C) if p[2] == 1]; ls = [p for p in (X, A, Bp, C) if p[2] == -1]
        if len(hs) == 2 and len(ls) == 2 and hs[1][1] < hs[0][1] and ls[1][1] > ls[0][1]:
            for i in range(conf, min(conf + 40, n)):
                if c[i] > hs[1][1]:
                    sig(F, B, rows, "Triangle breakout → ตาม", i, 1); break
                if c[i] < ls[1][1]:
                    sig(F, B, rows, "Triangle breakout → ตาม", i, -1); break
        # flag: strong impulse X→A (≥ 2 × median leg), A→Bp retrace ≤ 50 %, then break of A in impulse dir
        if XA > 0 and XA >= 2 * med and (A[1] - Bp[1]) * d / XA <= 0.5 and (C[1] - A[1]) * d < 0:
            for i in range(conf, min(conf + 40, n)):
                if (c[i] - A[1]) * d > 0:
                    sig(F, B, rows, "Flag breakout → ตาม", i, d); break
                if (c[i] - Bp[1]) * d < 0:
                    break
    # head & shoulders on 5 pivots
    for m in range(5, len(P)):
        LS, T1, H, T2, RS = P[m - 4:m + 1]
        conf = RS[3]; at = a[conf]
        if not at > 0 or LS[2] != H[2] or H[2] != RS[2]:
            continue
        s = H[2]
        if (H[1] - LS[1]) * s >= 0.5 * at and (H[1] - RS[1]) * s >= 0.5 * at and abs(LS[1] - RS[1]) <= 0.5 * at:
            neck = min(T1[1], T2[1]) if s == 1 else max(T1[1], T2[1])
            for i in range(conf, min(conf + 48, n)):
                if (B["h"][i] > H[1]) if s == 1 else (B["l"][i] < H[1]):
                    break
                if (c[i] < neck) if s == 1 else (c[i] > neck):
                    sig(F, B, rows, "Head & shoulders หลุดคอ → ตาม", i, -s); break


def supply_demand(F, B, rows):
    o, h, l, c, a = B["o"], B["h"], B["l"], B["c"], B["atr"]
    for i in range(20, B["n"] - 1):
        at = a[i - 1]
        if not at > 0 or abs(c[i] - o[i]) < 1.0 * at:
            continue
        for k in (1, 2, 3):
            base = slice(i - k, i)
            if np.all(h[base] - l[base] < 0.7 * at) and (k == 3 or not (h[i - k - 1] - l[i - k - 1] < 0.7 * at)):
                bh, bl = h[base].max(), l[base].min()
                if c[i] > o[i] and c[i] > bh:
                    lvl(F, B, rows, "Base แล้วพุ่ง (Demand) กลับมาแตะ → เด้ง", i, bh, 1, bl - 0.5 * at, nbars=480)
                elif c[i] < o[i] and c[i] < bl:
                    lvl(F, B, rows, "Base แล้วพุ่ง (Supply) กลับมาแตะ → เด้ง", i, bl, -1, bh + 0.5 * at, nbars=480)
                break


def news(F, rows):
    D, nym, o, c, atr = F["D"], F["nym"], F["o"], F["c"], F["atr"]
    for r in D.itertuples():
        s, e = int(r.s), int(r.e)
        k = np.flatnonzero(nym[s:e] == 510)
        if not len(k):
            continue
        i = s + k[0]; j = i + 4
        if j >= e or not atr[j] > 0:
            continue
        mv = c[j] - o[i]
        if abs(mv) < 0.3 * atr[j]:
            continue
        d = 1 if mv > 0 else -1
        ev(F, rows, "08:30 NY (เวลาข่าว) 5 นาทีแรก → ตาม", j, d, S)
        day = pd.Timestamp(int(r.day), unit="D")
        if day.dayofweek == 4 and day.day <= 7:
            ev(F, rows, "08:30 NY ศุกร์แรก (NFP) 5 นาทีแรก → ตาม", j, d, S)


def report(rows):
    R = pd.DataFrame(rows, columns=["tech", "kind", "yr", "trend", "win", "base"])
    out = []
    for tech, g in R.groupby("tech"):
        lf = lambda x: (x.win.mean() - x.base.mean()) * 100 if len(x) >= 30 else np.nan
        n = len(g); p = g.win.mean(); z = (p - g.base.mean()) / np.sqrt(max(p * (1 - p), 1e-9) / n)
        out.append(dict(tech=tech, n=n, win=p * 100, base=g.base.mean() * 100, lift=lf(g), z=z,
                        h1=lf(g[g.yr <= 2023]), h2=lf(g[g.yr >= 2024]), trend=lf(g[g.trend]), range=lf(g[~g.trend])))
    O = pd.DataFrame(out).sort_values("lift", ascending=False)
    O["ผ่าน"] = (O.h1 >= 2) & (O.h2 >= 2) & (O.z >= 2)
    O["กลับด้านผ่าน"] = (O.h1 <= -2) & (O.h2 <= -2) & (O.z <= -2)
    pd.set_option("display.width", 250); pd.set_option("display.max_columns", 30)
    print(O.round(1).to_string(index=False))


if __name__ == "__main__":
    F = frame(load(sys.argv[1:]))
    rows = []
    for rule in ("15min", "1h"):
        B = bars(F, rule)
        ichimoku(F, B, rows); mas(F, B, rows); pivots(F, B, rows); supply_demand(F, B, rows)
        r0 = len(rows); pivots(F, B, rows, 1.2)
        rows[r0:] = [(t + " zz1.2",) + r[1:] for r in rows[r0:] for t in [r[0]]]
        print(rule, len(rows), flush=True)
    news(F, rows); print("news", len(rows), flush=True)
    report(rows)
