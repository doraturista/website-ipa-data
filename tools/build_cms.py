#!/usr/bin/env python3
"""Susun isi halaman CMS (Publikasi, Penelitian, PkM, HKI) untuk mucm.unmul.ac.id.

Hasil: cadangan-website/data2026/bundle-halaman-v2.json berisi kunci pub_ID, pub_EN, pen_ID, ...
plus G3 (kode seragam terbaru). Bundle ini dimuat ke localStorage tab CMS lalu ditempel
ke editor tiap halaman. Isi tiap halaman = CSS + <div id="ipa-auto"> (tabel cadangan statis)
+ render.js (mengambil data/data.json dari GitHub Pages) + kode seragam G.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
KUR = os.path.dirname(REPO)  # folder Kurikulum
OLD = os.path.join(KUR, 'cadangan-website', 'data2026', 'bundle-halaman-2026.json')
OUT = os.path.join(KUR, 'cadangan-website', 'data2026', 'bundle-halaman-v2.json')
KODE = os.path.join(KUR, 'kode-seragam-website-ipa.html')

old = json.load(open(OLD))
g = open(KODE).read()
G3 = g[g.index('<link id="ipa-global-css"'):].strip()

R = open(os.path.join(REPO, 'render.js')).read()
R = re.sub(r'^/\*.*?\*/\s*', '', R, flags=re.S)
bad = [c for c in R if ord(c) > 127]
assert not bad, 'render.js memuat karakter non-ASCII: %r' % bad[:5]

EXTRA = (
    '<style id="ipa-data26b">'
    '.d26 .kb{display:inline-block;border-radius:6px;padding:2px 9px;font-size:12px;font-weight:700;margin:0 4px 4px 0;letter-spacing:.2px}'
    '.d26 .k-scopus{background:#f2b705;color:#3d2e00}.d26 .k-sinta{background:#2f7a3a;color:#fff}'
    '.d26 .k-intl{background:#1f5e2a;color:#fff}.d26 .k-pros,.d26 .k-nas{background:#e3f0dc;color:#1f5e2a;border:1px solid #cfe3c6}'
    '.d26 a.tl{color:#1f3d23 !important;font-weight:600;text-decoration:none}.d26 a.tl:hover{color:#2f7a3a !important;text-decoration:underline}'
    '.d26 a.tl i{font-size:12px;color:#5f9e3f}'
    '.d26 .fd{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
    '.d26 .fd button{border:1px solid #cfe3c6;background:#eef6ea;color:#1f5e2a;border-radius:22px;padding:7px 15px;font-size:13.5px;font-weight:600;cursor:pointer;transition:.15s}'
    '.d26 .fd button:hover{background:#dcedd3}.d26 .fd button.on{background:#2f7a3a;border-color:#2f7a3a;color:#fff}'
    '.d26 h4.yr{color:#2f7a3a;font-size:16px;margin:16px 0 8px;font-weight:700}.d26 h4.yr small{color:#5c735f;font-weight:400}'
    '.d26 .st.sk button{flex:1 1 140px;background:#eef6ea;border:1px solid #cfe3c6;border-radius:12px;padding:12px 14px;text-align:center;cursor:pointer;font:inherit;transition:.15s}'
    '.d26 .st.sk button:hover{background:#dcedd3;transform:translateY(-2px)}'
    '.d26 .st.sk button b{display:block;font-size:26px;color:#1f5e2a;line-height:1.1}.d26 .st.sk button span{font-size:13px;color:#4a6b4f}'
    '.d26 .st.sk button.on{background:#2f7a3a;border-color:#2f7a3a;box-shadow:0 6px 14px rgba(47,122,58,.25)}'
    '.d26 .st.sk button.on b,.d26 .st.sk button.on span{color:#fff}.d26 h3 small{font-size:14px;color:#5c735f;text-transform:none}'
    '.d26 .ct{display:inline-block;font-size:12.5px;color:#3d2e00;background:#fff8dc;border:1px solid #f2d36b;border-radius:6px;padding:1px 8px;margin:4px 0 2px}'
    '.d26 .ct i{color:#c99400;margin-right:3px}'
    '.d26 a.sk{color:#2f7a3a !important;font-weight:600}.d26 a.sk:hover{text-decoration:underline}'
    '.d26 a.k-bima{background:#1f5e2a;color:#fff !important;text-decoration:none !important}.d26 a.k-bima:hover{background:#f2b705;color:#3d2e00 !important}'
    '</style>'
)

out = {}
for k in ('pub', 'pen', 'pkm', 'hki'):
    for L in ('ID', 'EN'):
        c = old[k + '_' + L]
        css = c[:c.index('<div class="d26">')]
        body = c[c.index('<div class="d26">'):c.index('<style id="ipa-global">')]
        body = body.replace('>Anak Sehat<', '>Buku Saku Anak Sehat<')
        out[k + '_' + L] = (css + EXTRA + '<div id="ipa-auto">' + body + '</div>'
                            + '<script>window.IPA_KIND="%s";window.IPA_LANG="%s";</script>' % (k, L)
                            + '<script id="ipa-auto-js">' + R + '</script>' + G3)
out['G3'] = G3
json.dump(out, open(OUT, 'w'))
print({k: len(v) for k, v in out.items()})
