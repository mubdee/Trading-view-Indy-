import sys, time, pickle
import pandas as pd
from qf_full import build, run, DEF, st
yr = sys.argv[1]
base = {"2025": "/tmp/hd.X2TY/DAT_ASCII_%s_M1_2025.csv", "2024": "/tmp/hd24.2UfB/DAT_ASCII_%s_M1_2024.csv"}[yr]
t0 = time.time()
m1, m5, p5, h1, D = build(base % "XAUUSD", base % "XAGUSD")
T, stat = run(m5, p5, h1, D, dict(DEF))
print("time", round(time.time() - t0))
for k, v in stat.items(): print("stat", k, st(v, 0.30))
print("plan", st(T, 0.30))
pickle.dump((m1, m5, p5, h1, D), open(f"/tmp/qfdata{yr}.pkl", "wb"))
T.to_csv(f"/tmp/qfplan{yr}.csv")
for k, v in stat.items(): v.to_csv(f"/tmp/qfstat_{k}_{yr}.csv")
