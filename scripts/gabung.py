#!/usr/bin/env python3
"""Gabungkan data otomatis (data/sinta.json) dengan hibah internal (data/internal.json)
dan koreksi judul (data/koreksi.json) menjadi data/data.json yang dibaca website."""
import json, os, re, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, 'data', *a)
d = json.load(open(P('sinta.json')))
inter = json.load(open(P('internal.json')))
kor = json.load(open(P('koreksi.json'))).get('judul', {})
yrs = set(d['tahun'])
norm = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())[:70]
for sec in ('penelitian', 'pkm'):
    for x in d[sec]:
        x.setdefault('sumber', 'SINTA (hibah eksternal)')
    have = {norm(x['judul']) for x in d[sec]}
    for x in inter.get(sec, []):
        if x['tahun'] in yrs and norm(x['judul']) not in have:
            y = dict(x); y['sumber'] = x.get('sumber', 'Hibah internal'); d[sec].append(y)
    d[sec].sort(key=lambda x: (-x['tahun'], 1 if 'internal' in x.get('sumber', '').lower() else 0, -x.get('dana', 0)))
fld = json.load(open(P('koreksi.json'))).get('field', {})
for sec in ('publikasi', 'penelitian', 'pkm', 'hki'):
    for x in d[sec]:
        t = x['judul'].strip()
        key50 = re.sub(r'[^a-z0-9]', '', t.lower())[:50]
        for fk, vals in fld.items():
            if key50.startswith(fk[:50]):
                x.update(vals)
        if t in kor: x['judul'] = kor[t]
# sitasi Google Scholar langsung (lebih baru dari salinan SINTA)
k70 = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())[:70]
try:
    sc = json.load(open(P('sitasi_scholar.json')))
    nz = sc.get('lebih_dari_nol', {})
    tamb = {k70(x['judul']) for x in json.load(open(P('scholar_tambahan.json'))).get('publikasi', [])}
    for p in d['publikasi']:
        key = k70(p['judul'])
        if key in nz or key in tamb:
            v = nz.get(key, 0)
            p['sitasi_gs'] = max(v, p.get('sitasi_gs') or 0)
except FileNotFoundError:
    pass
json.dump(d, open(P('data.json'), 'w'), ensure_ascii=False, indent=1)
print('data.json:', {k: len(d[k]) for k in ('publikasi', 'penelitian', 'pkm', 'hki')})
