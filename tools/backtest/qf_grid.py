import sys, pickle
import pandas as pd
from qf_full import run, DEF, st
yr = sys.argv[1]
m1, m5, p5, h1, D = pickle.load(open(f"/tmp/qfdata{yr}.pkl", "rb"))
V = {
 "default ●": {},
 "no SSMT": dict(ssReq=False),
 "no seq (TO side only)": dict(seq=False, ssReq=False),
 "no ⚠ filters": dict(wX=False, d6X=False, qX=False, adX=False),
 "no seq+no ⚠": dict(seq=False, ssReq=False, wX=False, d6X=False, qX=False, adX=False),
 "rr0": dict(rrMin=0),
 "+trend": dict(trX=True),
 "seq no SSMT, no ⚠": dict(ssReq=False, wX=False, d6X=False, qX=False, adX=False),
 "D only no SSMT": dict(use6=False, ssReq=False),
 "6h only no SSMT": dict(useD=False, ssReq=False),
 "no ctx/phase, no SSMT": dict(ssReq=False, ctx=False, phase=False),
 "plan SL (not seq SL), no SSMT": dict(ssReq=False, seqSL=False),
}
for k in (sys.argv[2:] or V):
    c = dict(DEF); c.update(V[k])
    T, _ = run(m5, p5, h1, D, c)
    s = st(T, 0.30)
    print(yr, f"{k:32s}", s["n"], s["R"], s["Rsp"], s["win"], s["pf"], s["dd"], flush=True)
