import sys, pickle
import numpy as np, pandas as pd
from qf_full import run, DEF, st
yr = sys.argv[1]
m1, m5, p5, h1, D = pickle.load(open(f"/tmp/qfdata{yr}.pkl", "rb"))
c = dict(DEF); c.update(seq=False, ssReq=False)
T, stat = run(m5, p5, h1, D, c)
T["rs"] = T.r - 0.30 / T.risk
print(yr, "plan by dir", T.groupby("d").rs.agg(["count", "sum"]).round(1).to_dict("index"))
print(yr, "plan by layer", T.groupby("lay").rs.agg(["count", "sum"]).round(1).to_dict("index"))
print(yr, "plan by exit", T.groupby("how").rs.agg(["count", "sum"]).round(1).to_dict("index"))
for k in ("D", "6h"):
    S = stat[k]; S["rs"] = S.r - 0.30 / S.risk
    print(yr, "stat", k, "dir", S.groupby("d").rs.agg(["count", "sum"]).round(1).to_dict("index"),
          "flag0", round(S[S.fl == 0].rs.sum(), 1), len(S[S.fl == 0]), "flagged", round(S[S.fl > 0].rs.sum(), 1), len(S[S.fl > 0]))
