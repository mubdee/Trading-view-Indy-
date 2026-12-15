import pandas as pd, numpy as np
d = pd.concat([pd.read_csv('/tmp/p25.csv'), pd.read_csv('/tmp/p24.csv')]); d['tf']=d.tf.astype(str)
H = d.tf.isin(['60','240'])
print("== bias rule effect: avg r2 (after spread) on H1/H4 parts, with(+1) vs against(-1) ==")
for b in ['tdo','wto','pdir','pmid']:
    s=f"{b:<5}"
    for y in (2025,2024):
        x=d[H&(d.year==y)]; r=x.r2-x.sp
        s+=f" | {y} with {r[x[b]>0].mean():+.3f} (n{(x[b]>0).sum()}) against {r[x[b]<0].mean():+.3f}"
    print(s)
print("\n== TP method on candidate sets (sum R after spread; liq = PDH/PDL if RR>=1.5) ==")
sets={"FVGd H1 TDO":(d.part=='FVG disp')&(d.tf=='60')&(d.tdo>0),
      "FVG H1 TDO":(d.part=='FVG')&(d.tf=='60')&(d.tdo>0),
      "FVGd H1 TDO+pmid":(d.part=='FVG disp')&(d.tf=='60')&(d.tdo>0)&(d.pmid>0),
      "FVG H1 TDO+pmid":(d.part=='FVG')&(d.tf=='60')&(d.tdo>0)&(d.pmid>0),
      "OB H1 TDO+pmid":(d.part=='OB')&(d.tf=='60')&(d.tdo>0)&(d.pmid>0),
      "HTF zones TDO+pmid":(((d.part=='FVG disp')&(d.tf=='60'))|((d.part=='FVG')&(d.tf=='240'))|((d.part=='OB')&(d.tf=='60')))&(d.tdo>0)&(d.pmid>0),
      "HTF zones TDO+pdir":(((d.part=='FVG disp')&(d.tf=='60'))|((d.part=='FVG')&(d.tf=='240'))|((d.part=='OB')&(d.tf=='60')))&(d.tdo>0)&(d.pdir>0),
      "CRT H4 TDO+pmid":(d.part=='CRT')&(d.tf=='240')&(d.tdo>0)&(d.pmid>0),
      "PDHL Sweep KZ":(d.part=='PDHL Sweep')&d.kz,
      "all M5 parts":(d.tf=='5')}
for k,f in sets.items():
    s=f"{k:<22}"
    for y in (2025,2024):
        x=d[f&(d.year==y)]
        def S(col):
            v=x[col]; m=v.notna(); return (v[m]-x.sp[m]).sum(), m.sum()
        r1,_=S('r1'); r2,_=S('r2'); r3,_=S('r3'); rp,_=S('rpart'); rl,nl=S('rliq')
        s+=f" | {y} n{len(x):>4} 1R {r1:6.1f} 2R {r2:6.1f} 3R {r3:6.1f} half1R+3R {rp:6.1f} liq {rl:6.1f}(n{nl})"
    print(s)
