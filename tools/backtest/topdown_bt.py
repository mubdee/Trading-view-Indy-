"""Backtest QT TOP-DOWN V1.0 checklist on HistData M1 (gold 2021–2025) — mirrors qt-topdown-dev.pine.
M5 state machine: close beyond PDH/PDL → push ≥ 2 ATR5 → retest zone lvl ± 1 ATR5 → MSS (close past pivot 2/2 formed after touch)
→ plan entry = MSS close, SL = pullback extreme ± 0.1 ATR5, TP1 = day high/low. Checklist s1..s6, GO = s1 s4 s5 s6, ≥5/6, RR ≥ 1.5.
(a) lift vs random with reversal_scan.ev (1 ATR15 bracket, same as §10/§11)  (b) the plan itself: TP1 before SL in the same day, R after spread.
usage: python3 topdown_bt.py xau21.csv ... (year order)"""
import sys
import numpy as np
import pandas as pd
from qtcore_bt import resample, rma_atr
from reversal_scan import load, frame, ev, SP_XAU

S = SP_XAU
TH = "Asia/Bangkok"


def fvg_states(F, rule):
    m1 = pd.DataFrame({"o": F["o"], "h": F["h"], "l": F["l"], "c": F["c"]}, index=F["T"])
    B = resample(m1, rule); h, l = B.h.to_numpy(), B.l.to_numpy(); n = len(B)
    bear, bull = [], []
    out = np.full((n, 4), np.nan)          # state after bar k-1 closed → usable during bar k
    for k in range(n):
        j = k - 1
        if j >= 2:
            if l[j - 2] > h[j]:
                bear.append([l[j - 2], h[j]]); bear = bear[-12:]
            if h[j - 2] < l[j]:
                bull.append([l[j], h[j - 2]]); bull = bull[-12:]
            bear = [[t, max(b, h[j]) if h[j] > b else b] for t, b in bear if h[j] < t]
            bull = [[min(t, l[j]) if l[j] < t else t, b] for t, b in bull if l[j] > b]
        if bear:
            t, b = min(bear, key=lambda x: x[1]); out[k, 0:2] = t, b
        if bull:
            t, b = max(bull, key=lambda x: x[0]); out[k, 2:4] = t, b
    return B.index.values, out


def at(times, vals, t):
    k = np.searchsorted(times, t, side="right") - 1
    return vals[k] if k >= 0 else np.full(vals.shape[1], np.nan)


def run(F, dk=2.0, zk=1.0, pv=2, adrMin=0.25, rrMin=1.5, w=((20, 23), (14, 17))):
    m1 = pd.DataFrame({"o": F["o"], "h": F["h"], "l": F["l"], "c": F["c"]}, index=F["T"])
    M = resample(m1, "5min"); T = M.index; o, h, l, c = (M[k].to_numpy() for k in "ohlc")
    a = rma_atr(h, l, c); n = len(c)
    m1end = np.r_[np.searchsorted(F["T"].values, T.values[1:]), F["N"]] - 1
    ny = T.tz_convert("America/New_York"); th = T.tz_convert(TH)
    tday = (ny + pd.Timedelta(hours=6)).normalize().tz_localize(None).values.astype("datetime64[D]").astype(np.int64)
    D = F["D"].set_index("day")
    t4, s4v = fvg_states(F, "4h"); t1, s1v = fvg_states(F, "1h")
    nyh = ny.hour.to_numpy(); thh = th.hour.to_numpy()
    sig = []
    pH = pL = dH = dL = tdo = np.nan; dirn = 0; st = 0; cur = None
    for i in range(n):
        if tday[i] != cur:
            cur = tday[i]; pH, pL, dH, dL = dH, dL, h[i], l[i]; tdo = np.nan; dirn = 0; st = 0
            dr = D.loc[cur] if cur in D.index else None
        else:
            dH = max(dH, h[i]); dL = min(dL, l[i])
        if np.isnan(tdo) and nyh[i] == 0:
            tdo = o[i]
        if np.isnan(pH) or np.isnan(a[i]) or dr is None:
            continue
        pvL = pvH = np.nan
        if i >= 2 * pv:
            k = i - pv
            if l[k] < l[k - pv:k].min() and l[k] < l[k + 1:i + 1].min():
                pvL = l[k]
            if h[k] > h[k - pv:k].max() and h[k] > h[k + 1:i + 1].max():
                pvH = h[k]
        brU = c[i] > pH and (dirn != 1 or (st >= 5 and c[i - 1] <= pH))
        brD = c[i] < pL and (dirn != -1 or (st >= 5 and c[i - 1] >= pL))
        if brU or brD:
            dirn = 1 if brU else -1; lvl = pH if brU else pL; st = 1
            ext = h[i] if brU else l[i]; xT = i; zT, zB = lvl + zk * a[i], lvl - zk * a[i]; pl = np.nan; tT = None
        elif st in (1, 2):
            if (h[i] > ext) if dirn > 0 else (l[i] < ext):
                ext = h[i] if dirn > 0 else l[i]; xT = i; pl = np.nan
            if dirn < 0 and not np.isnan(pvL) and i - pv > xT:
                pl = pvL
            if dirn > 0 and not np.isnan(pvH) and i - pv > xT:
                pl = pvH
            if (c[i] < zB) if dirn > 0 else (c[i] > zT):
                st = 7
            elif st == 1 and (ext - lvl) * dirn >= dk * a[i]:
                st = 2
            elif st == 2 and ((l[i] <= zT) if dirn > 0 else (h[i] >= zB)):
                st = 3; tT = i; px = l[i] if dirn > 0 else h[i]
        elif st == 3:
            px = min(px, l[i]) if dirn > 0 else max(px, h[i])
            if (c[i] < zB) if dirn > 0 else (c[i] > zT):
                st = 7
            else:
                if dirn > 0 and not np.isnan(pvH) and i - pv > xT:
                    pl = pvH
                if dirn < 0 and not np.isnan(pvL) and i - pv > xT:
                    pl = pvL
                if not np.isnan(pl) and ((c[i] > pl) if dirn > 0 else (c[i] < pl)):
                    st = 4; en = c[i]; sl = px - dirn * 0.1 * a[i]; tp = dH if dirn > 0 else dL
                    adr = dr.adr; ref = o[i] if False else (tdo if not np.isnan(tdo) else dr.o)
                    edge = dH - adr if dirn < 0 else dL + adr
                    left = (en - edge) if dirn < 0 else (edge - en)
                    s4 = adr > 0 and left >= adrMin * adr
                    v4 = at(t4, s4v, T.values[i]); v1 = at(t1, s1v, T.values[i])
                    if dirn < 0:
                        s2 = not np.isnan(v4[0]) and en < v4[0] and en < ref; s3 = not np.isnan(v1[0]) and en < v1[0] and en < ref
                    else:
                        s2 = not np.isnan(v4[3]) and en > v4[3] and en > ref; s3 = not np.isnan(v1[3]) and en > v1[3] and en > ref
                    s5 = any((s <= thh[i] < e) for s, e in w)
                    risk = abs(en - sl); rr = abs(tp - en) / risk if risk > 0 else np.nan
                    nok = 2 + s2 + s3 + s4 + s5
                    go = s4 and s5 and nok >= 5 and rr >= rrMin
                    sig.append(dict(j=int(m1end[i]), d=dirn, en=en, sl=sl, tp=tp, rr=rr, s2=s2, s3=s3, s4=s4, s5=s5,
                                    nok=nok, go=go, de=int(dr.e), trend=bool(dr.trend), yr=int(dr.yr),
                                    cnt=(dr.er >= 0.3) and np.sign(dr.c - dr.o) * 0 == 0))
                elif i > tT and ((h[i] > ext) if dirn > 0 else (l[i] < ext)):
                    ext = h[i] if dirn > 0 else l[i]; xT = i; pl = np.nan; tT = None; st = 2
        elif st == 4:
            if (l[i] <= sl) if dirn > 0 else (h[i] >= sl):
                st = 6
            elif (h[i] >= tp) if dirn > 0 else (l[i] <= tp):
                st = 5
    return sig


def plan_R(F, s):
    j0, j1, d = s["j"] + 1, s["de"], s["d"]
    en = s["en"] + d * S / 2; risk = abs(en - s["sl"])
    if risk <= 0 or j0 >= j1:
        return np.nan
    hh, ll = F["h"][j0:j1], F["l"][j0:j1]
    hitS = (ll <= s["sl"]) if d > 0 else (hh >= s["sl"])
    hitT = (hh >= s["tp"] + S / 2) if d > 0 else (ll <= s["tp"] - S / 2)
    ks = hitS.argmax() if hitS.any() else 10**9; kt = hitT.argmax() if hitT.any() else 10**9
    if ks <= kt and ks < 10**9:
        return -1.0
    if kt < 10**9:
        return (abs(s["tp"] - en) - S / 2) / risk
    return d * (F["c"][j1 - 1] - en) / risk


if __name__ == "__main__":
    F = frame(load(sys.argv[1:]))
    sig = run(F)
    sets = {"ทุก MSS (ไม่กรอง)": sig, "GO (ครบเช็กลิสต์)": [s for s in sig if s["go"]],
            "MSS + ในช่วงเวลา": [s for s in sig if s["s5"]], "MSS + H4 + H1": [s for s in sig if s["s2"] and s["s3"]]}
    for name, ss in sets.items():
        rows = []
        for s in ss:
            ev(F, rows, name, s["j"], s["d"], S)
        R = pd.DataFrame(rows, columns=["tech", "kind", "yr", "trend", "win", "base"])
        Rr = np.array([plan_R(F, s) for s in ss]); yrs = np.array([s["yr"] for s in ss])
        if len(R) == 0:
            print(name, "n=0"); continue
        lift = lambda x: (x.win.mean() - x.base.mean()) * 100 if len(x) >= 20 else np.nan
        p = R.win.mean(); z = (p - R.base.mean()) / np.sqrt(p * (1 - p) / len(R))
        wr = lambda m: np.nanmean(Rr[m] > 0) * 100 if m.sum() >= 20 else np.nan
        ar = lambda m: np.nanmean(Rr[m]) if m.sum() >= 20 else np.nan
        h1m, h2m = yrs <= 2023, yrs >= 2024
        print(f"{name}: n={len(ss)} ({len(ss)/5:.0f}/ปี) · ATR-bracket lift {lift(R):+.1f} z {z:.1f} · 21–23 {lift(R[R.yr<=2023]):+.1f} · 24–25 {lift(R[R.yr>=2024]):+.1f}"
              f" · แผนจริง ชนะ TP1 {wr(np.ones(len(Rr),bool)):.0f}% เฉลี่ย {ar(np.ones(len(Rr),bool)):+.2f}R (21–23 {ar(h1m):+.2f}R · 24–25 {ar(h2m):+.2f}R)")
        print("   ต่อปี R:", {y: round(float(np.nanmean(Rr[yrs == y])), 2) for y in sorted(set(yrs))}, " n:", {y: int((yrs == y).sum()) for y in sorted(set(yrs))})
