"""Aggregate Dukascopy hourly tick CSVs (bid,ask) into M5 bars (UTC, mid price x100).
usage: python3 -I agg.py <root_dir> <out_csv>"""
import sys, os, glob
import numpy as np, pandas as pd
from multiprocessing import Pool

def one(f):
    try:
        d = pd.read_csv(f, header=None, usecols=[0, 1, 2], names=['t', 'b', 'a'], dtype={'t': str})
    except Exception:
        return None
    if d.empty:
        return None
    t = pd.to_datetime(d['t'], format='%Y.%m.%d %H:%M:%S.%f')
    p = (d['b'].values + d['a'].values) * 50.0  # mid x100
    s = pd.Series(p, index=t)
    o = s.resample('5min').ohlc().dropna()
    return o

if __name__ == '__main__':
    root, out = sys.argv[1], sys.argv[2]
    files = sorted(glob.glob(os.path.join(root, '**', '*_ticks.csv'), recursive=True))
    with Pool(2) as pl:
        parts = [x for x in pl.map(one, files, chunksize=50) if x is not None]
    df = pd.concat(parts).sort_index()
    df = df[~df.index.duplicated()]
    df.to_csv(out)
    print(out, len(df), df.index[0], df.index[-1])
