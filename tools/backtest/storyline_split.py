import sys, numpy as np, pandas as pd
sys.path.insert(0, "/home/claude/mubdee/trading-view-indy-/tools/backtest")
sys.argv = [sys.argv[0]]
import poi_bounce as pb
from qtcore_bt import load_histdata, resample
for path in ["/tmp/hd24/DAT_ASCII_XAUUSD_M1_2024.csv", "/tmp/hd.X2TY/DAT_ASCII_XAUUSD_M1_2025.csv"]:
    E, _ = pb.run(path)
    m1 = load_histdata(path); c = m1.c.to_numpy(); pc = np.r_[c[0], c[:-1]]
    d1 = resample(m1, "1440min", origin=pd.Timestamp("2000-01-01 17:00", tz=m1.index.tz))
    e = d1.c.ewm(span=20, adjust=False).mean()
    tr = np.where((d1.c > e) & (e > e.shift(3)), 1, np.where((d1.c < e) & (e < e.shift(3)), -1, 0))
    tr = pd.Series(tr, index=d1.index + pd.Timedelta(days=1)).reindex(m1.index, method="ffill").fillna(0).to_numpy()  # closed day only
    E["side"] = np.where(pc[E.i] > E.P, 1, -1)
    E["al"] = np.where(tr[E.i] == 0, "flat", np.where(tr[E.i] == E.side, "with", "against"))
    E = E[~E.t.str.startswith("สุ่ม")]
    E["fam"] = E.t.str.split().str[0]
    g = E.groupby(["fam", "al"]).b1.agg(["size", "mean"]); g["mean"] = (g["mean"] * 100).round(1)
    print(path[-8:-4]); print(g.unstack().to_string())
