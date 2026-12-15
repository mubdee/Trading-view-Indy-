import sys, pandas as pd
d=pd.concat([pd.read_csv(f) for f in sys.argv[1:]])
d['tf']=d.tf.str.replace('min','')
d['k']='M'+d.tf+'_'+d.year.astype(str).str[2:]
m=d[(d.set=='main')&~d.variant.str.startswith(('default ','judas'))]
p=m.pivot_table(index='variant',columns='k',values='R_sp',aggfunc='first')
n=m.pivot_table(index='variant',columns='k',values='n',aggfunc='first').add_prefix('n')
print(pd.concat([p,n],axis=1).round(1).to_string())
x=d[d.variant.str.startswith(('default ','judas '))]
print(x.pivot_table(index='variant',columns='k',values='R_sp',aggfunc='first').round(1).to_string())
print(d[(d.set=='judas')&(d.variant=='default')].pivot_table(index='variant',columns='k',values='R_sp').round(1).to_string())
