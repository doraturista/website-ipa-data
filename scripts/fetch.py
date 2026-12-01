#!/usr/bin/env python3
"""Ambil data publikasi, penelitian, PkM, dan HKI dosen Prodi Pendidikan IPA Unmul
dari SINTA (termasuk tab Google Scholar & Scopus), lengkapi DOI lewat Crossref dan
akreditasi jurnal lewat pencarian jurnal SINTA. Hasil: data/data.json.
Jika suatu sumber gagal diambil, data lama untuk dosen/bagian itu dipertahankan."""
import json, re, time, html, datetime, difflib, urllib.request, urllib.parse, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'dosen.json')))
OUT = os.path.join(ROOT, 'data', 'sinta.json')
CACHE = os.path.join(ROOT, 'data', 'cache.json')
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'
SINTA = 'https://sinta.kemdiktisaintek.go.id'
NOW = datetime.date.today()
Y_MIN = max(int(CFG.get('tahun_minimal', 2026)), NOW.year - 1)
YEARS = list(range(NOW.year, Y_MIN - 1, -1))

def get(url, tries=3, js=False):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'id,en;q=0.8'})
            with urllib.request.urlopen(req, timeout=40) as r:
                t = r.read().decode('utf-8', 'replace')
                return json.loads(t) if js else t
        except Exception as e:
            print('  ! gagal', url[:90], e, file=sys.stderr)
            time.sleep(3 * (i + 1))
    return None

def txt(s):
    s = re.sub(r'<[^>]+>', ' ', s or '')
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()

def norm(t):
    return re.sub(r'[^a-z0-9]', '', (t or '').lower())

def items(h):
    return h.split('class="ar-list-item')[1:] if h else []

def year_of(it):
    m = re.search(r'zmdi-calendar"></i>\s*(\d{4})', it)
    return int(m.group(1)) if m else 0

def title_of(it):
    m = re.search(r'ar-title">\s*<a([^>]*)>(.*?)</a>', it, re.S)
    if not m: return '', ''
    href = re.search(r'href="([^"]*)"', m.group(1))
    return txt(m.group(2)), html.unescape(href.group(1)) if href else ''

def sinta_list(sid, view, maxpage=15):
    """Ambil item SINTA halaman demi halaman sampai tahun < Y_MIN atau tak ada item baru."""
    out, seen = [], set()
    for p in range(1, maxpage + 1):
        h = get(f'{SINTA}/authors/profile/{sid}/?view={view}&page={p}')
        if h is None:
            return None
        its = items(h)
        new = 0
        for it in its:
            t, _ = title_of(it)
            k = norm(t) + str(year_of(it))
            if k in seen: continue
            seen.add(k); new += 1
            out.append(it)
        if not its or new == 0 or min(year_of(x) for x in its) < Y_MIN:
            break
        time.sleep(1)
    return [x for x in out if year_of(x) >= Y_MIN]

def meta_links(it):
    return [txt(a) for a in re.findall(r'<a[^>]*>(.*?)</a>', it, re.S)]

# ---------- cache (DOI & akreditasi jurnal) ----------
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {'doi': {}, 'jurnal': {}}

def crossref(title):
    k = norm(title)[:80]
    if k in cache['doi']: return cache['doi'][k]
    q = urllib.parse.quote(title[:250])
    j = get(f'https://api.crossref.org/works?query.bibliographic={q}&rows=3&select=DOI,title,container-title,ISSN,publisher,type', js=True)
    res = None
    if j:
        for w in j.get('message', {}).get('items', []):
            wt = (w.get('title') or [''])[0]
            r = difflib.SequenceMatcher(None, norm(wt), norm(title)).ratio()
            if r >= 0.88:
                res = {'doi': w.get('DOI'), 'issn': w.get('ISSN', []), 'publisher': w.get('publisher', ''),
                       'journal': (w.get('container-title') or [''])[0], 'type': w.get('type', '')}
                break
    if j is not None:
        cache['doi'][k] = res
    time.sleep(0.5)
    return res

def akreditasi(issns):
    for issn in issns or []:
        s = issn.replace('-', '').upper()
        if s in cache['jurnal']:
            if cache['jurnal'][s]: return cache['jurnal'][s]
            continue
        h = get(f'{SINTA}/journals?q={s}')
        if h is None: continue
        m = re.search(r'el-certificate"></i>\s*S(\d)\s*<span class="text-stat', h)
        val = ('S' + m.group(1)) if (m and s in h.replace('-', '').upper()) else ''
        cache['jurnal'][s] = val
        time.sleep(0.7)
        if val: return val
    return ''

INTL_PUB = re.compile(r'springer|elsevier|wiley|taylor|francis|aip publishing|iop publishing|mdpi|sage|emerald|frontiers|modestum|igi global|atlantis|routledge|oxford|cambridge|acm|ieee', re.I)

def kategori(p):
    if p.get('scopus_q'):
        return 'scopus', 'Jurnal Internasional Bereputasi (Scopus %s)' % p['scopus_q']
    if p.get('scopus'):
        return 'scopus', 'Terindeks Scopus'
    if p.get('sinta'):
        return 'sinta', 'Jurnal Nasional Terakreditasi SINTA %s' % p['sinta'][1:]
    if p.get('publisher') and INTL_PUB.search(p['publisher']):
        return 'intl', 'Jurnal/Prosiding Internasional'
    if re.search(r'prosiding|proceeding|seminar|conference', p.get('venue', ''), re.I):
        return 'pros', 'Prosiding'
    return 'nas', 'Jurnal Nasional'

# ---------- proses ----------
old = json.load(open(OUT)) if os.path.exists(OUT) else {}
old_by = {k: {} for k in ('publikasi', 'penelitian', 'pkm', 'hki')}
for sec in old_by:
    for x in old.get(sec, []):
        for d in x.get('dosen', []):
            old_by[sec].setdefault(d, []).append(x)

pubs, pen, pkm, hki, log = {}, {}, {}, {}, []

def add(store, key, rec, dkey):
    if key not in store:
        rec['dosen'] = []
        store[key] = rec
    if dkey not in store[key]['dosen']:
        store[key]['dosen'].append(dkey)

for d in CFG['dosen']:
    k, sid = d['key'], d['sinta']
    print('>>', d['singkat'])
    # --- Scopus (untuk kuartil) ---
    sc = sinta_list(sid, 'scopus') or []
    scmap = {}
    for it in sc:
        t, href = title_of(it)
        q = re.search(r'\b(Q[1-4])\b', it)
        scmap[norm(t)[:70]] = {'q': q.group(1) if q else '', 'url': href}
    # --- Garuda (tautan cadangan) ---
    ga = sinta_list(sid, 'garuda') or []
    gamap = {norm(title_of(it)[0])[:70]: title_of(it)[1] for it in ga}
    # --- Google Scholar (via SINTA) ---
    gs = sinta_list(sid, 'googlescholar')
    if gs is None:
        log.append(f'{k}: publikasi gagal, pakai data lama')
        for x in old_by['publikasi'].get(k, []):
            add(pubs, norm(x['judul'])[:70], dict(x), k)
    else:
        for it in gs:
            t, href = title_of(it)
            ml = meta_links(it)
            au = next((m.split(':', 1)[1].strip() for m in ml if m.startswith('Authors')), '')
            vm = re.search(r'class="ar-pub"[^>]*>(.*?)</a>', it, re.S)
            nk = norm(t)[:70]
            rec = {'judul': t, 'penulis': au, 'venue': txt(vm.group(1)) if vm else '', 'tahun': year_of(it), 'scholar': href}
            if nk in scmap:
                rec['scopus'] = True; rec['scopus_q'] = scmap[nk]['q']; rec['scopus_url'] = scmap[nk]['url']
            if nk in gamap: rec['garuda'] = gamap[nk]
            add(pubs, nk, rec, k)
        # artikel Scopus yang belum ada di daftar Scholar
        for it in sc:
            t, href = title_of(it); nk = norm(t)[:70]
            if nk not in pubs:
                vm = re.search(r'class="ar-pub"[^>]*>(.*?)</a>', it, re.S)
                add(pubs, nk, {'judul': t, 'penulis': '', 'venue': txt(vm.group(1)) if vm else '', 'tahun': year_of(it),
                               'scopus': True, 'scopus_q': scmap[nk]['q'], 'scopus_url': href}, k)
            elif k not in pubs[nk]['dosen']:
                pubs[nk]['dosen'].append(k)
    # --- Penelitian & PkM ---
    for view, store, sec in (('researches', pen, 'penelitian'), ('services', pkm, 'pkm')):
        lst = sinta_list(sid, view)
        if lst is None:
            log.append(f'{k}: {sec} gagal, pakai data lama')
            for x in old_by[sec].get(k, []): add(store, norm(x['judul'])[:70], dict(x), k)
            continue
        for it in lst:
            t, _ = title_of(it); ml = meta_links(it)
            ketua = next((m.split(':', 1)[1].strip() for m in ml if m.startswith('Leader')), '')
            sk = re.search(r'class="ar-pub"[^>]*>(.*?)</a>', it, re.S)
            pers = [txt(a) for a in re.findall(r'authors/profile/\d+">(.*?)</a>', it, re.S)]
            dana = re.search(r'Rp\.?\s*([\d\.]+)', it)
            add(store, norm(t)[:70], {'judul': t, 'ketua': ketua, 'anggota': pers, 'skema': txt(sk.group(1)) if sk else '',
                                      'dana': int(dana.group(1).replace('.', '')) if dana else 0, 'tahun': year_of(it)}, k)
    # --- HKI ---
    lst = sinta_list(sid, 'iprs')
    if lst is None:
        log.append(f'{k}: hki gagal, pakai data lama')
        for x in old_by['hki'].get(k, []): add(hki, norm(x['judul'])[:70], dict(x), k)
    else:
        for it in lst:
            t, _ = title_of(it)
            no = re.search(r'Nomor Permohonan\s*:\s*([A-Z0-9]+)', it)
            jn = re.search(r'zmdi-chart-donut"></i>\s*([^<]+)</a>', it)
            st = re.search(r'Status\s*:\s*([^<]+)</a>', it)
            add(hki, norm(t)[:70], {'judul': t, 'nomor': no.group(1) if no else '', 'jenis': txt(jn.group(1)) if jn else '',
                                    'status': txt(st.group(1)) if st else '', 'tahun': year_of(it)}, k)

# ---------- lengkapi publikasi: DOI, akreditasi, kategori, tautan ----------
print('>> Crossref & akreditasi untuk', len(pubs), 'publikasi')
for p in pubs.values():
    if 'doi' not in p:
        cr = crossref(p['judul'])
        if cr:
            p['doi'] = cr['doi']; p['publisher'] = cr['publisher']; p['issn'] = cr['issn']
            if not p.get('venue'): p['venue'] = cr['journal']
    if not p.get('scopus') and p.get('issn'):
        p['sinta'] = akreditasi(p['issn'])
    p['kat'], p['label'] = kategori(p)
    p['url'] = ('https://doi.org/' + p['doi']) if p.get('doi') else (p.get('garuda') or p.get('scopus_url') or p.get('scholar')
               or 'https://scholar.google.com/scholar?q=' + urllib.parse.quote('"%s"' % p['judul']))

order = {'scopus': 0, 'intl': 1, 'sinta': 2, 'pros': 3, 'nas': 4}
def sk(p):
    return (-p.get('tahun', 0), order.get(p['kat'], 9), p.get('scopus_q') or 'Q9', p.get('sinta') or 'S9', p['judul'].lower())

data = {
    'diperbarui': NOW.isoformat(), 'tahun': YEARS,
    'dosen': {d['key']: {'nama': d['nama'], 'singkat': d['singkat']} for d in CFG['dosen']},
    'publikasi': sorted(pubs.values(), key=sk),
    'penelitian': sorted(pen.values(), key=lambda x: (-x['tahun'], -x['dana'])),
    'pkm': sorted(pkm.values(), key=lambda x: (-x['tahun'], -x['dana'])),
    'hki': sorted(hki.values(), key=lambda x: (-x['tahun'], x['judul'].lower())),
    'catatan': log,
}
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=1)
json.dump(cache, open(CACHE, 'w'), ensure_ascii=False, indent=0)
print('OK', {k: len(data[k]) for k in ('publikasi', 'penelitian', 'pkm', 'hki')}, log)
