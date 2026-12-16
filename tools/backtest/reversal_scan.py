"""Gold reversal scan 2021–2025 (HistData M1, EST fixed → UTC).
A) Level touch: first touch of a level in its valid window → bounce = +(ATR15+spread) away before 1 ATR15 through.
   Baseline: distance-matched random twin level (same creation time, distance × U(0.5,1.5)).
B) Event signals (sweeps, breaks, divergence, BB, ADR, SMT): entry at signal close, same bracket.
   Baseline: mean of long and short at the same times.
C) ZigZag pivots (reversal ≥ 0.5 ADR) near daily levels vs random same-day prices (lift).
D) When the day's / week's high and low form (Thai time).
Regime: Kaufman ER20 of daily closes up to yesterday ≥ 0.30 = trend, else range.
usage: python3 reversal_scan.py xau21.csv ... --xag xag21.csv ...   (files in year order)"""
import sys, numpy as np, pandas as pd
from qtcore_bt import load_histdata, resample, rma_atr, NY

SP_XAU, SP_XAG = 0.30, 0.03
rng = np.random.default_rng(7)


def load(paths):
    return pd.concat([load_histdata(p) for p in paths]).sort_index().loc[lambda d: ~d.index.duplicated()]


def frame(m1):
    T = m1.index; ny = T.tz_convert(NY)
    h, l, c, o = (m1[k].to_numpy() for k in "hlco")
    nym = (ny.hour * 60 + ny.minute).to_numpy()
    tday = (ny + pd.Timedelta(hours=6)).normalize().tz_localize(None).values.astype("datetime64[D]").astype(np.int64)
    m15 = resample(m1, "15min"); a15 = rma_atr(*(m15[k].to_numpy() for k in "hlc"))
    atr = pd.Series(a15, m15.index).shift(1).reindex(T, method="ffill").to_numpy()
    chg = np.r_[True, tday[1:] != tday[:-1]]
    ds = np.flatnonzero(chg); de = np.r_[ds[1:], len(c)]
    D = pd.DataFrame({"s": ds, "e": de, "day": tday[ds]})
    D["o"] = o[ds]; D["c"] = c[de - 1]
    D["h"] = np.maximum.reduceat(h, ds); D["l"] = np.minimum.reduceat(l, ds)
    D["dow"] = pd.to_datetime(D.day, unit="D").dt.dayofweek.to_numpy()  # 0 = Mon
    D["yr"] = pd.to_datetime(D.day, unit="D").dt.year.to_numpy()
    rngd = (D.h - D.l)
    D["adr"] = rngd.rolling(14).mean().shift(1)
    dc = D.c.diff().abs()
    D["er"] = ((D.c - D.c.shift(20)).abs() / dc.rolling(20).sum()).shift(1)
    D["trend"] = D.er >= 0.30
    D["wk"] = pd.to_datetime(D.day, unit="D").dt.isocalendar().week.to_numpy().astype(int) + D.yr * 100
    return dict(T=T, h=h, l=l, c=c, o=o, nym=nym, atr=atr, D=D, N=len(c), ny=ny)


def bracket(F, j, d, E, s, A=None):
    h, l, N = F["h"], F["l"], F["N"]
    A = F["atr"][j] if A is None else A
    if not A > 0 or j + 1 >= N:
        return None
    e = min(j + 1440, N)
    tgt, stp = E + d * (A + s), E - d * A
    if d == 1:
        t = h[j + 1:e] >= tgt; st = l[j:e] <= stp
    else:
        t = l[j + 1:e] <= tgt; st = h[j:e] >= stp
    kt = t.argmax() + 1 if t.any() else 1 << 30
    ks = st.argmax() if st.any() else 1 << 30
    if kt == ks == 1 << 30:
        return None
    return kt < ks


def touch(F, i0, i1, L, s):
    if i0 < 1 or i0 >= i1 or not np.isfinite(L):
        return None, None
    side = 1 if F["c"][i0 - 1] > L else -1
    seg = (F["l"][i0:i1] <= L) if side == 1 else (F["h"][i0:i1] >= L)
    if not seg.any():
        return None, None
    j = i0 + seg.argmax()
    return bracket(F, j, side, L, s), j


def first_at(F, s, e, mm):
    """first M1 index in [s,e) with NY minute-of-day == mm (or later in that day)"""
    nym = F["nym"][s:e]
    rel = (nym - 1080) % 1440; tgt = (mm - 1080) % 1440
    k = np.flatnonzero(rel >= tgt)
    return s + k[0] if len(k) else e


def day_levels(F):
    """list per day: (type, value, valid_from_idx) — known at valid_from"""
    D, h, l, c, o = F["D"], F["h"], F["l"], F["c"], F["o"]
    out = []
    wkH = wkL = None; cur_wk = None; pw = (np.nan, np.nan); monH = monL = np.nan; two = np.nan
    for d in range(len(D)):
        r = D.iloc[d]; s, e = int(r.s), int(r.e); lv = []
        if r.wk != cur_wk:
            if cur_wk is not None:
                pw = (wkH, wkL)
            cur_wk, wkH, wkL, monH, monL, two = r.wk, -np.inf, np.inf, np.nan, np.nan, np.nan
        if d > 0:
            p = D.iloc[d - 1]; H, Lo, C, O = p.h, p.l, p.c, p.o; R = H - Lo
            lv += [("PDH", H, s), ("PDL", Lo, s), ("PD 50%", (H + Lo) / 2, s)]
            up = C >= O
            for f, nm in ((.382, "Fib 38.2"), (.5, None), (.618, "Fib 61.8"), (.786, "Fib 78.6")):
                if nm:
                    lv.append((nm, H - f * R if up else Lo + f * R, s))
            lv += [("Fib ext 127", H + .272 * R, s), ("Fib ext 127", Lo - .272 * R, s),
                   ("Fib ext 162", H + .618 * R, s), ("Fib ext 162", Lo - .618 * R, s)]
            P = (H + Lo + C) / 3
            lv += [("Pivot P", P, s), ("Pivot R1/S1", 2 * P - Lo, s), ("Pivot R1/S1", 2 * P - H, s),
                   ("Pivot R2/S2", P + R, s), ("Pivot R2/S2", P - R, s),
                   ("Camarilla H3/L3", C + R * 1.1 / 4, s), ("Camarilla H3/L3", C - R * 1.1 / 4, s),
                   ("Camarilla H4/L4", C + R * 1.1 / 2, s), ("Camarilla H4/L4", C - R * 1.1 / 2, s)]
            ps, pe = int(p.s), int(p.e)
            cc = np.round(c[ps:pe] * 2) / 2
            v, n = np.unique(cc, return_counts=True)
            lv.append(("POC วันก่อน (TPO)", v[n.argmax()], s))
        if np.isfinite(pw[0]):
            lv += [("PWH", pw[0], s), ("PWL", pw[1], s), ("PW 50%", (pw[0] + pw[1]) / 2, s)]
        if np.isfinite(monH) and r.dow > 0:
            lv += [("H/L จันทร์", monH, s), ("H/L จันทร์", monL, s)]
        if np.isfinite(two):
            lv.append(("TWO", two, s))
        lv.append(("Daily open 18:00", o[s], s))
        i00 = first_at(F, s, e, 0)
        if i00 < e:
            lv.append(("TDO 00:00", o[i00], i00))
            # Asia 20:00–00:00 NY
            ia = first_at(F, s, e, 1200)
            if ia < i00:
                lv += [("Asia H/L", h[ia:i00].max(), i00), ("Asia H/L", l[ia:i00].min(), i00)]
            i06 = first_at(F, s, e, 360)
            if i06 < e and i06 > i00:
                lv += [("London H/L", h[i00:i06].max(), i06), ("London H/L", l[i00:i06].min(), i06)]
        for st, nm in ((10, "เลขกลม $10"), (50, "เลขกลม $50"), (100, "เลขกลม $100")):
            b = np.floor(o[s] / st) * st
            for x in (b, b + st):
                if nm == "เลขกลม $10" and x % 50 == 0:
                    continue
                if nm == "เลขกลม $50" and x % 100 == 0:
                    continue
                lv.append((nm, x, s))
        out.append(lv)
        wkH, wkL = max(wkH, r.h), min(wkL, r.l)
        if r.dow == 0:
            monH, monL = r.h, r.l
            two = np.nan
        elif r.dow == 1 and not np.isfinite(two):
            two = o[s]
    return out


def h1_struct(F):
    """H1 fractal swings, FVG, OB (3-bar), MSNR close pivots → (type, value, from_idx, until_idx)"""
    T = F["T"]
    m1 = pd.DataFrame({"o": F["o"], "h": F["h"], "l": F["l"], "c": F["c"]}, index=T)
    H1 = resample(m1, "60min"); hh, ll, cc, oo = (H1[k].to_numpy() for k in "hlco")
    pos = np.searchsorted(T.values, H1.index.values)  # first M1 of each H1 bar
    end = np.r_[pos[1:], F["N"]]
    out = []; n = len(cc); exp = 10 * 1440
    for i in range(2, n - 2):
        if hh[i] == hh[i - 2:i + 3].max():
            out.append(("Swing H1 (ERL)", hh[i], end[i + 2], end[i + 2] + exp))
        if ll[i] == ll[i - 2:i + 3].min():
            out.append(("Swing H1 (ERL)", ll[i], end[i + 2], end[i + 2] + exp))
        if cc[i] == cc[i - 2:i + 3].max():
            out.append(("MSNR A/V H1", cc[i], end[i + 2], end[i + 2] + exp))
        if cc[i] == cc[i - 2:i + 3].min():
            out.append(("MSNR A/V H1", cc[i], end[i + 2], end[i + 2] + exp))
    for i in range(2, n):
        if ll[i] > hh[i - 2]:
            out.append(("FVG H1 ขอบ", ll[i], end[i], end[i] + exp)); out.append(("FVG H1 C.E.", (ll[i] + hh[i - 2]) / 2, end[i], end[i] + exp))
            if cc[i - 1] > oo[i - 1]:
                out.append(("OB H1 3 แท่ง", hh[i - 2], end[i], end[i] + exp))
        if hh[i] < ll[i - 2]:
            out.append(("FVG H1 ขอบ", hh[i], end[i], end[i] + exp)); out.append(("FVG H1 C.E.", (hh[i] + ll[i - 2]) / 2, end[i], end[i] + exp))
            if cc[i - 1] < oo[i - 1]:
                out.append(("OB H1 3 แท่ง", ll[i - 2], end[i], end[i] + exp))
    return out, H1, pos, end


def day_of(F, j):
    D = F["D"]; k = np.searchsorted(D.s.values, j, side="right") - 1
    return D.iloc[k]


def rec(rows, tech, kind, F, j, win, base):
    if win is None or base is None or j is None:
        return
    r = day_of(F, j)
    if not np.isfinite(r.er):
        return
    rows.append((tech, kind, int(r.yr), bool(r.trend), float(win), float(base)))


def level_tests(F, s, rows):
    D = F["D"]
    for d, lv in enumerate(day_levels(F)):
        e = int(D.e.iloc[d])
        for tp, L, i0 in lv:
            w, j = touch(F, i0, e, L, s)
            if j is None:
                continue
            c0 = F["c"][i0 - 1]; Lr = c0 + (L - c0) * rng.uniform(0.5, 1.5)
            b, jb = touch(F, i0, e, Lr, s)
            rec(rows, tp, "แตะแล้วเด้ง", F, j, w, b)
    st, *_ = h1_struct(F)
    for tp, L, i0, i1 in st:
        i1 = min(i1, F["N"])
        w, j = touch(F, i0, i1, L, s)
        if j is None:
            continue
        c0 = F["c"][i0 - 1]; Lr = c0 + (L - c0) * rng.uniform(0.5, 1.5)
        b, _ = touch(F, i0, i1, Lr, s)
        rec(rows, tp, "แตะแล้วเด้ง", F, j, w, b)


def ev(F, rows, tech, j, d, s, E=None):
    E = F["c"][j] if E is None else E
    w = bracket(F, j, d, E, s)
    bl, bs = bracket(F, j, 1, E, s), bracket(F, j, -1, E, s)
    if w is None or bl is None or bs is None:
        return
    rec(rows, tech, "สัญญาณ", F, j, w, (bl + bs) / 2)


def rsi(c, n=14):
    d = np.diff(c, prepend=c[0]); up = np.where(d > 0, d, 0); dn = np.where(d < 0, -d, 0)
    a = pd.Series(up).ewm(alpha=1 / n, adjust=False).mean().to_numpy(); b = pd.Series(dn).ewm(alpha=1 / n, adjust=False).mean().to_numpy()
    return 100 - 100 / (1 + a / np.maximum(b, 1e-12))


def event_tests(F, s, rows, G=None):
    D, h, l, c, nym = F["D"], F["h"], F["l"], F["c"], F["nym"]
    m1 = pd.DataFrame({"h": h, "l": l, "c": c, "o": F["o"]}, index=F["T"])
    M15 = resample(m1, "15min"); p15 = np.searchsorted(F["T"].values, M15.index.values); e15 = np.r_[p15[1:], F["N"]] - 1
    h15, l15, c15 = (M15[k].to_numpy() for k in "hlc"); nm15 = nym[p15]
    dix = np.searchsorted(D.s.values, p15, side="right") - 1
    if G is not None:
        gm = pd.DataFrame({"h": G["h"], "l": G["l"]}, index=G["T"]).reindex(F["T"], method="ffill")
        gh, gl = gm.h.to_numpy(), gm.l.to_numpy()
        gD = G["D"].set_index("day")
    seen = {}
    for k in range(len(c15)):
        d = dix[k]
        if d < 1:
            continue
        PH, PL = D.h.iloc[d - 1], D.l.iloc[d - 1]; j = e15[k]; m = nm15[k]
        kz = (120 <= m < 300) or (420 <= m < 600)
        for side, lvl in ((1, PH), (-1, PL)):
            over = h15[k] > lvl if side == 1 else l15[k] < lvl
            back = c15[k] < lvl if side == 1 else c15[k] > lvl
            if over and back:
                if kz and not seen.get(("kz", d, side)):
                    seen[("kz", d, side)] = 1; ev(F, rows, "กวาด PDH/PDL แบบเข้ม (killzone) → กลับ", j, -side, s)
                if not seen.get(("sw", d, side)):
                    seen[("sw", d, side)] = 1; ev(F, rows, "กวาด PDH/PDL ทุกเวลา → กลับ", j, -side, s)
            if over and not back and not seen.get(("br", d, side)):
                seen[("br", d, side)] = 1; ev(F, rows, "ปิดทะลุ PDH/PDL → ไปต่อ", j, side, s)
            if over and G is not None and not seen.get(("smt", d, side)):
                seen[("smt", d, side)] = 1
                dd = int(D.day.iloc[d])
                if dd in gD.index:
                    gi = gD.index.get_loc(dd)
                    if gi >= 1:
                        gP = gD.h.iloc[gi - 1] if side == 1 else gD.l.iloc[gi - 1]
                        s0 = int(D.s.iloc[d])
                        gx = gh[s0:j + 1].max() if side == 1 else gl[s0:j + 1].min()
                        if np.isfinite(gx) and ((side == 1 and gx <= gP) or (side == -1 and gx >= gP)):
                            ev(F, rows, "SMT ทอง/เงิน ที่ PDH/PDL → กลับ", j, -side, s)
        # Judas: London (00:00–05:00 NY) sweeps Asia H/L and closes back
        if 0 <= m < 300:
            s0 = int(D.s.iloc[d]); ia = first_at(F, s0, int(D.e.iloc[d]), 1200); i00 = first_at(F, s0, int(D.e.iloc[d]), 0)
            if ia < i00:
                AH, AL = h[ia:i00].max(), l[ia:i00].min()
                for side, lvl in ((1, AH), (-1, AL)):
                    over = h15[k] > lvl if side == 1 else l15[k] < lvl
                    back = c15[k] < lvl if side == 1 else c15[k] > lvl
                    if over and back and not seen.get(("as", d, side)):
                        seen[("as", d, side)] = 1; ev(F, rows, "London กวาด Asia H/L → กลับ (Judas)", j, -side, s)
    # ADR exhaustion: first touch of 100% ADR range → fade
    for d in range(len(D)):
        r = D.iloc[d]
        if not np.isfinite(r.adr):
            continue
        s0, e0 = int(r.s), int(r.e)
        hi = np.maximum.accumulate(h[s0:e0]); lo = np.minimum.accumulate(l[s0:e0]); k = np.flatnonzero(hi - lo >= r.adr)
        if len(k):
            j = s0 + k[0]; up = h[j] >= hi[k[0]] and (j == s0 or hi[k[0]] > hi[k[0] - 1])
            ev(F, rows, "ADR ครบ 100% → กลับ", j, -1 if up else 1, s, E=c[j])
    # H1: Wyckoff spring/upthrust (48-bar range), RSI divergence, Bollinger/Keltner extremes
    H1 = resample(m1, "60min"); ph = np.searchsorted(F["T"].values, H1.index.values); e1 = np.r_[ph[1:], F["N"]] - 1
    hh, ll, cc = (H1[k].to_numpy() for k in "hlc"); n = len(cc)
    r14 = rsi(cc); ma = pd.Series(cc).rolling(20).mean().to_numpy(); sd = pd.Series(cc).rolling(20).std().to_numpy()
    a1 = rma_atr(hh, ll, cc); em = pd.Series(cc).ewm(span=20, adjust=False).mean().to_numpy()
    rh = pd.Series(hh).rolling(48).max().shift(1).to_numpy(); rl = pd.Series(ll).rolling(48).min().shift(1).to_numpy()
    lastH = lastL = None
    for i in range(50, n):
        j = e1[i]
        if hh[i] > rh[i] and cc[i] < rh[i]:
            ev(F, rows, "Wyckoff upthrust/spring H1", j, -1, s)
        if ll[i] < rl[i] and cc[i] > rl[i]:
            ev(F, rows, "Wyckoff upthrust/spring H1", j, 1, s)
        if cc[i] > ma[i] + 2 * sd[i]:
            ev(F, rows, "Bollinger นอกกรอบ H1 → กลับ", j, -1, s)
        elif cc[i] < ma[i] - 2 * sd[i]:
            ev(F, rows, "Bollinger นอกกรอบ H1 → กลับ", j, 1, s)
        if cc[i] > em[i] + 2 * a1[i]:
            ev(F, rows, "Keltner นอกกรอบ H1 → กลับ", j, -1, s)
        elif cc[i] < em[i] - 2 * a1[i]:
            ev(F, rows, "Keltner นอกกรอบ H1 → กลับ", j, 1, s)
        p = i - 2  # fractal confirmed at i
        if hh[p] == hh[p - 2:p + 3].max():
            if lastH and p - lastH[0] <= 40 and hh[p] > lastH[1] and r14[p] < lastH[2]:
                ev(F, rows, "RSI divergence H1 → กลับ", j, -1, s)
            lastH = (p, hh[p], r14[p])
        if ll[p] == ll[p - 2:p + 3].min():
            if lastL and p - lastL[0] <= 40 and ll[p] < lastL[1] and r14[p] > lastL[2]:
                ev(F, rows, "RSI divergence H1 → กลับ", j, 1, s)
            lastL = (p, ll[p], r14[p])


def zigzag(F):
    """pivots on M1 with threshold 0.5 × ADR14 of the day → list of (idx, price, +1 high / -1 low)"""
    D, h, l = F["D"], F["h"], F["l"]
    thr = np.repeat(D.adr.to_numpy() * 0.5, (D.e - D.s).to_numpy())
    piv = []; d = 0; ei = 0; ep = h[0]
    for i in range(1, F["N"]):
        t = thr[i]
        if not t > 0:
            continue
        if d >= 0:
            if h[i] > ep or d == 0:
                if d == 0 or h[i] > ep:
                    ep, ei = h[i], i
                if d == 0:
                    d = 1
            elif ep - l[i] >= t:
                piv.append((ei, ep, 1)); d, ep, ei = -1, l[i], i
        else:
            if l[i] < ep:
                ep, ei = l[i], i
            elif h[i] - ep >= t:
                piv.append((ei, ep, -1)); d, ep, ei = 1, h[i], i
    return piv


def pivot_scan(F, rows2):
    D = F["D"]; lvls = day_levels(F); piv = zigzag(F); h, l = F["h"], F["l"]
    for j, p, t in piv:
        d = np.searchsorted(D.s.values, j, side="right") - 1; r = D.iloc[d]
        if not np.isfinite(r.er) or not np.isfinite(r.adr):
            continue
        tol = 0.05 * r.adr
        types = set(x[0] for x in lvls[d])
        for tp in types:
            vs = [v for x, v, f in lvls[d] if x == tp and f <= j]
            hit = any(abs(v - p) <= tol for v in vs)
            # เส้นสุ่มข้างๆ: เลื่อนเส้นจริง ±(0.1–0.3 ADR) ทั้งสองทาง → ตรงเส้นจริง หรือแค่อยู่แถวนั้น
            dl = rng.uniform(0.1, 0.3) * r.adr
            hr = (any(abs(v + dl - p) <= tol for v in vs) + any(abs(v - dl - p) <= tol for v in vs)) / 2
            rows2.append((tp, int(r.yr), bool(r.trend), hit, hr))


def time_stats(F):
    D, h, l, T = F["D"], F["h"], F["l"], F["T"]
    th = T.tz_convert("Asia/Bangkok").hour.to_numpy()
    hiH, loH = [], []
    for _, r in D.iterrows():
        s, e = int(r.s), int(r.e)
        hiH.append(th[s + h[s:e].argmax()]); loH.append(th[s + l[s:e].argmin()])
    D = D.assign(hiH=hiH, loH=loH)
    either = pd.concat([D.hiH, D.loH]).value_counts(normalize=True).sort_index() * 100
    print("\n## ชั่วโมง (ไทย) ที่เกิดสูง/ต่ำของวัน: % ของวัน (เฉลี่ยสูงกับต่ำ)")
    print(" ".join(f"{k:02d}:{v:.0f}" for k, v in either.items()))
    for tr in (True, False):
        x = D[D.trend == tr]; e2 = pd.concat([x.hiH, x.loH]).value_counts(normalize=True) * 100
        print(("เทรนด์" if tr else "ไซด์เวย์"), "top:", ", ".join(f"{k:02d}น. {v:.0f}%" for k, v in e2.sort_values(ascending=False).head(5).items()))
    W = D.groupby("wk").agg(hd=("h", "idxmax"), ld=("l", "idxmin"))
    hd = D.loc[W.hd, "dow"].value_counts(normalize=True).sort_index() * 100; ld = D.loc[W.ld, "dow"].value_counts(normalize=True).sort_index() * 100
    nm = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"]
    print("สูงของสัปดาห์:", " ".join(f"{nm[k]} {v:.0f}%" for k, v in hd.items()), "| ต่ำ:", " ".join(f"{nm[k]} {v:.0f}%" for k, v in ld.items()))
    print("วันเทรนด์ %:", (D.trend.mean() * 100).round(1), "| ต่อปี:", D.groupby("yr").trend.mean().mul(100).round(0).to_dict())


def report(rows, rows2):
    R = pd.DataFrame(rows, columns=["tech", "kind", "yr", "trend", "win", "base"])
    R.to_csv("/tmp/revscan_rows.csv", index=False)
    out = []
    for (tech, kind), g in R.groupby(["tech", "kind"]):
        def lf(x):
            return (x.win.mean() - x.base.mean()) * 100 if len(x) >= 30 else np.nan
        n = len(g); p = g.win.mean(); z = (p - g.base.mean()) / np.sqrt(max(p * (1 - p), 1e-9) / n)
        h1, h2 = g[g.yr <= 2023], g[g.yr >= 2024]
        yrs = {y: lf(g[g.yr == y]) for y in range(2021, 2026)}
        out.append(dict(tech=tech, kind=kind, n=n, win=p * 100, base=g.base.mean() * 100, lift=lf(g), z=z,
                        h1=lf(h1), h2=lf(h2), trend=lf(g[g.trend]), range=lf(g[~g.trend]), **{str(k): v for k, v in yrs.items()}))
    O = pd.DataFrame(out).sort_values("lift", ascending=False)
    O["ผ่าน"] = (O.h1 >= 2) & (O.h2 >= 2) & (O.z >= 2)
    pd.set_option("display.width", 250); pd.set_option("display.max_columns", 30)
    print("\n## A/B: เด้งหรือไปต่อ 1 ATR15 หลังหักสเปรด (lift = จุด % เหนือสุ่ม) · ผ่าน = ≥ +2 ทั้ง 2021–23 และ 2024–25 และ z ≥ 2")
    print(O.round(1).to_string(index=False))
    P = pd.DataFrame(rows2, columns=["tp", "yr", "trend", "hit", "hr"])
    Q = P.groupby("tp").agg(piv=("hit", "mean"), rnd=("hr", "mean"), n=("hit", "size"))
    for nm, m in (("h1", P.yr <= 2023), ("h2", P.yr >= 2024), ("trend", P.trend), ("range", ~P.trend)):
        g = P[m].groupby("tp"); Q["lift_" + nm] = g.hit.mean() / g.hr.mean().replace(0, np.nan)
    Q["lift"] = Q.piv / Q.rnd.replace(0, np.nan)
    print("\n## C: จุดกลับตัวใหญ่ (≥ 0.5 ADR) อยู่ใกล้เส้น (≤ 5% ADR) กี่ % เทียบเส้นเลื่อน ±0.1–0.3 ADR")
    print((Q.sort_values("lift", ascending=False) * [100, 100, 1, 1, 1, 1, 1, 1]).round(2).to_string())


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "--pivots-only"]; k = a.index("--xag") if "--xag" in a else len(a)
    F = frame(load(a[:k])); G = frame(load(a[k + 1:])) if k < len(a) else None
    rows, rows2 = [], []
    if "--pivots-only" in sys.argv:
        rows = pd.read_csv("/tmp/revscan_rows.csv").itertuples(index=False, name=None)
        rows = list(rows)
    else:
        level_tests(F, SP_XAU, rows); print("levels", len(rows), flush=True)
        event_tests(F, SP_XAU, rows, G); print("events", len(rows), flush=True)
    pivot_scan(F, rows2); time_stats(F)
    report(rows, rows2)
