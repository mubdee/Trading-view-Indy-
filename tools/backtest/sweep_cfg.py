import sys, json
import pandas as pd
from qtcore_bt import load_histdata, run, stats
mp, pp, sp = sys.argv[1], sys.argv[2], float(sys.argv[3])
m1, p1 = load_histdata(mp), load_histdata(pp)
V = {"default": {}, "chReq off": {"chReq": False}, "toReq off": {"toReq": False}, "req2 (SSMT 2 ขั้น)": {"req2": True},
     "dfrReq": {"dfrReq": True}, "obReq": {"obReq": True}, "msReq": {"msReq": True}, "msTp": {"msTp": True},
     "trg WD6": {"trgLy": "WD6"}, "trg 69": {"trgLy": "69"}, "tCISD only": {"trgP": False}, "PSP only": {"trgC": False},
     "hidden off": {"hidOn": False}, "minRR 2": {"minRR": 2.0}}
def s(df, col):
    x = stats(df, col); return f"{x.get('n',0):>4} {x.get('win',0):>5} {x.get('pf') or 0:>5} {x.get('totR',0):>7} {x.get('maxDD',0):>6}"
print(f"{'variant':<20}{'n':>4} {'win%':>5} {'PF':>5} {'R':>7} {'DD':>6} | spread: {'n':>4} {'win%':>5} {'PF':>5} {'R':>7} {'DD':>6}")
base = None
for k, c in V.items():
    tr, jt = run(m1, p1, c, sp)
    print(f"{k:<20}{s(tr,'r')} | {s(tr,'r_sp')}", flush=True)
    if k == "default": base = (tr, jt)
tr, jt = base
print("\n-- default by tag (r / r_sp) --")
for t in ["tCISD", "PSP", "OB", "MSNR", "2S", "DFR", "HID"]:
    g = tr[tr.tag.str.contains(t)]
    print(f"{t:<8}{s(g,'r')} | {s(g,'r_sp')}")
for li in ["L0","L1","L2","L3"]:
    g = tr[tr.tag.str.contains(li)]
    if len(g): print(f"{li:<8}{s(g,'r')} | {s(g,'r_sp')}")
tr["mon"] = pd.to_datetime(tr.t).dt.strftime("%m") if "t" in tr else ""
print("\n-- default by month R / R_sp --")
print(tr.groupby("mon")[["r","r_sp"]].sum().round(1).T.to_string())
print("\n-- Judas by session --")
for t, g in jt.groupby("tag"):
    print(f"{t:<8}{s(g,'r')} | {s(g,'r_sp')}")
print(f"{'Judas all':<8}{s(jt,'r')} | {s(jt,'r_sp')}")
