"""Zone-selection recipe backtest · gold (XAUUSD) + silver pair · Dukascopy M5 2017-01 .. 2018-06
Recipes: R1 ICT2022 · R2 X model · R3 Quarterly Theory · R4 A+ 4-dimension (+ ablations)
All decisions use only closed bars. Exits on M5 (SL first if both hit in one bar). Spread 0.30$ per trade."""
import numpy as np, pandas as pd
D = '/home/claude/data/'
import os
SPREAD = float(os.environ.get('SPREAD', '0.30'))

def load(sym):
    df = pd.concat([pd.read_csv(D + f'{sym}_{y}_m5.csv', index_col=0, parse_dates=True) for y in (2017, 2018)])
    df.index = df.index.tz_localize('UTC').tz_convert('America/New_York')
    df.index = df.index.as_unit('ns')
    return df[~df.index.duplicated()].sort_index()

def rs(df, rule, offset=None):
    return df.resample(rule, offset=offset, label='left', closed='left').agg(
        {'open': 'first', 'high': 'max', 'low': 'min', 'close': 'last'}).dropna()

def rma(x, n=14):
    out = np.full(len(x), np.nan); a = np.nan
    for i, v in enumerate(x):
        a = v if np.isnan(a) else (a * (n - 1) + v) / n
        out[i] = a
    return out

G5, S5 = load('XAUUSD'), load('XAGUSD')
G, S = rs(G5, '15min'), rs(S5, '15min')
S = S.reindex(G.index)
H1, H4 = rs(G5, '1h'), rs(G5, '4h', offset='1h')
H1.index = H1.index.as_unit('ns'); H4.index = H4.index.as_unit('ns'); G.index = G.index.as_unit('ns'); S.index = S.index.as_unit('ns')   # H4 aligned to 17:00/21:00 NY
t = G.index
o, h, l, c = (G[k].values for k in ('open', 'high', 'low', 'close'))
so, sh, sl_, sc = (S[k].values for k in ('open', 'high', 'low', 'close'))
n = len(G)
tr = np.maximum(h - l, np.abs(h - np.r_[c[0], c[:-1]]), np.abs(l - np.r_[c[0], c[:-1]]))
atr = rma(tr); arng = rma(h - l)
nym = t.hour * 60 + t.minute
m18 = ((nym + 360) % 1440).values
tday = (t + pd.Timedelta(hours=6)).date
dayid = pd.factorize(tday)[0]
q6 = m18 // 360

# ---- day stats: PDH/PDL, Asia H/L (20:00-00:00 NY), TDO, Q1 (18:00-00:00) gold & silver
dfd = pd.DataFrame({'d': dayid, 'h': h, 'l': l, 'm': m18, 'o': o, 'sh': sh, 'sl': sl_})
dh = dfd.groupby('d')['h'].max(); dl = dfd.groupby('d')['l'].min()
PDH = dh.shift(1).reindex(dayid).values; PDL = dl.shift(1).reindex(dayid).values
asia = dfd[(dfd.m >= 120) & (dfd.m < 360)]
ASH = asia.groupby('d')['h'].max().reindex(dayid).values; ASL = asia.groupby('d')['l'].min().reindex(dayid).values
TDO = dfd[dfd.m == 360].groupby('d')['o'].first().reindex(dayid).values
q1 = dfd[dfd.m < 360]
Q1H = q1.groupby('d')['h'].max().reindex(dayid).values; Q1L = q1.groupby('d')['l'].min().reindex(dayid).values
SQ1H = q1.groupby('d')['sh'].max().reindex(dayid).values; SQ1L = q1.groupby('d')['sl'].min().reindex(dayid).values

def kz(i):
    m = m18[i]
    return (480 <= m < 720) or (780 <= m < 1020)

# ---- exits on M5
g5t = G5.index.asi8; g5h = G5.high.values; g5l = G5.low.values; g5c = G5.close.values
g5day = pd.factorize((G5.index + pd.Timedelta(hours=6)).date)[0]
d2i = {d: k for k, d in enumerate(pd.unique(tday))}
g5d = np.array([d2i.get(d, -1) for d in (G5.index + pd.Timedelta(hours=6)).date])

def exit_r(t0, d, entry, sl, tp, limit=False, expire=None):
    """t0: time (ns) from which to look · returns R net or None (limit not filled)"""
    k = np.searchsorted(g5t, t0)
    risk = abs(entry - sl); day = g5d[k] if k < len(g5d) else -1
    filled = not limit
    while k < len(g5t) and g5d[k] == day:
        if not filled:
            if expire is not None and g5t[k] >= expire:
                return None
            if (d > 0 and g5l[k] <= entry) or (d < 0 and g5h[k] >= entry):
                filled = True
                if (d > 0 and g5l[k] <= sl) or (d < 0 and g5h[k] >= sl):
                    return -1 - SPREAD / risk
            k += 1; continue
        if (d > 0 and g5l[k] <= sl) or (d < 0 and g5h[k] >= sl):
            return -1 - SPREAD / risk
        if (d > 0 and g5h[k] >= tp) or (d < 0 and g5l[k] <= tp):
            return abs(tp - entry) / risk - SPREAD / risk
        k += 1
    if not filled:
        return None
    last = g5c[k - 1]
    return d * (last - entry) / risk - SPREAD / risk

def disp(j, d):   # displacement candle j (body >= 50% range, range >= avg, direction)
    rg = h[j] - l[j]
    return rg > 0 and rg >= arng[j - 1] and abs(c[j] - o[j]) >= 0.5 * rg and d * (c[j] - o[j]) > 0

T = {}
def rec(name, i, d, r):
    if r is not None:
        T.setdefault(name, []).append((t[i], d, r))

# ================= R1 ICT 2022: KZ sweep (PDH/PDL/Asia) -> displacement FVG + MSS -> limit at FVG edge
done = set()
for i in range(20, n - 12):
    if not kz(i) or np.isnan(atr[i]):
        continue
    for d in (1, -1):
        key = (dayid[i], m18[i] // 360, d)
        if key in done:
            continue
        lv = [PDL[i], ASL[i]] if d > 0 else [PDH[i], ASH[i]]
        swept = any(not np.isnan(x) and (l[i] < x if d > 0 else h[i] > x) and (c[i] > x if d > 0 else c[i] < x) for x in lv)
        if not swept:
            continue
        ext = l[i] if d > 0 else h[i]
        ref = h[i - 5:i].max() if d > 0 else l[i - 5:i].min()
        for j in range(i + 2, min(i + 9, n)):
            ext = min(ext, l[j]) if d > 0 else max(ext, h[j])
            gap = l[j] > h[j - 2] if d > 0 else h[j] < l[j - 2]
            if gap and disp(j - 1, d) and (c[j] > ref if d > 0 else c[j] < ref):
                entry = l[j] if d > 0 else h[j]          # FVG near edge
                sl = ext - d * 0.05 * atr[j]
                risk = abs(entry - sl)
                if 0.2 * atr[j] <= risk <= 3 * atr[j]:
                    tp = entry + d * 2 * risk
                    r = exit_r(t[j].value + 15 * 60 * 10**9, d, entry, sl, tp, limit=True, expire=t[min(j + 12, n - 1)].value)
                    rec('R1 ICT2022', j, d, r)
                done.add(key); break

# ================= H1 FVG list (for R2 targets / R4 location) and H4 FVG
def fvgs(H, ms):
    ho, hh, hl, hc = H.open.values, H.high.values, H.low.values, H.close.values
    bd = np.abs(hc - ho); sma = pd.Series(bd).rolling(5, min_periods=1).mean().values
    out = []
    for k in range(4, len(H)):
        m = k - 1; b2 = bd[m]
        dsp = b2 > sma[m] and hh[m] - max(ho[m], hc[m]) < 0.36 * b2 and min(ho[m], hc[m]) - hl[m] < 0.36 * b2
        if hl[k] > hh[k - 2] and dsp and hc[m] > ho[m]:
            out.append((H.index[k].value + ms, 1, hl[k], hh[k - 2]))
        if hh[k] < hl[k - 2] and dsp and hc[m] < ho[m]:
            out.append((H.index[k].value + ms, -1, hl[k - 2], hh[k]))
    return out   # (known_ns, dir, top, bot)
F = sorted(fvgs(H1, 3600 * 10**9) + fvgs(H4, 4 * 3600 * 10**9))

# ================= R2 X model: PDH/PDL sweep (00:00-12:00 NY) -> M15 CISD -> market entry · TP = H1 FVG (IRL) or 2R
act = []; fi = 0
runO = np.full(n, np.nan); dnO = np.full(n, np.nan)
for i in range(1, n):
    runO[i] = (runO[i - 1] if c[i - 1] > o[i - 1] and not np.isnan(runO[i - 1]) else o[i]) if c[i] > o[i] else runO[i - 1]
    dnO[i] = (dnO[i - 1] if c[i - 1] < o[i - 1] and not np.isnan(dnO[i - 1]) else o[i]) if c[i] < o[i] else dnO[i - 1]
done = set(); pend = {}
for i in range(20, n):
    tv = t[i].value
    while fi < len(F) and F[fi][0] <= tv:
        act.append(list(F[fi])); fi += 1
    for z in act[:]:   # fill update
        if z[1] > 0:
            if l[i] <= z[3]: act.remove(z)
            elif l[i] < z[2]: z[2] = l[i]
        else:
            if h[i] >= z[2]: act.remove(z)
            elif h[i] > z[3]: z[3] = h[i]
    if not (360 <= m18[i] < 1080) or np.isnan(PDL[i]):
        continue
    for d in (1, -1):
        key = (dayid[i], d)
        if key in done:
            continue
        lv = PDL[i] if d > 0 else PDH[i]
        if (d > 0 and l[i] < lv) or (d < 0 and h[i] > lv):
            pend[key] = min(pend.get(key, 1e9), l[i]) if d > 0 else max(pend.get(key, -1e9), h[i])
        if key in pend:
            ext = pend[key] = min(pend[key], l[i]) if d > 0 else max(pend[key], h[i])
            cis = dnO[i - 1] if d > 0 else runO[i - 1]   # open of the run that delivered the extreme
            if not np.isnan(cis) and (c[i] > cis if d > 0 else c[i] < cis) and d * (c[i] - o[i]) > 0:
                entry = c[i]; sl = ext - d * 0.05 * atr[i]; risk = abs(entry - sl)
                if 0.2 * atr[i] <= risk <= 3 * atr[i]:
                    tg = [z[3] for z in act if z[1] < 0 and z[3] > entry] if d > 0 else [z[2] for z in act if z[1] > 0 and z[2] < entry]
                    if tg:
                        tp = min(tg) if d > 0 else max(tg)
                        if abs(tp - entry) >= risk:
                            rec('R2 X model (TP=IRL)', i, d, exit_r(t[i].value + 15 * 60 * 10**9, d, entry, sl, tp))
                    rec('R2 X model (TP=2R)', i, d, exit_r(t[i].value + 15 * 60 * 10**9, d, entry, sl, entry + d * 2 * risk))
                done.add(key)

# ================= R3 Quarterly Theory: Q2 (00:00-06:00) sweeps Q1 + SSMT (silver holds) -> PSP M15 + confirm · buy below TDO / sell above
def psp(i, d):   # bar i is PSP candidate
    if np.isnan(so[i]) or np.isnan(sc[i]):
        return False
    lw = l[i - 10:i].min(); hi = h[i - 10:i].max(); rg = h[i] - l[i]
    dv = (c[i] > o[i] and sc[i] < so[i]) or (c[i] < o[i] and sc[i] > so[i])
    if d > 0:
        return dv and l[i] < lw and rg > 0 and min(o[i], c[i]) - l[i] >= 0.4 * rg
    return dv and h[i] > hi and rg > 0 and h[i] - max(o[i], c[i]) >= 0.4 * rg
done = set()
for i in range(20, n - 1):
    if not (360 <= m18[i] < 900) or np.isnan(Q1L[i]):   # Q2 + first half of Q3
        continue
    for d in (1, -1):
        key = (dayid[i], d)
        if key in done or not psp(i, d):
            continue
        st = np.where(dayid[:i + 1] == dayid[i])[0]; st = st[(m18[st] >= 360)]
        gl = l[st].min() if d > 0 else h[st].max(); slv = np.nanmin(sl_[st]) if d > 0 else np.nanmax(sh[st])
        ssmt = (gl < Q1L[i] and slv > SQ1L[i]) if d > 0 else (gl > Q1H[i] and slv < SQ1H[i])
        if not ssmt:
            continue
        j = i + 1
        if (d > 0 and l[j] < l[i]) or (d < 0 and h[j] > h[i]):
            continue   # confirm: next bar no new extreme
        entry = c[j]
        if np.isnan(TDO[j]) or not (entry < TDO[j] if d > 0 else entry > TDO[j]):
            done.add(key); continue
        sl = (l[i] if d > 0 else h[i]) - d * 0.05 * atr[j]; risk = abs(entry - sl)
        if 0.2 * atr[j] <= risk <= 3 * atr[j]:
            rec('R3 QT (Q2 SSMT+PSP+TDO)', j, d, exit_r(t[j].value + 15 * 60 * 10**9, d, entry, sl, entry + d * 2 * risk))
        done.add(key)

# ================= R4 A+ 4 dims (and 3-of-4 ablations)
# ② real sweep (e7): wick beyond >= 0.1 ATR + wick >= 35% bar + 3 closes back inside before 2 closes outside
lvls = {}   # per day: list of [price, side(+1 upper/-1 lower), state, ex, wk, ni, no]
lastS = {}  # day -> (side, level ref)
A = {k: np.zeros(n, bool) for k in ('a1', 'a2', 'a3', 'a4')}
DIR = {}
# H4 pivots for dealing range (3/3)
h4h, h4l, h4t = H4.high.values, H4.low.values, H4.index.asi8
piv = []
for k in range(3, len(H4) - 3):
    if h4h[k] == h4h[k - 3:k + 4].max(): piv.append((h4t[k + 3] + 4 * 3600 * 10**9, 1, h4h[k]))
    if h4l[k] == h4l[k - 3:k + 4].min(): piv.append((h4t[k + 3] + 4 * 3600 * 10**9, -1, h4l[k]))
piv.sort(); pi = 0
drH = drL = np.nan
# M15 OB (indicator rules) + H1/H4 FVG active list
obs = []; act = []; fi = 0
for d in (1, -1):
    for k in ('a1', 'a2', 'a4'):
        DIR[(k, d)] = np.zeros(n, bool)
cur_day = -1
tgU = np.full(n, np.nan); tgD = np.full(n, np.nan)
for i in range(10, n):
    tv = t[i].value
    if dayid[i] != cur_day:
        cur_day = dayid[i]; L = []
        for p, s in ((PDH[i], 1), (PDL[i], -1)):
            if not np.isnan(p): L.append([p, s, 0, 0.0, False, 0, 0])
        lvls[cur_day] = L; asia_added = False; last = None
        obs = [z for z in obs if not z[4]]
    if not asia_added and m18[i] >= 360 and not np.isnan(ASH[i]):
        lvls[cur_day] += [[ASH[i], 1, 0, 0.0, False, 0, 0], [ASL[i], -1, 0, 0.0, False, 0, 0]]; asia_added = True
    # dealing range (H4 pivots + extension)
    while pi < len(piv) and piv[pi][0] <= tv:
        if piv[pi][1] > 0: drH = piv[pi][2]
        else: drL = piv[pi][2]
        pi += 1
    if not np.isnan(drH) and not np.isnan(drL):
        drH = max(drH, h[i]); drL = min(drL, l[i])
    eq = (drH + drL) / 2 if not (np.isnan(drH) or np.isnan(drL)) else TDO[i]
    # FVG H1/H4 active
    while fi < len(F) and F[fi][0] <= tv:
        act.append(list(F[fi])); fi += 1
    for z in act[:]:
        if z[1] > 0:
            if l[i] <= z[3]: act.remove(z)
            elif l[i] < z[2]: z[2] = l[i]
        else:
            if h[i] >= z[2]: act.remove(z)
            elif h[i] > z[3]: z[3] = h[i]
    # M15 OB (bar i-2 = OB, i-1 displacement, i confirms gap)
    a_ = atr[i]
    if not np.isnan(a_) and i >= 8:
        h2, l2 = h[i - 2], l[i - 2]
        if c[i - 1] < o[i - 1] and h[i] < l2 and c[i - 1] < l2 and h2 > h[i - 7:i - 2].max() and l2 - h[i] >= 0.1 * a_ and h2 - l2 <= 3 * a_:
            obs.append([h2, l2, -1, i, False])
        if c[i - 1] > o[i - 1] and l[i] > h2 and c[i - 1] > h2 and l2 < l[i - 7:i - 2].min() and l[i] - h2 >= 0.1 * a_ and h2 - l2 <= 3 * a_:
            obs.append([h2, l2, 1, i, False])
    for z in obs[:]:
        if i > z[3]:
            if (z[2] < 0 and c[i] > z[0]) or (z[2] > 0 and c[i] < z[1]): obs.remove(z)
            elif (z[2] < 0 and h[i] >= z[1]) or (z[2] > 0 and l[i] <= z[0]): z[4] = True
    obs = obs[-40:]
    # e7 sweep states
    for L_ in lvls[cur_day]:
        p, s, stt = L_[0], L_[1], L_[2]
        if stt == 3 or stt == 2 or stt == 4:
            continue
        hh = h[i] if s > 0 else -l[i]; lvS = s * p; rg = h[i] - l[i]
        wb = rg > 0 and (h[i] - max(o[i], c[i]) if s > 0 else min(o[i], c[i]) - l[i]) >= 0.35 * rg
        if hh > lvS and (stt == 0 or hh - lvS > L_[3]):
            L_[3] = hh - lvS; L_[4] = wb
            if stt == 0:
                L_[2] = 1; L_[5] = 0; L_[6] = 0; last = L_
        if L_[2] == 1:
            if s * c[i] > lvS: L_[6] += 1; L_[5] = 0
            else: L_[5] += 1; L_[6] = 0
            if L_[6] >= 2: L_[2] = 3
            elif L_[5] >= 3: L_[2] = 2 if (L_[3] >= 0.1 * a_ and L_[4]) else 4
    up_ = [z[3] for z in act if z[1] < 0 and z[3] > c[i]]; dn_ = [z[2] for z in act if z[1] > 0 and z[2] < c[i]]
    tgU[i] = min(up_) if up_ else np.nan; tgD[i] = max(dn_) if dn_ else np.nan
    tl = 0.3 * a_ if not np.isnan(a_) else 0
    sm = np.where(dayid[max(0, i - 70):i + 1] == dayid[i])[0] + max(0, i - 70)
    for d in (1, -1):
        # ① location
        inz = any(z[1] == d and l[i] <= z[2] + tl and h[i] >= z[3] - tl for z in act) or \
              any(z[2] == d and l[i] <= z[0] + tl and h[i] >= z[1] - tl for z in obs)
        DIR[('a1', d)][i] = inz and not np.isnan(eq) and d * c[i] < d * eq
        # ② last swept ERL today is opposite side and real
        DIR[('a2', d)][i] = last is not None and last[1] == -d and last[2] == 2
        # ④ PSP (prev bar, confirmed) / displacement FVG last 4 bars / SSMT vs Q1 within Q2-Q3
        p4 = any(psp(k - 1, d) and ((d > 0 and l[k] >= l[k - 1]) or (d < 0 and h[k] <= h[k - 1])) for k in range(max(12, i - 3), i + 1))
        f4 = any(((l[k] > h[k - 2]) if d > 0 else (h[k] < l[k - 2])) and disp(k - 1, d) for k in range(max(3, i - 3), i + 1))
        s4 = False
        if m18[i] >= 360 and not np.isnan(Q1L[i]):
            st = sm[m18[sm] >= 360]
            if len(st):
                s4 = (l[st].min() < Q1L[i] and np.nanmin(sl_[st]) > SQ1L[i]) if d > 0 else (h[st].max() > Q1H[i] and np.nanmax(sh[st]) < SQ1H[i])
        DIR[('a4', d)][i] = p4 or f4 or s4
    A['a3'][i] = kz(i)

def run4(name, need, irl=False):
    done = set()
    for i in range(20, n):
        for d in (1, -1):
            key = (dayid[i], d)
            if key in done:
                continue
            fl = {'a1': DIR[('a1', d)][i], 'a2': DIR[('a2', d)][i], 'a3': A['a3'][i], 'a4': DIR[('a4', d)][i]}
            if all(fl[k] for k in need):
                entry = c[i]
                ext = l[max(0, i - 8):i + 1].min() if d > 0 else h[max(0, i - 8):i + 1].max()
                sl = ext - d * 0.05 * atr[i]; risk = abs(entry - sl)
                if 0.2 * atr[i] <= risk <= 3 * atr[i]:
                    tp = entry + d * 2 * risk
                    if irl:
                        tp = tgU[i] if d > 0 else tgD[i]
                        if np.isnan(tp) or abs(tp - entry) < risk:
                            continue
                    rec(name, i, d, exit_r(t[i].value + 15 * 60 * 10**9, d, entry, sl, tp))
                    done.add(key)
run4('R4 A+ ①②③④', ['a1', 'a2', 'a3', 'a4'])
run4('R4 A+ (TP=IRL)', ['a1', 'a2', 'a3', 'a4'], True)
run4('R4 ①②③ (TP=IRL)', ['a1', 'a2', 'a3'], True)
run4('R4 ②③ (TP=IRL)', ['a2', 'a3'], True)
run4('R4 ไม่มี① ตำแหน่ง', ['a2', 'a3', 'a4'])
run4('R4 ไม่มี② สภาพคล่อง', ['a1', 'a3', 'a4'])
run4('R4 ไม่มี③ เวลา', ['a1', 'a2', 'a4'])
run4('R4 ไม่มี④ ยืนยัน', ['a1', 'a2', 'a3'])
# baseline: any killzone bar, random direction, same SL/TP construction
rng = np.random.default_rng(7); done = set()
for i in range(20, n):
    if A['a3'][i] and dayid[i] not in done and rng.random() < 0.05:
        d = 1 if rng.random() < 0.5 else -1
        ext = l[max(0, i - 8):i + 1].min() if d > 0 else h[max(0, i - 8):i + 1].max()
        entry = c[i]; sl = ext - d * 0.05 * atr[i]; risk = abs(entry - sl)
        if 0.2 * atr[i] <= risk <= 3 * atr[i]:
            rec('ฐานสุ่ม (killzone ทิศสุ่ม)', i, d, exit_r(t[i].value + 15 * 60 * 10**9, d, entry, sl, entry + d * 2 * risk))
            done.add(dayid[i])

rows = []
for k, v in T.items():
    df = pd.DataFrame(v, columns=['t', 'd', 'r'])
    per = df.t.dt.tz_localize(None).dt.to_period('Q').astype(str) if False else None
    p1 = df[df.t < pd.Timestamp('2017-07-01', tz='America/New_York')]
    p2 = df[(df.t >= pd.Timestamp('2017-07-01', tz='America/New_York')) & (df.t < pd.Timestamp('2018-01-01', tz='America/New_York'))]
    p3 = df[df.t >= pd.Timestamp('2018-01-01', tz='America/New_York')]
    f = lambda x: f"{len(x)}/{(x.r > 0).mean() * 100:.0f}%/{x.r.mean():+.2f}" if len(x) else '-'
    rows.append([k, len(df), f"{(df.r > 0).mean() * 100:.1f}", f"{df.r.mean():+.3f}", f"{df.r.sum():+.1f}", f(p1), f(p2), f(p3)])
out = pd.DataFrame(rows, columns=['สูตร', 'n', 'ชนะ%', 'R เฉลี่ย', 'R รวม', '17H1 n/ชนะ/R', '17H2', '18H1'])
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 20)
print(out.to_string(index=False))
