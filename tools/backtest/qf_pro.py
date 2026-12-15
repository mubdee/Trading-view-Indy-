import sys
exec(open("qf_erl.py").read().split("BASES = {")[0])
from qtcore_bt import NY
nyH = idx.tz_convert(NY).hour.to_numpy()
kz = lambda i: nyH[i] in (2, 3, 4, 8, 9, 10)          # London 02-05, NY 08-11
TR = {}
def trend_ok(i, d):
    return True
V = {
 "TO side + trend": (dict(seq=False, ssReq=False, trX=True), None, None),
 "TO side + KZ": (dict(seq=False, ssReq=False), None, kz),
 "ICT list: trend+swept+seq+disc+ERL TP": (dict(ssReq=False, trX=True, wX=False, d6X=False, qX=False, adX=False), "erl", lambda i, d: erl_swept(i, d) and discount(i, d)),
 "ICT list + KZ": (dict(ssReq=False, trX=True, wX=False, d6X=False, qX=False, adX=False), "erl", lambda i, d: erl_swept(i, d) and discount(i, d) and kz(i)),
 "QT list: TO side+swept+trend+ERL TP": (dict(seq=False, ssReq=False, trX=True), "erl", erl_swept),
}
for k, (bc, tpm, ex) in V.items():
    c = dict(DEF); c.update(bc)
    if tpm: c.update(tpMode="erl", tpFn=tp_erl(1.5))
    if ex: c["extra"] = (lambda e: (lambda i, d: e(i) if e.__code__.co_argcount == 1 else e(i, d)))(ex)
    T, _ = run(m5, p5, h1, D, c); s = st(T, 0.30)
    print(yr, f"{k:40s}", s["n"], s["R"], s["Rsp"], s["win"], s["pf"], s["dd"], flush=True)
