import sys, json
import pandas as pd
from qtcore_bt import load_histdata, run, stats
m1, p1 = load_histdata(sys.argv[1]), load_histdata(sys.argv[2]); sp=float(sys.argv[3])
for name, c in json.loads(sys.argv[4]).items():
    tr, _ = run(m1, p1, c, sp)
    t = pd.to_datetime(tr.t); h1 = tr[t.dt.month <= 6]; h2 = tr[t.dt.month > 6]
    a, b = stats(tr,'r'), stats(tr,'r_sp')
    print(f"{name:<28} n{a['n']:>4} PF {a['pf']} R {a['totR']} | sp PF {b['pf']} R {b['totR']} DD {b['maxDD']} | H1 sp {stats(h1,'r_sp')['totR']} H2 sp {stats(h2,'r_sp')['totR']}", flush=True)
