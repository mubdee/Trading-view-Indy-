import pandas as pd, numpy as np
d = pd.concat([pd.read_csv('/tmp/p25.csv'), pd.read_csv('/tmp/p24.csv')])
d['tf'] = d.tf.astype(str)
def agg(g):
    out = {}
    for y in (2025, 2024):
        x = g[g.year == y]
        out[f'n{str(y)[2:]}'] = len(x)
        if len(x) == 0: continue
        out[f'hit1_{str(y)[2:]}'] = round((x.r1 > 0).mean() * 100, 1)
        for rr in ('r1', 'r2', 'r3'):
            out[f'{rr}sp{str(y)[2:]}'] = round(((x[rr] - x.sp).mean()), 3)
        out[f'r2raw{str(y)[2:]}'] = round(x.r2.mean(), 3)
        out[f'mfe{str(y)[2:]}'] = round(x.mfe.clip(upper=10).median(), 2)
    return pd.Series(out)
base = d.groupby(['part', 'tf']).apply(agg)
pd.set_option('display.width', 250)
print("== avg R per trade after spread (r1/r2/r3) and raw r2, by part×TF ==")
print(base.to_string())
print("\n== filters: KZ only / TDO-favourable / both, avg r2 after spread ==")
rows = []
for (p, tf), g in d.groupby(['part', 'tf']):
    r = {'part': p, 'tf': tf}
    for nm, f in (('all', g.kz | ~g.kz), ('kz', g.kz), ('tdo+', g.tdo > 0), ('kz+tdo', g.kz & (g.tdo > 0))):
        for y in (2025, 2024):
            x = g[f & (g.year == y)]
            r[f'{nm}{str(y)[2:]}'] = round((x.r2 - x.sp).mean(), 3) if len(x) > 20 else np.nan
            r[f'n_{nm}{str(y)[2:]}'] = len(x)
    rows.append(r)
F = pd.DataFrame(rows)
print(F[['part','tf','all25','all24','kz25','kz24','tdo+25','tdo+24','kz+tdo25','kz+tdo24','n_kz+tdo25','n_kz+tdo24']].to_string())
F.to_csv('/tmp/filters.csv', index=False); base.to_csv('/tmp/base.csv')
