import sys, json, itertools
from multiprocessing import Pool
import pandas as pd
from qtcore_bt import load_histdata, run, stats
FILES = {"2025": ("/tmp/hd.X2TY/DAT_ASCII_XAUUSD_M1_2025.csv", "/tmp/hd.X2TY/DAT_ASCII_XAGUSD_M1_2025.csv"),
         "2024": ("/tmp/hd24.2UfB/DAT_ASCII_XAUUSD_M1_2024.csv", "/tmp/hd24.2UfB/DAT_ASCII_XAGUSD_M1_2024.csv")}
BEST = {"toReq": False, "trgP": False, "trgLy": "WD6"}
V = {"default": {}, "BEST": BEST, "chReq off": {"chReq": False}, "toReq off": {"toReq": False}, "req2": {"req2": True},
     "dfrReq": {"dfrReq": True}, "obReq": {"obReq": True}, "msReq": {"msReq": True}, "msTp": {"msTp": True},
     "trg WD6": {"trgLy": "WD6"}, "trg 69": {"trgLy": "69"}, "tCISD only": {"trgP": False}, "PSP only": {"trgC": False},
     "hidden off": {"hidOn": False}, "minRR 2": {"minRR": 2.0}, "toMin 1": {"toMin": 1}, "chain 4": {"chainMin": 4},
     "BEST+hidden off": dict(BEST, hidOn=False), "BEST+req2": dict(BEST, req2=True), "BEST+obReq": dict(BEST, obReq=True),
     "BEST+msTp": dict(BEST, msTp=True), "BEST+minRR2": dict(BEST, minRR=2.0)}
_D = {}
def job(a):
    yr, tf, name = a
    if yr not in _D: _D[yr] = tuple(load_histdata(f) for f in FILES[yr])
    m1, p1 = _D[yr]
    tr, jt = run(m1, p1, dict(V[name], tf=tf), 0.3)
    out = []
    for lab, df in (("main", tr), ("judas", jt)):
        a0, b0 = stats(df, "r"), stats(df, "r_sp")
        out.append(dict(year=yr, tf=tf, variant=name, set=lab, n=a0.get("n", 0), win=a0.get("win"), pf=a0.get("pf"), R=a0.get("totR"),
                        pf_sp=b0.get("pf"), R_sp=b0.get("totR"), dd_sp=b0.get("maxDD")))
    if name == "default":
        for li, g in tr.groupby(tr.tag.str.extract(r"(L\d)")[0]):
            b0 = stats(g, "r_sp"); out.append(dict(year=yr, tf=tf, variant="default layer " + li, set="main", n=b0["n"], R_sp=b0["totR"], pf_sp=b0["pf"]))
        for t in ["tCISD", "PSP", "OB", "MSNR", "2S", "DFR", "HID"]:
            g = tr[tr.tag.str.contains(t)]; b0 = stats(g, "r_sp")
            out.append(dict(year=yr, tf=tf, variant="default tag " + t, set="main", n=b0.get("n", 0), R_sp=b0.get("totR"), pf_sp=b0.get("pf")))
        for t, g in jt.groupby("tag"):
            b0 = stats(g, "r_sp"); out.append(dict(year=yr, tf=tf, variant="judas " + t, set="judas", n=b0["n"], R_sp=b0["totR"], pf_sp=b0["pf"]))
    print(yr, tf, name, out[0]["R_sp"], flush=True)
    return out
if __name__ == "__main__":
    tfs = sys.argv[1].split(",")
    jobs = [(y, tf, v) for y in FILES for tf in tfs for v in V]
    jobs.sort(key=lambda j: (j[0], j[1]))
    with Pool(int(sys.argv[2])) as p:
        rows = [r for o in p.map(job, jobs, chunksize=1) for r in o]
    pd.DataFrame(rows).to_csv(sys.argv[3], index=False)
