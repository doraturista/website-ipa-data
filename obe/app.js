/* Capaian CPL & CPMK - Prodi Pendidikan IPA FKIP Unmul.
   Semua proses berjalan di browser. Tidak ada data yang dikirim ke server. */
(function () {
  'use strict';
  if (window.self !== window.top) {
    document.documentElement.classList.add('framed');
    var lastH = 0, tinggi = function () { var h = 0; [].forEach.call(document.body.children, function (c) { if (c.tagName === 'SCRIPT' || getComputedStyle(c).position === 'fixed') return; var b = c.getBoundingClientRect().bottom + window.scrollY; if (b > h) h = b; }); return Math.ceil(h + 16); };
    setInterval(function () { var h = tinggi(); if (Math.abs(h - lastH) > 4) { lastH = h; try { window.parent.postMessage({ipaKalkH: h}, '*'); } catch (e) {} } }, 400);
    // gulir di dalam iframe tidak terlihat (iframe setinggi isinya): minta halaman induk yang menggulir ke posisi bagian ini
    window.__gulir = function (el) { var h = tinggi(); lastH = h; window.scrollTo(0, 0); try { window.parent.postMessage({ipaKalkH: h, ipaKalkScroll: Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY))}, '*'); } catch (e) { el.scrollIntoView({behavior: 'smooth', block: 'start'}); } };
  }
  // muat ulang otomatis bila browser masih memakai versi lama
  try {
    var curV = +((/app\.js\?v=(\d+)/.exec([].map.call(document.scripts, function (s) { return s.src; }).join(' ')) || [])[1] || 0);
    fetch('index.html?ts=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.text(); }).then(function (t) {
      var nv = +((/app\.js\?v=(\d+)/.exec(t) || [])[1] || 0);
      if (nv > curV && sessionStorage.getItem('obeReload') !== String(nv)) { sessionStorage.setItem('obeReload', String(nv)); location.replace(location.pathname + '?v=' + nv + (/[?&]lang=en\b/.test(location.search) ? '&lang=en' : '')); }
    }).catch(function () {});
  } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var fmt = function (x) { return x == null || isNaN(x) ? '-' : r1(x).toFixed(1).replace('.', ','); };
  var LS = 'obe_ipa_mk_v1';

  var S = { mk: {}, cpl: [], cpmk: [], items: [], thr: 70, target: 75, grade: null, res: null, sel: -1 };
  var SEMMK = null; fetch('semester-mk.json').then(function (r) { return r.json(); }).then(function (x) { SEMMK = x.mk; }).catch(function () {});
  try { if (localStorage.getItem(LS)) $('#btnLast').classList.remove('hide'); } catch (e) {}

  /* ---------------- util kode ---------------- */
  // kode CPL mengikuti RPS: CPL-1, CPL PRODI 2, CPL-S1, CPL-KU2, PLO-1, S1/P2/KU3/KK4
  var CPLRE = /^\s*(CPL|PLO)[\s\-\u2013_.]*(?:PRODI[\s\-\u2013]*)?(S|P|KU|KK|PP|KS)?[\s\-\u2013_.]*(\d+)/i;
  function cplNorm(m) { return m[2] ? m[2].toUpperCase() + (+m[3]) : m[1].toUpperCase() + '-' + (+m[3]); }
  function cplCode(s) {
    var m = CPLRE.exec(s); if (m) return cplNorm(m);
    m = /^\s*(S|P|KU|KK|PP|KS)[\s\-.]*(\d+)\b/i.exec(s); if (m) return m[1].toUpperCase() + m[2];
    return null;
  }
  function cpmkNum(s) { var m = /^\s*CPMK[\s\-\u2013_.]*(\d+)(?![.\d])/i.exec(s); return m ? +m[1] : null; }
  function subNum(s) { var m = /^\s*Sub[\s\-\u2013]*CPMK[\s\-\u2013_.]*(\d+)\s*[.\-]\s*(\d+)/i.exec(s); return m ? [+m[1], +m[2]] : null; }
  function words(s) {
    var stop = {'mampu': 1, 'dalam': 1, 'untuk': 1, 'dengan': 1, 'serta': 1, 'secara': 1, 'mahasiswa': 1, 'menjelaskan': 1, 'menganalisis': 1, 'lainnya': 1, 'yang': 1, 'tepat': 1, 'pembelajaran': 1, 'konsep': 1, 'students': 1, 'able': 1, 'atau': 1, 'pada': 1, 'dari': 1, 'oleh': 1, 'akan': 1, 'juga': 1, 'saat': 1, 'agar': 1, 'bagi': 1, 'baik': 1, 'dapat': 1, 'sebagai': 1, 'terhadap': 1, 'antara': 1, 'with': 1, 'from': 1, 'that': 1, 'this': 1, 'their': 1, 'sdgs': 1, 'memahami': 1};
    return (s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 4 && !stop[w] && !/^\d+$/.test(w); }).map(function (w) { return w.slice(0, 6); });
  }
  function sim(a, b, W) { var f = function (w) { return W ? (W[w] != null ? W[w] : W._) : 1; }, A = words(a), B = {}; words(b).forEach(function (w) { B[w] = 1; }); var n = 0, sa = 0, sb = 0; A.forEach(function (w) { sa += f(w); if (B[w]) n += f(w); }); Object.keys(B).forEach(function (w) { sb += f(w); }); return sa ? n / Math.sqrt(sa * Math.max(W ? 0.5 : 1, sb)) : 0; }
  // bobot kata: kata yang muncul di banyak CPMK (mis. "tingkat Sekolah Dasar") kurang menentukan
  function idfCpmk(cpmk) { var N = cpmk.length, df = {}; if (N < 3) return null; cpmk.forEach(function (c) { var o = {}; words(c.desk + ' ' + c.subs.map(function (x) { return x.desk; }).join(' ')).forEach(function (w) { o[w] = 1; }); Object.keys(o).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); }); var W = {_: 0.15}; Object.keys(df).forEach(function (w) { W[w] = Math.log((N + 1) / (df[w] + 0.5)); }); return W; }
  var ROM = {I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8};

  /* ---------------- baca DOCX ---------------- */
  function docxRows(buf) {
    return JSZip.loadAsync(buf).then(function (z) { return z.file('word/document.xml').async('string'); }).then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, 'application/xml');
      var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      var body = doc.getElementsByTagNameNS(W, 'body')[0];
      var rows = [], text = [];
      // simbol Word (Insert > Symbol): centang dari font Symbol/Wingdings
      function symChar(n) { var f = (n.getAttributeNS(W, 'font') || '').toLowerCase(), c = (n.getAttributeNS(W, 'char') || '').toUpperCase().replace(/^F0/, '');
        if (/^symbol/.test(f)) return c === 'D6' ? '\u221a' : '';
        if (/wingdings\s*2/.test(f)) return {'50': '\u2713', '52': '\u2611', '4F': 'x', '54': 'x'}[c] || '';
        if (/wingdings/.test(f)) return {'FC': '\u2713', 'FE': '\u2611', 'FB': 'x', 'FD': 'x', '6C': '\u25cf'}[c] || '';
        return ''; }
      function ptext(p) { var t = ''; var rs = p.getElementsByTagNameNS(W, '*'); for (var i = 0; i < rs.length; i++) { var n = rs[i]; if (n.localName === 't') t += n.textContent; else if (n.localName === 'tab') t += ' '; else if (n.localName === 'sym') t += symChar(n); else if (n.localName === 'br') t += '\n'; } return t; }
      function ctext(c) { var ps = c.getElementsByTagNameNS(W, 'p'); var out = []; for (var i = 0; i < ps.length; i++) { var t = ptext(ps[i]).trim(); if (t) out.push(t); } return out.join('\n'); }
      // warna arsir sel (peta CPL-CPMK kadang ditandai dengan mewarnai sel, bukan centang)
      function fillOf(tc) { var pr = null; for (var z = 0; z < tc.childNodes.length; z++) if (tc.childNodes[z].localName === 'tcPr') pr = tc.childNodes[z];
        var sh = pr ? pr.getElementsByTagNameNS(W, 'shd')[0] : null, f = sh ? (sh.getAttributeNS(W, 'fill') || '').toUpperCase() : '';
        if (!f || f === 'AUTO' || f === 'FFFFFF') { var ps = tc.getElementsByTagNameNS(W, 'pPr'); for (z = 0; z < ps.length && (!f || f === 'AUTO' || f === 'FFFFFF'); z++) { var s2 = ps[z].getElementsByTagNameNS(W, 'shd')[0]; if (s2) f = (s2.getAttributeNS(W, 'fill') || '').toUpperCase(); } }
        return f && f !== 'AUTO' && f !== 'FFFFFF' ? f : ''; }
      function walkTbl(tbl) {
        for (var i = 0; i < tbl.childNodes.length; i++) {
          var tr = tbl.childNodes[i]; if (tr.localName !== 'tr') continue;
          var cells = [], raw = [], fill = [];
          for (var j = 0; j < tr.childNodes.length; j++) {
            var tc = tr.childNodes[j]; if (tc.localName !== 'tc') continue;
            var x = ctext(tc).replace(/[ \t]+/g, ' ').trim(); raw.push(x); fill.push(fillOf(tc));
            if (!cells.length || cells[cells.length - 1] !== x) cells.push(x);
          }
          cells.raw = raw; raw.fill = fill;
          var c2 = cells.filter(function (x) { return x !== ''; });
          if (c2.length) { rows.push(cells); text.push(c2.join(' | ')); }
          // tabel bersarang di dalam sel (mis. Peta CPL-CPMK): baca sebagai baris tersendiri agar posisi kolom tetap
          for (var k = 0; k < tr.childNodes.length; k++) {
            var tc2 = tr.childNodes[k]; if (tc2.localName !== 'tc') continue;
            for (var q = 0; q < tc2.childNodes.length; q++) if (tc2.childNodes[q].localName === 'tbl') walkTbl(tc2.childNodes[q]);
          }
        }
      }
      for (var i = 0; i < body.childNodes.length; i++) {
        var n = body.childNodes[i];
        if (n.localName === 'tbl') walkTbl(n);
        else if (n.localName === 'p') { var t = ptext(n).trim(); if (t) { rows.push([t]); text.push(t); } }
      }
      return { rows: rows, text: text.join('\n') };
    });
  }
  /* ---------------- baca PDF ---------------- */
  function pdfRows(buf, prog, opt) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    var PDF;
    return pdfjsLib.getDocument({data: buf}).promise.then(function (pdf) {
      PDF = pdf; var ps = []; for (var p = 1; p <= pdf.numPages; p++) ps.push(pdf.getPage(p).then(function (pg) { return Promise.all([pg.getTextContent(), pageRules(pg).catch(function () { return {V: [], H: [], F: []}; })]); }));
      return Promise.all(ps);
    }).then(function (pages) {
      // PDF tanpa lapisan teks (mis. "Microsoft Print to PDF": huruf menjadi gambar garis) -> baca dengan OCR
      var kosong = pages.filter(function (x) { return x[0].items.map(function (i) { return i.str; }).join('').replace(/\s+/g, '').length < 40; }).length;
      if (opt && opt.ocrEmpty) { var em = pages.map(function (x) { return x[0].items.map(function (i) { return i.str; }).join('').replace(/\s+/g, '').length < 40; }); return em.some(Boolean) ? ocrPages(PDF, pages, prog, em) : pages; }
      return kosong >= Math.max(1, pages.length * 0.5) ? ocrPages(PDF, pages, prog) : pages;
    }).then(function (pages) {
      var rows = [], text = [], plines = [], rules = pages.map(function (x) { return x[1]; });
      pages.forEach(function (pgc, pi) { var tc = pgc[0];
        var lines = {};
        tc.items.forEach(function (it) { var y = Math.round(it.transform[5] / 3) * 3; (lines[y] = lines[y] || []).push({x: it.transform[4], s: it.str, w: it.width}); });
        Object.keys(lines).map(Number).sort(function (a, b) { return b - a; }).forEach(function (y) {
          var its0 = lines[y].sort(function (a, b) { return a.x - b.x; }), its = [];
          its0.forEach(function (it) { var pv = its[its.length - 1]; if (pv && it.s.trim() && pv.s.trim() && it.x - (pv.x + pv.w) < 1.2 && it.x >= pv.x) { pv.s += it.s; pv.w = it.x + it.w - pv.x; } else its.push({x: it.x, s: it.s, w: it.w}); });
          var cells = [], cur = '', lastEnd = null;
          var ne = its.filter(function (it) { return it.s.trim(); }); if (ne.length) plines.push({p: pi, y: y, its: ne});
          its.forEach(function (it) { if (!it.s.trim()) return; if (lastEnd !== null && it.x - lastEnd > 18) { cells.push(cur.trim()); cur = ''; } cur += (cur && !/\s$/.test(cur) ? ' ' : '') + it.s; lastEnd = it.x + it.w; });
          if (cur.trim()) cells.push(cur.trim());
          cells = cells.filter(Boolean); if (cells.length) { rows.push(cells); text.push(cells.join(' | ')); }
        });
      });
      return { rows: rows, text: text.join('\n'), lines: plines, rules: rules };
    });
  }

  // OCR (Tesseract.js, dimuat hanya bila perlu): kata-kata dirangkai menjadi frasa per baris, posisi dikembalikan ke koordinat PDF
  function loadJs(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('pustaka OCR tidak dapat dimuat (periksa koneksi internet)')); }; document.head.appendChild(s); }); }
  // garis tabel pada gambar hasil pindai: dideteksi dari deretan piksel gelap yang panjang, lalu dihapus agar OCR bersih
  function garisGambar(cv, vp) {
    var W = cv.width, Hh = cv.height, cx = cv.getContext('2d'), im = cx.getImageData(0, 0, W, Hh), d = im.data, n = W * Hh, dark = new Uint8Array(n), hit = new Uint8Array(n);
    for (var i = 0, j = 0; j < n; i += 4, j++) dark[j] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 160 ? 1 : 0;
    var minL = Math.max(60, Math.round(Math.min(W, Hh) * 0.035)), hs = [], vs = [], x, y, s, q;
    for (y = 0; y < Hh; y++) { s = -1; for (x = 0; x <= W; x++) { var k = x < W && dark[y * W + x]; if (k && s < 0) s = x; else if (!k && s >= 0) { if (x - s >= minL) { hs.push({y: y, a: s, b: x - 1}); for (q = s; q < x; q++) hit[y * W + q] = 1; } s = -1; } } }
    for (x = 0; x < W; x++) { s = -1; for (y = 0; y <= Hh; y++) { var k2 = y < Hh && dark[y * W + x]; if (k2 && s < 0) s = y; else if (!k2 && s >= 0) { if (y - s >= minL) { vs.push({y: x, a: s, b: y - 1}); for (q = s; q < y; q++) hit[q * W + x] = 1; } s = -1; } } }
    // hapus garis (dan 1 piksel tepi antialias di sekitarnya)
    for (j = 0; j < n; j++) if (hit[j]) { var px = j % W, py = (j - px) / W; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var xx = px + dx, yy = py + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= Hh) continue; var o = (yy * W + xx) * 4; if (hit[yy * W + xx] || d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11 < 225) { d[o] = d[o + 1] = d[o + 2] = 255; } } }
    cx.putImageData(im, 0, 0);
    // gabungkan baris piksel yang berdekatan menjadi satu garis, lalu ubah ke koordinat PDF
    var satukan = function (L) { var out = []; L.sort(function (a, b) { return a.y - b.y || a.a - b.a; }).forEach(function (g) { var m = null; for (var t = out.length - 1; t >= 0 && g.y - out[t].y <= 3; t--) if (g.a <= out[t].b && g.b >= out[t].a) { m = out[t]; break; } if (m) { m.y = g.y; m.a = Math.min(m.a, g.a); m.b = Math.max(m.b, g.b); m.ys += g.y; m.n++; } else out.push({y: g.y, a: g.a, b: g.b, ys: g.y, n: 1}); }); return out; };
    var H = satukan(hs).map(function (g) { var yc = g.ys / g.n, p0 = vp.convertToPdfPoint(g.a, yc), p1 = vp.convertToPdfPoint(g.b, yc); return {y: p0[1], x1: Math.min(p0[0], p1[0]), x2: Math.max(p0[0], p1[0])}; });
    var V = satukan(vs).map(function (g) { var xc = g.ys / g.n, p0 = vp.convertToPdfPoint(xc, g.a), p1 = vp.convertToPdfPoint(xc, g.b); return {x: p0[0], y1: Math.min(p0[1], p1[1]), y2: Math.max(p0[1], p1[1])}; });
    return {H: H, V: V};
  }
  function ocrPages(pdf, pages, prog, only) {
    var say = prog || function () {}, worker;
    say('PDF ini tidak berisi teks (huruf berupa gambar), dibaca dengan OCR ...');
    return (window.Tesseract ? Promise.resolve() : loadJs('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js')).then(function () {
      return Tesseract.createWorker('ind+eng', 1);
    }).then(function (w) {
      worker = w; var chain = Promise.resolve();
      var nOcr = only ? only.filter(Boolean).length : pages.length, kOcr = 0;
      pages.forEach(function (pg0, pi) { chain = chain.then(function () {
        if (only && !only[pi]) return;
        kOcr++; say('OCR halaman ' + (only ? kOcr + ' dari ' + nOcr + ' halaman bergambar (hal. ' + (pi + 1) + ')' : (pi + 1) + ' dari ' + pages.length) + ' ...');
        return pdf.getPage(pi + 1).then(function (page) {
          var vp = page.getViewport({scale: 2.4}), cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          var GG = null; return page.render({canvasContext: cx, viewport: vp}).promise.then(function () { GG = garisGambar(cv, vp); return worker.recognize(cv); }).then(function (r) {
            var items = [];
            (r.data.lines || []).forEach(function (ln) {
              var ws = (ln.words || []).filter(function (wd) { var t = (wd.text || '').trim(); return t && wd.confidence > 25 && !/^[|\[\]{}_\u2014\u2013-]+$/.test(t); }).sort(function (a, b) { return a.bbox.x0 - b.bbox.x0; });
              if (!ws.length) return; var hgt = Math.max(8, ln.bbox.y1 - ln.bbox.y0), grp = [];
              ws.forEach(function (wd) { var g = grp[grp.length - 1]; if (g && wd.bbox.x0 - g.x1 < hgt * 0.9) { g.s += ' ' + wd.text; g.x1 = wd.bbox.x1; } else grp.push({s: wd.text, x0: wd.bbox.x0, x1: wd.bbox.x1}); });
              var by = ln.baseline && ln.baseline.y0 ? (ln.baseline.y0 + ln.baseline.y1) / 2 : ln.bbox.y1;
              grp.forEach(function (g) { var p0 = vp.convertToPdfPoint(g.x0, by), p1 = vp.convertToPdfPoint(g.x1, by); items.push({str: g.s, width: Math.abs(p1[0] - p0[0]), transform: [1, 0, 0, 1, Math.min(p0[0], p1[0]), p0[1]]}); });
            });
            pg0[0] = {items: items};
            // garis pendek berasal dari bentuk huruf (outline), bukan garis tabel
            var R = pg0[1] || {}; R.V = (R.V || []).filter(function (v) { return v.y2 - v.y1 >= 14; }).concat(GG ? GG.V : []); R.H = (R.H || []).filter(function (h) { return h.x2 - h.x1 >= 14; }).concat(GG ? GG.H : []); pg0[1] = R;
            cv.width = cv.height = 0;
          });
        });
      }); });
      return chain.then(function () { return worker.terminate(); }).then(function () { return pages; });
    });
  }
  // garis tabel pada halaman PDF (untuk batas kolom & baris)
  function pageRules(pg) {
    return pg.getOperatorList().then(function (ol) {
      var O = pdfjsLib.OPS, st = [], m = [1, 0, 0, 1, 0, 0], V = [], H = [], F = [], fc = null, pr = [], pb = null;
      // kotak berwarna (sel diarsir): warna isi aktif + persegi pada path terakhir
      var rgb = function (a) { if (typeof a[0] === 'string') { var h = a[0].replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; } return [a[0], a[1], a[2]].map(function (v) { return v <= 1 && a[0] <= 1 && a[1] <= 1 && a[2] <= 1 ? Math.round(v * 255) : v; }); };
      var FILLS = [O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke];
      function mul(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
      function tp(x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
      function seg(p1, p2) { var dx = Math.abs(p1[0] - p2[0]), dy = Math.abs(p1[1] - p2[1]); if (dx < 2.5 && dy > 4) V.push({x: (p1[0] + p2[0]) / 2, y1: Math.min(p1[1], p2[1]), y2: Math.max(p1[1], p2[1])}); else if (dy < 2.5 && dx > 4) H.push({y: (p1[1] + p2[1]) / 2, x1: Math.min(p1[0], p2[0]), x2: Math.max(p1[0], p2[0])}); }
      for (var i = 0; i < ol.fnArray.length; i++) {
        var fn = ol.fnArray[i], a = ol.argsArray[i];
        if (fn === O.save) st.push([m.slice(), fc]); else if (fn === O.restore) { var sv = st.pop(); if (sv) { m = sv[0]; fc = sv[1]; } }
        else if (fn === O.setFillRGBColor) { try { fc = rgb(a); } catch (e) { fc = null; } }
        else if (fn === O.setFillGray) fc = [a[0] * 255, a[0] * 255, a[0] * 255];
        else if (FILLS.indexOf(fn) >= 0) { if (fc && pb && Math.max.apply(null, fc) - Math.min.apply(null, fc) > 40 && pb.x2 - pb.x1 > 3 && pb.y2 - pb.y1 > 3 && pb.x2 - pb.x1 < 60 && pb.y2 - pb.y1 < 60 && !pr.length) F.push({x1: pb.x1, x2: pb.x2, y1: pb.y1, y2: pb.y2, c: fc.map(Math.round).join(',')});
          if (fc && !(fc[0] > 235 && fc[1] > 235 && fc[2] > 235)) pr.forEach(function (r) { if (r.x2 - r.x1 > 3 && r.y2 - r.y1 > 3) F.push({x1: r.x1, x2: r.x2, y1: r.y1, y2: r.y2, c: fc.map(Math.round).join(',')}); }); pr = []; }
        else if (fn === O.transform) m = mul(m, a);
        else if (fn === O.constructPath) {
          var ops = a[0], c = a[1], k = 0, cx = 0, cy = 0; pr = []; pb = null;
          var addPt = function (x, y) { var q = tp(x, y); if (!pb) pb = {x1: q[0], x2: q[0], y1: q[1], y2: q[1]}; else { pb.x1 = Math.min(pb.x1, q[0]); pb.x2 = Math.max(pb.x2, q[0]); pb.y1 = Math.min(pb.y1, q[1]); pb.y2 = Math.max(pb.y2, q[1]); } };
          for (var j = 0; j < ops.length; j++) {
            var op = ops[j];
            if (op === O.rectangle) { var x = c[k++], y = c[k++], w = c[k++], h = c[k++], q1 = tp(x, y), q2 = tp(x + w, y + h); pr.push({x1: Math.min(q1[0], q2[0]), x2: Math.max(q1[0], q2[0]), y1: Math.min(q1[1], q2[1]), y2: Math.max(q1[1], q2[1])}); seg(q1, [q2[0], q1[1]]); seg(q1, [q1[0], q2[1]]); seg([q2[0], q1[1]], q2); seg([q1[0], q2[1]], q2); }
            else if (op === O.moveTo) { cx = c[k++]; cy = c[k++]; addPt(cx, cy); }
            else if (op === O.lineTo) { var nx = c[k++], ny = c[k++]; seg(tp(cx, cy), tp(nx, ny)); cx = nx; cy = ny; addPt(cx, cy); }
            else if (op === O.curveTo) { addPt(c[k + 4], c[k + 5]); cx = c[k + 4]; cy = c[k + 5]; k += 6; } else if (op === O.curveTo2 || op === O.curveTo3) { addPt(c[k + 2], c[k + 3]); cx = c[k + 2]; cy = c[k + 3]; k += 4; }
          }
        }
      }
      return {V: V, H: H, F: F};
    });
  }
  // tabel rencana mingguan dari garis tabel PDF: kolom = garis vertikal, baris minggu = garis horizontal
  function pdfWeekR(lines, R) {
    var out = [], cols = null, cur = null, hdr = null, stop = false, WK = /^(\d{1,2}(\s*[-\u2013,&]\s*\d{1,2})?|UTS|UAS)$/i;
    var HK = /^(Mg|Minggu|Pertemuan|Week|Kemampuan|tahapan|Sub[\s-]*CPMK|Capaian|Indikator|Kriteria|Teknik|Bentuk|Metode|Pengalaman|Materi|Pustaka|Referensi|Bobot|Penilaian)/i;
    function uniq(a, tol) { var o = []; a.sort(function (x, y) { return x - y; }).forEach(function (x) { if (!o.length || x - o[o.length - 1] > tol) o.push(x); }); return o; }
    function vAt(p, y) { var r = R[p]; return r ? uniq(r.V.filter(function (v) { return v.y1 - 1 <= y && v.y2 + 1 >= y; }).map(function (v) { return v.x; }), 3) : []; }
    function band(p, y, cx) { var r = R[p]; cx = cx == null ? cols.mgx : cx; if (!r) return 0; return uniq(r.H.filter(function (h) { return h.x1 - 1 <= cx && h.x2 + 1 >= cx; }).map(function (h) { return h.y; }), 2).filter(function (hy) { return hy > y; }).length; }
    function colOf(bx, x) { for (var i = 0; i < bx.length - 1; i++) if (x >= bx[i] - 2 && x < bx[i + 1] - 2) return i; return -1; }
    function flush() { if (!cur) return; out.push([cur.wk, (cur.c.sub || []).join(' '), (cur.c.kri || []).join(' '), (cur.c.bob || []).join(' ').trim()]); cur = null; }
    var groups = [], gk = null;
    lines.forEach(function (ln) {
      if (stop) return;
      var mg = ln.its.filter(function (it) { return /^(Mg|Minggu|Pertemuan|Week)\b/i.test(it.s.trim()); })[0];
      if (mg) {
        var all = []; lines.forEach(function (l) { if (l.p === ln.p && Math.abs(l.y - ln.y) <= 30) all = all.concat(l.its.map(function (t) { return {x: t.x, w: t.w, s: t.s, y: l.y}; })); });
        var bb = all.filter(function (t) { return /^Bobot/i.test(t.s.trim()); })[0];
        if (bb) { var sub = all.some(function (t) { return /^(Indikator|Kriteria)/i.test(t.s.trim()); }); hdr = {p: ln.p, y: Math.min.apply(null, all.map(function (t) { return t.y; })), its: all.filter(function (t) { return HK.test(t.s.trim()) && !(sub && /^Penilaian/i.test(t.s.trim())); }), mg: mg}; cols = null; return; }
      }
      if (!hdr || (ln.p === hdr.p && ln.y >= hdr.y)) return;
      var ft = ln.its[0].s.trim();
      if (/^(TM\s*=|Total\s+(bobot|nilai|penilaian)|Jumlah\s+(bobot|total|nilai)|Lampiran\b|Daftar\s+(Pustaka|Referensi)|Rencana\s+Tugas|Catatan\b|PEMETAAN|Pemetaan|Peta\s+CPL|Rekapitulasi|Rekap\b)/i.test(ft)) { stop = true; return; }
      if (!cols) {
        var bx = vAt(ln.p, ln.y); if (bx.length < 5) return;
        var at = function (t) { return colOf(bx, t.x + t.w / 2); }, f = function (re) { var t = hdr.its.filter(function (i) { return re.test(i.s.trim()); })[0]; return t ? at(t) : -1; };
        cols = {bx: bx, iMg: colOf(bx, hdr.mg.x + 2), iSub: f(/^(Kemampuan|tahapan|Sub[\s-]*CPMK|Capaian)/i), iKri: f(/^(Kriteria|Teknik)/i) >= 0 ? f(/^(Kriteria|Teknik)/i) : f(/^Penilaian/i), iBob: f(/^Bobot/i)};
        if (cols.iMg < 0 || cols.iBob < 0) { cols = null; return; }
        if (cols.iSub < 0) cols.iSub = cols.iMg + 1;
        cols.mgx = (bx[cols.iMg] + bx[cols.iMg + 1]) / 2;
      }
      var b = ln.p + ':' + band(ln.p, ln.y);
      if (b !== gk) { gk = b; groups.push({lines: []}); }
      groups[groups.length - 1].lines.push(ln);
    });
    if (!cols) return null;
    var bx = cols.bx, key = {}; key[cols.iKri] = 'kri'; key[cols.iBob] = 'bob';
    // sel Sub-CPMK bisa digabung untuk beberapa minggu: kumpulkan teks per sel (garis horizontal pada kolom Sub-CPMK)
    var sx = (bx[cols.iSub] + bx[cols.iSub + 1]) / 2, subT = {};
    groups.forEach(function (g) { g.lines.forEach(function (ln) { var sk = ln.p + ':' + band(ln.p, ln.y, sx); g.sk = g.sk || []; if (g.sk.indexOf(sk) < 0) g.sk.push(sk); ln.its.forEach(function (t) { if (colOf(bx, t.x) === cols.iSub) (subT[sk] = subT[sk] || []).push(t.s.trim()); }); }); });
    groups.forEach(function (g) {
      var wk = null; g.lines.forEach(function (ln) { ln.its.forEach(function (t) { if (!wk && colOf(bx, t.x) === cols.iMg && WK.test(t.s.trim().replace(/[.\u25cf\u2022\u25aa]+$/, '').trim())) wk = t.s.trim().replace(/[.\u25cf\u2022\u25aa]+$/, '').trim(); }); });
      if (wk) { flush(); cur = {wk: wk, c: {}, sks: []}; }
      if (!cur) return;
      g.sk.forEach(function (k) { if (cur.sks.indexOf(k) < 0) { cur.sks.push(k); (cur.c.sub = cur.c.sub || []).push.apply(cur.c.sub, subT[k] || []); } });
      g.lines.forEach(function (ln) { ln.its.forEach(function (t) { var k = key[colOf(bx, t.x)]; if (k) (cur.c[k] = cur.c[k] || []).push(t.s.trim()); }); });
    });
    flush();
    return out;
  }
  /* ---------------- pengurai RPS ---------------- */
  var NOT_NAME = /^(koordinator|ka\.?\s*prodi|ketua|kaprodi|tanda\s*tangan|nama\s*terang|dosen\s*pengembang|dosen\s*pengampu|otorisasi|pengesahan|mengetahui|menyetujui|study\s*program|course\s*coordinator|coordinator|head\s+of|lecturers?\b|lecture\s*point|authori[sz]ation|-|—)/i;
  function namaDosen(t) { t = String(t || '').replace(/,(\s*,)+/g, ','); var nm = []; String(t || '').split(/[\(\[]\s*NIP[^\)\]]*[\)\]]|\n|;|(?:^|\s)\d+\.\s/i).map(function (x) { return x.trim().replace(/^\d+\.\s*/, '').replace(/^[\-,:]+|[\-,]+$/g, '').trim(); }).forEach(function (x) { if (x.length > 3 && !NOT_NAME.test(x) && /[a-z]/i.test(x) && nm.indexOf(x) < 0) nm.push(x); }); return nm.join('; '); }
  // label RPS berbahasa Inggris -> padanan Indonesia (dicocokkan untuk satu sel / satu potong teks PDF utuh)
  var EN_LBL = [
    [/^(Courses?|Course\s*Name|Course\s*\(MK\)|Course\s*Title)$/i, 'Mata Kuliah (MK)'], [/^(Course\s*)?Code$/i, 'Kode'], [/^(Course\s*(Cluster|Group|Family)|Group\s*Courses?)$/i, 'Rumpun MK'],
    [/^(Credits?|Credit\s*Units?|Weight\s*\(?SKS\)?|Credits?\s*\(sks\)|SKS)$/i, 'Bobot (sks)'], [/^(Date\s*(Prepared|of\s*Preparation|Compiled)|Preparation\s*Date)$/i, 'Tgl Penyusunan'],
    [/^(AUTHORI[SZ]ATION(\s*\/\s*APPROVAL)?|APPROVAL|VALIDATION)$/i, 'OTORISASI / PENGESAHAN'], [/^((RPS|SLP|Course\s*Plan)\s*Developer|Lecturer\s*Developer|Developer)$/i, 'Dosen Pengembang RPS'],
    [/^(Course\s*Cluster\s*Coordinator|Course\s*Group\s*Coordinator)$/i, 'Koordinator RMK'], [/^(Head\s*of\s*(the\s*)?(Study\s*)?Program(me)?|Study\s*Program(me)?\s*(Head|Coordinator))$/i, 'Ka Prodi'],
    [/^Signature(\s*(&|and)\s*Full\s*Name)?$/i, 'Tanda tangan & Nama Terang'],
    [/^Program(me)?\s*Learning\s*Outcomes?\b.*$/i, 'Capaian Pembelajaran (CPL-PRODI) yang dibebankan pada MK'], [/^CPL\s*Description$/i, 'Deskripsi CPL'],
    [/^Course\s*Learning\s*Outcomes?\b.*$/i, 'Capaian Pembelajaran Mata Kuliah (CPMK)'], [/^Description$/i, 'Deskripsi'],
    [/^(CPL\s*-?\s*CPMK\s*(Map|Mapping|Matrix))$/i, 'Peta CPL - CPMK'], [/^(CPMK\s*-?\s*Sub\s*CPMK\s*(Map|Mapping|Matrix))$/i, 'Peta CPMK - Sub CPMK'], [/^Total\s*Weight\s*\(%\)$/i, 'Total Bobot (%)'],
    [/^(References?|Bibliography|Literature)$/i, 'Pustaka'], [/^Additional\s*Information$/i, 'Informasi Tambahan'],
    [/^((Teaching|Course)\s*)?Lecturers?(\s*\(s\))?$|^Lecturer\(s\)$|^Teaching\s*Team$/i, 'Dosen Pengampu'], [/^Prerequisite(\s*Courses?)?(\(s\))?$|^Prerequisites$/i, 'Mata Kuliah Syarat'],
    [/^Weekly\s*(Learning\s*)?Plan$/i, 'Rencana Pembelajaran Mingguan'], [/^(Week(\s*(No\.?|-|#))?|Meeting(\s*-?\s*to)?|Session)$/i, 'Mg Ke-'],
    [/^(Final\s*Abilit(y|ies)|Expected\s*Final\s*Abilit(y|ies)|Learning\s*Objectives?)(\s*\(Sub[\s-]*CPMK\))?$/i, 'Kemampuan Akhir (Sub-CPMK)'], [/^Indicators?$/i, 'Indikator'],
    [/^Criteria,?$/i, 'Kriteria,'], [/^Technique\s*&?$/i, 'Teknik &'], [/^Form$/i, 'Bentuk'], [/^(Assessment|Evaluation|Valuation)$/i, 'Penilaian'], [/^Materials?\s*&?$/i, 'Materi &'],
    [/^(Learning\s*Materials?|Study\s*Materials?)$/i, 'Materi Pembelajaran'], [/^(Weight|Weight\s*\(%\)|Assessment\s*Weight(\s*\(%\))?)$/i, 'Bobot (%)'],
    [/^Assignments?$/i, 'Tugas'], [/^(Mid[\s-]*(term|semester)(\s*Exam(ination)?)?)$/i, 'UTS'], [/^(Final(\s*Semester)?\s*Exam(ination)?|End[\s-]*of[\s-]*Semester\s*Exam(ination)?)$/i, 'UAS']
  ];
  function parseRps(d) {
    // ejaan "CP MK 1" / "CP-MK 1" disamakan menjadi "CPMK 1"; RPS berbahasa Inggris (PLO/CLO, label Inggris) disetarakan ke istilah Indonesia
    var fixCP = function (s) { return typeof s === 'string' ? s.replace(/\bCP[ \t\-\u2013]+MK\b/gi, 'CPMK').replace(/\bSub[ \t\-\u2013]*CLOs?\b/gi, 'Sub CPMK').replace(/\bCLOs?\b/g, 'CPMK').replace(/\bPLOs?\b/g, 'CPL') : s; };
    var fixCell = function (s) { if (typeof s !== 'string') return s; s = fixCP(s); var t = s.trim().replace(/\s*:$/, ''); if (!t || t.length > 80) return s; for (var z = 0; z < EN_LBL.length; z++) if (EN_LBL[z][0].test(t)) return EN_LBL[z][1]; return s; };
    (d.rows || []).forEach(function (r) { for (var z = 0; z < r.length; z++) r[z] = fixCell(r[z]); if (r.raw) for (z = 0; z < r.raw.length; z++) r.raw[z] = fixCell(r.raw[z]); });
    (d.lines || []).forEach(function (l) { l.its.forEach(function (t) { var s2 = fixCell(t.s); if (s2 !== t.s) t.s = s2; }); });
    if (d.text) d.text = fixCP(d.text);
    var rows = d.rows, text = d.text, mk = {}, cpl = [], cpmk = [], items = [], cplSeen = {}, cpmkByN = {};
    // identitas
    for (var i = 0; i < rows.length - 1; i++) {
      var h = rows[i].join(' | ');
      if (/(mata\s*kuliah|course|nama\s*mk)/i.test(h) && /(kode|code)/i.test(h) && /(sks|bobot|weight|credit)/i.test(h)) {
        var v = rows[i + 1].filter(Boolean);
        mk.nama = v[0];
        var ki = -1; for (var k = 1; k < v.length; k++) if (/^[A-Z0-9.\-]{5,}$/i.test(v[k].replace(/\s/g, '')) && /\d{3,}/.test(v[k])) { ki = k; break; }
        if (ki > 0) mk.kode = v[ki];
        for (k = Math.max(1, ki + 1); k < v.length; k++) { var mm = /^(\d+)\s*(sks)?\b/i.exec(v[k]); if (mm && !/=/.test(v[k]) && +mm[1] <= 8) { mk.sks = mm[1]; var sk = k; break; } }
        for (k = (sk || 1) + 1; k < v.length; k++) { var x = v[k].trim(); if (/=/.test(x)) continue; if (ROM[x.toUpperCase()]) { mk.semester = ROM[x.toUpperCase()]; break; } if (/^\d$/.test(x)) { mk.semester = +x; break; } }
        break;
      }
    }
    // cadangan: baris berbentuk "Label | : | isi" atau "Label : isi"
    var LBL = [['nama', /^(nama\s*)?(mata\s*kuliah|mk)(\s*\(mk\))?$|^course(\s*name)?$|^nama\s*mk$/i], ['kode', /^kode(\s*(mata\s*kuliah|mk))?$|^(course\s*)?code$/i], ['semester', /^semester$/i], ['sks', /^(bobot\s*)?\(?(sks|kredit|credits?)\)?$/i], ['dosen', /^(nama\s*)?dosen(\s*pengampu)?$|^pengampu$|^lecturers?$/i]];
    rows.forEach(function (r) {
      var cells = r.map(function (x) { return (x || '').trim(); });
      for (var c = 0; c < cells.length; c++) {
        var lab = cells[c], val = '';
        var m2 = /^([^:]{2,40}?)\s*:\s*(.+)$/s.exec(lab);
        if (m2) { lab = m2[1].trim(); val = m2[2].trim(); }
        else { for (var q = c + 1; q < cells.length; q++) { if (!cells[q] || cells[q] === ':') continue; val = cells[q].replace(/^:\s*/, ''); break; } }
        lab = lab.replace(/[\s:]+$/, '');
        LBL.forEach(function (L) {
          if (mk[L[0]] || !val || !L[1].test(lab)) return;
          if (val.length < 40 && /^(kode|rumpun|bobot|semester|tgl|tanggal|sks|nama|mata\s*kuliah)\b/i.test(val)) return;
          if (L[0] === 'semester') { var sv = val.split(/[\s\/(]/)[0].toUpperCase(); if (ROM[sv]) mk.semester = ROM[sv]; else if (/^\d{1,2}$/.test(sv)) mk.semester = +sv; else if (/^\d{4}\/\d{4}/.test(val)) { mk.periode = val.trim(); if (!mk.ta) mk.ta = val.trim(); } }
          else if (L[0] === 'sks') { var n = /(\d+)/.exec(val); if (n && +n[1] <= 8) mk.sks = n[1]; }
          else if (L[0] === 'dosen') { var dn2 = namaDosen(val); if (dn2) { mk.dosen = dn2; mk._dp = 2; } }
          else if (val.length < 150) mk[L[0]] = val;
        });
      }
    });
    if (d.lines) { var pid = pdfIdent(d.lines); Object.keys(pid).forEach(function (k) { mk[k] = pid[k]; }); }
    if (!mk.sks) { var ms = /(\d)\s*sks/i.exec(text); if (ms) mk.sks = ms[1]; }
    var mf = /FAKULTAS\s+([A-Za-z][A-Za-z &]+?)(?=\s*(?:\||\n|PROGRAM|JURUSAN|$))/i.exec(text) || /FACULTY OF ([A-Z][A-Z &]+?)(?=\s+(?:[A-Z]+\s+)?(?:STUDY|PROGRAM|\||\n|$))/.exec(text);
    if (mf) mk.fakultas = 'Fakultas ' + titleCase(mf[1]).replace(/\bDan\b/g, 'dan');
    var mp = /PROGRAM\s+STUDI\s+(?:S1\s+|SARJANA\s+)?([A-Za-z][A-Za-z &]+?)(?=\s*(?:\||\n|KODE|No\.|Kode|FAKULTAS|$))/i.exec(text);
    if (mp) mk.prodi = titleCase(mp[1]); else { mp = /([A-Z][A-Z ]+?)\s+STUDY\s+PROGRAM/.exec(text); if (mp) mk.prodi = titleCase(mp[1].replace(/^.*(EDUCATION|FACULTY)\s+/, '') ); }
    var priOf = function (s) { s = (s || '').trim(); return /^tim\s*(dosen|pengampu|pengajar)|team\s*teaching|teaching\s*team|lecture\s*points?\b.*team/i.test(s) ? 3 : /dosen\s*pengampu|^pengampu|lecturer/i.test(s) ? 2 : /dosen\s*pengembang|koordinator\s*mata\s*kuliah|course\s*coordinator/i.test(s) ? 1 : 0; };
    rows.forEach(function (r, ri) {
      var lab0 = (r[0] || '').trim(), pri = priOf(lab0);
      if (pri && pri > (mk._dp || 0)) {
        var cand = r.slice(1).filter(Boolean).map(function (x) { return x.replace(/^:\s*/, ''); }).filter(function (x) { return x && x !== ':'; })[0] || (rows[ri + 1] || []).filter(Boolean)[0];
        var dn = namaDosen(cand); if (dn) { mk.dosen = dn; mk._dp = pri; }
        else if (rows[ri + 1]) { var rw = r.raw || r, nx = rows[ri + 1].raw || rows[ri + 1]; if (nx.length === rw.length) { dn = namaDosen(nx[rw.indexOf(r[0])] || ''); if (dn) { mk.dosen = dn; mk._dp = pri; } } }
      }
      // tabel otorisasi: judul di satu baris (Dosen Pengampu | Koordinator | Ketua Prodi), nama di baris bawahnya pada kolom yang sama
      var rw2 = r.raw || r, nx2 = rows[ri + 1] && (rows[ri + 1].raw || rows[ri + 1]);
      if (nx2 && nx2.length === rw2.length) rw2.forEach(function (cell, ci) { if (!ci || (cell || '').trim().length > 40) return; var p2 = priOf(cell); if (!p2 || p2 <= (mk._dp || 0)) return; var dn3 = namaDosen(nx2[ci] || ''); if (dn3 && !priOf(nx2[ci])) { mk.dosen = dn3; mk._dp = p2; } });
    });
    if (d.lines) { var pdn = pdfDosen(d.lines, d.rules) || pdfOtor(d.lines); if (pdn) mk.dosen = pdn; }
    // CPL & CPMK
    var lastCm = null;
    rows.forEach(function (r) {
      for (var c = 0; c < r.length; c++) {
        var cell = r[c]; if (!cell) continue;
        var nxt = ''; for (var q = c + 1; q < r.length; q++) if (r[q]) { nxt = r[q]; break; }
        var cc = CPLRE.exec(cell);
        if (cc && cell.length < 400) {
          var cdr = cell.slice(cc[0].length).replace(/^\s*[:.]?\s*/, '').trim();
          var code = (cc[2] && /^CPL/i.test(cc[1]) ? 'CPL-' : '') + cplNorm(cc), desc = cdr.length > 20 ? cdr : nxt;
          if (!cplSeen[code] && desc && !/^CPMK/i.test(desc) && desc.replace(/[^a-z]/gi, '').length >= 8) { cplSeen[code] = 1; cpl.push({kode: code, desk: clean(desc)}); }
          return;
        }
        var sn = subNum(cell);
        if (sn) {
          var restS = cell.replace(/^\s*Sub[\s\-\u2013]*CPMK[\s\-\u2013_.]*\d+\s*[.\-]\s*\d+\s*[:.]?/i, '').trim();
          var cm = cpmkByN[sn[0]];
          if (!cm) { cm = cpmkByN[sn[0]] = {n: sn[0], kode: 'CPMK-' + sn[0], desk: '', subs: [], cpl: []}; cpmk.push(cm); }
          var sk2 = sn[0] + '.' + sn[1];
          if (!cm.subs.some(function (s) { return s.kode === sk2; }) && /capaian|learning|cp\b|^$/i.test(r[0] || '') ) cm.subs.push({kode: sk2, desk: clean(restS.length > 15 ? restS : nxt)});
          return;
        }
        var sk1 = /^\s*Sub[\s\-\u2013]*CPMK[\s\-\u2013_.]*(\d+)\s*[:.]?\s*(.*)$/is.exec(cell);
        if (sk1 && lastCm) {
          var ks = lastCm.n + '.' + sk1[1], ds = sk1[2].trim().length > 15 ? sk1[2].trim() : nxt;
          if (ds && !lastCm.subs.some(function (s) { return s.kode === ks; })) lastCm.subs.push({kode: ks, desk: clean(ds)});
          return;
        }
        var cn = cpmkNum(cell);
        if (cn != null && cell.length < 600) {
          var rest = cell.replace(/^\s*CPMK[\s\-\u2013_.]*\d+\s*[:.]?/i, '').trim();
          var d2 = rest.length > 20 ? rest : nxt;
          if (d2 && !/^(CPL|CPMK|Sub)/i.test(d2) && d2.replace(/[^a-z]/gi, '').length >= 8) {
            var c2 = cpmkByN[cn]; if (!c2) { c2 = cpmkByN[cn] = {n: cn, kode: 'CPMK-' + cn, desk: '', subs: [], cpl: []}; cpmk.push(c2); }
            if (!c2.desk) c2.desk = clean(d2); lastCm = c2;
            var refs = d2.match(/\b(?:CPL|PLO)[\s\-\u2013_.]*(?:PRODI[\s\-\u2013]*)?(?:S|P|KU|KK|PP|KS)?[\s\-\u2013_.]*\d+|\b(?:S|P|KU|KK)[\-.]?\d{1,2}\b/gi); if (refs) refs.forEach(function (x) { var k2 = cplCode(x); if (k2 && c2.cpl.indexOf(k2) < 0) c2.cpl.push(k2); });
          }
          return;
        }
      }
    });
    // format lama: S/P/KU/KK pada baris Capaian Pembelajaran
    if (!cpl.length) {
      var inCP = false;
      rows.forEach(function (r) {
        // bagian CP bisa berupa sel gabungan: baris lanjutan (Ranah Sikap/Pengetahuan/...) kolom pertamanya kosong
        var r0 = (r[0] || '').trim();
        if (/(capaian|learning\s*outcome|\bCP\b)/i.test(r0)) inCP = true; else if (r0) inCP = false;
        if (!inCP || /Mata\s*Kuliah|CPMK/i.test(r.slice(1, 2).join(' '))) return;
        r.slice(1).forEach(function (cell) {
          var parts = (cell || '').split(/(?=(?:^|\s)(?:S|P|KU|KK)\d{1,2}\s*[:.]?\s+[A-Z])/);
          parts.forEach(function (p) { var m = /^\s*((?:S|P|KU|KK)\d{1,2})\s*[:.]?\s+(.{15,})/s.exec(p); if (m && !cplSeen[m[1]]) { cplSeen[m[1]] = 1; cpl.push({kode: m[1], desk: clean(m[2])}); } });
        });
      });
    }
    if (d.lines && !cpl.length) { var oc = pdfOldCpl(d.lines); Object.keys(oc).forEach(function (k) { if (!cplSeen[k]) { cplSeen[k] = 1; cpl.push({kode: k, desk: oc[k]}); } }); }
    if (d.lines && !cpmk.length) pdfNumCpmk(d.lines).forEach(function (s, i2) { var o = {n: i2 + 1, kode: 'CPMK-' + (i2 + 1), desk: s, subs: [], cpl: []}; cpmk.push(o); cpmkByN[i2 + 1] = o; });
    // CPMK tanpa nomor (format lama): pecah kalimat dari sel CPMK
    if (!cpmk.length) {
      for (var a = 0; a < rows.length; a++) {
        if (/Capaian Pembelajaran Mata Kuliah|Course Learning Outcomes|\(CPMK\)/i.test(rows[a].join(' '))) {
          var nr = rows[a + 1] || []; var body = nr[nr.length - 1] || '';
          var sents = body.split(/(?<=[.)])\s+(?=[A-Z])|\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 25; }).slice(0, 8);
          sents.forEach(function (s, i2) { var o = {n: i2 + 1, kode: 'CPMK-' + (i2 + 1), desk: clean(s), subs: [], cpl: []}; cpmk.push(o); cpmkByN[i2 + 1] = o; });
          break;
        }
      }
    }
    cpmk.sort(function (x, y) { return x.n - y.n; });
    if (d.lines) {
      var lb = pdfLabels(d.lines);
      cpl.forEach(function (c) { if (lb[c.kode]) c.desk = lb[c.kode]; });
      cpmk.forEach(function (c) { if (lb[c.kode]) c.desk = lb[c.kode]; });
      Object.keys(lb).forEach(function (k) { var ms = /^SUB-(\d+)\.(\d+)$/.exec(k); if (ms) { var cs = cpmkByN[+ms[1]]; if (cs && !cs.subs.some(function (x) { return x.kode === ms[1] + '.' + ms[2]; })) cs.subs.push({kode: ms[1] + '.' + ms[2], desk: lb[k]}); return; } var mn = /^CPMK-(\d+)$/.exec(k); if (mn && !cpmkByN[+mn[1]]) { var o = {n: +mn[1], kode: k, desk: lb[k], subs: [], cpl: []}; cpmk.push(o); cpmkByN[o.n] = o; } else if (!mn && /^(CPL|PLO|S|P|KU|KK)/.test(k) && !cpl.some(function (c) { return c.kode === k; })) cpl.push({kode: k, desk: lb[k]}); });
      cpmk.sort(function (x, y) { return x.n - y.n; });
      // deskripsi Sub-CPMK yang terpotong: sambungkan baris lanjutan di kolom deskripsi (mis. format AIS "SUB CPMK - n").
      // Label dipasangkan berurutan dengan Sub-CPMK yang awal kalimatnya sama, sehingga Sub-CPMK berawalan sama tetap terpasang benar.
      var LN = d.lines, dipakai = [];
      LN.forEach(function (l, li) {
        if (!l.its || l.its.length < 2 || !/^\s*Sub[\s\-\u2013]*CPMK\b/i.test(l.its[0].s)) return;
        var dx = l.its[1].x, txt = l.its.slice(1).map(function (t) { return t.s; }).join(' ');
        for (var k = li + 1; k < LN.length; k++) { var n2 = LN[k]; if (n2.p !== l.p || !n2.its.length || Math.abs(n2.its[0].x - dx) > 3 || l.y - n2.y > 80) break; txt += ' ' + n2.its.map(function (t) { return t.s; }).join(' '); }
        txt = clean(txt); var awal = txt.slice(0, 40).toLowerCase(), ok = false;
        cpmk.forEach(function (c) { c.subs.forEach(function (sb) { if (ok || dipakai.indexOf(sb) >= 0 || !sb.desk) return; if (sb.desk.slice(0, 40).toLowerCase() === awal) { ok = true; dipakai.push(sb); if (txt.length > sb.desk.length) sb.desk = txt; } }); });
      });
    }
    var pm = d.lines ? pdfMatrix(d.lines, d.rules) : rowMatrix(rows);
    Object.keys(pm).forEach(function (n) { var c = cpmkByN[+n]; if (!c) return; c.cpl = Object.keys(pm[n]); c.cw = pm[n]; });
    // komponen penilaian per minggu
    var wrows = d.lines ? ((d.rules && pdfWeekR(d.lines, d.rules)) || []) : []; if (d.lines && !wrows.length) wrows = pdfWeek(d.lines); var rek = rekapBobot(text), weeks = [];
    // DOCX: kolom bobot dari baris judul ("Bobot (%)") yang jumlah selnya sama; angka di kolom Referensi bukan bobot
    var bobCol = {}; if (!wrows.length) rows.forEach(function (r0) { var r = r0.raw || r0; if (r.length < 4 || /^\s*\d/.test(r[0] || '')) return; var bi = -1; r.forEach(function (x, ci) { if (/^\s*(Bobot|Weight)\b/i.test(x || '') && !/sks/i.test(x)) bi = ci; }); if (bi > 0 && bobCol[r.length] == null) bobCol[r.length] = bi; });
    (wrows.length ? wrows : rows).forEach(function (r) {
      var c0 = (r[0] || '').trim().replace(/[\u25cf\u2022\u25aa\s]+$/, ''); var wk = /^(\d{1,2})(?:\s*[-\u2013,&]\s*(\d{1,2}))?$/.exec(c0); if (!wk) return;
      var rr = r.raw || r, last = null, bi = wrows.length ? null : bobCol[rr.length];
      if (bi != null) { var mb = /^(\d+(?:[.,]\d+)?)\s*%?$/.exec((rr[bi] || '').trim()); if (mb) last = parseFloat(mb[1].replace(',', '.')); }
      else for (var q = r.length - 1; q > 0; q--) { var t = (r[q] || '').trim(); var m = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(t) || (q === r.length - 1 ? /^(\d+(?:[.,]\d+)?)$/.exec(t) : null); if (m) { last = parseFloat(m[1].replace(',', '.')); break; } }
      if (!rek && (last == null || last <= 0 || last > 100)) return;
      var refTxt = r.slice(1, 3).join(' ');
      var refs = [];
      var subm = refTxt.match(/Sub[\s\-]*CPMK[\s\-]*([\d.;,\s&]+)/i);
      var srefs = []; // Sub-CPMK yang dinilai pada pertemuan ini (mis. "1.2"), untuk bobot Sub-CPMK
      if (subm) subm[1].split(/[;,&\s]+/).forEach(function (x) { var m2 = /^(\d+)(?:\.(\d+))?$/.exec(x.trim()); if (m2 && cpmkByN[+m2[1]] && refs.indexOf(+m2[1]) < 0) refs.push(+m2[1]); if (m2 && m2[2] && cpmkByN[+m2[1]] && srefs.indexOf(m2[1] + '.' + m2[2]) < 0) srefs.push(m2[1] + '.' + m2[2]); });
      (refTxt.replace(/Sub[\s\-]*CPMK[\s\-]*[\d.;,\s&]+/gi, '').match(/CPMK[\s\-]*(\d+)/gi) || []).forEach(function (x) { var n = +x.replace(/\D/g, ''); if (cpmkByN[n] && refs.indexOf(n) < 0) refs.push(n); });
      if (!refs.length && (r[1] || '').length > 15) {
        var IW = idfCpmk(cpmk), bestOf = function (tx) { var best = 0, bn = 0; cpmk.forEach(function (c) { var s = sim(tx, c.desk, IW) * 0.8; c.subs.forEach(function (sb) { s = Math.max(s, sim(tx, sb.desk, IW)); }); if (s > best) { best = s; bn = c.n; } }); return [best, bn, pilihSub(tx, cpmkByN[bn])]; }, pilihSub = function (tx, c) { // Sub-CPMK dalam satu CPMK: kata yang ada di semua Sub-CPMK berbobot kecil, kata pembeda (mis. Algae/Fungi) berbobot besar; skor terlalu mirip = tidak dipasangkan
        if (!c || !c.subs.length) return null; var N = c.subs.length, df = {}, T = {}; words(tx).forEach(function (w) { T[w] = 1; }); c.subs.forEach(function (sb) { var o = {}; words(sb.desk).forEach(function (w) { o[w] = 1; }); Object.keys(o).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); }); var sc = c.subs.map(function (sb) { var o = {}, sk = 0, mk = 0; words(sb.desk).forEach(function (w) { if (o[w]) return; o[w] = 1; var wt = N > 1 ? Math.log(N / df[w]) + 0.05 : 1; mk += wt; if (T[w]) sk += wt; }); return mk ? sk / mk : 0; }); var bi = 0; sc.forEach(function (v, k) { if (v > sc[bi]) bi = k; }); var dua = sc.filter(function (v, k) { return k !== bi; }).reduce(function (a, v) { return Math.max(a, v); }, 0); if (sc[bi] < 0.5 || (N > 1 && sc[bi] - dua < 0.15)) return null; var sb = c.subs[bi], m = /(\d+)\s*$/.exec(String(sb.kode || '')); return /\d+\.\d+/.test(String(sb.kode)) ? subNo(sb.kode) : m ? c.n + '.' + +m[1] : null; }, tambahSub = function (b) { if (b[2] && srefs.indexOf(b[2]) < 0) srefs.push(b[2]); };
        var parts = r[1].split(/(?:^|\s)(?:\d{1,2}\.|[\u25cf\u2022\u25aa\u00a7\uf0a7\u25a0\u2023\u2043])\s*/).filter(function (x) { return x.trim().length > 12; });
        if (parts.length > 1) parts.forEach(function (pt) { var b = bestOf(pt); if (b[0] >= 0.3) { if (refs.indexOf(b[1]) < 0) refs.push(b[1]); tambahSub(b); } });
        if (!refs.length) { var b0 = bestOf(r[1]); if (b0[0] >= 0.2) { refs.push(b0[1]); tambahSub(b0); } }
      }
      var cand = r.slice(2);
      var full = cand.filter(function (x) { return /^\s*(Tes|Non[\s-]*tes|Teknik|Bentuk)\s*:/i.test(x); })[0] || cand.filter(function (x) { return /Kriteria\s*:/i.test(x); })[0] || cand.filter(function (x) { return /(kuis|quiz|tugas|laporan|praktikum|presentasi|proyek|project|rancangan|memo|lembar|observasi|sikap|ujian|UTS|UAS|esai|makalah|seminar|kinerja)/i.test(x); })[0] || '';
      var tek = ''; for (var q = 1; q < r.length; q++) { var tt = r[q] || ''; var mt = /(Tes[^.;]*|Non[\s-]*tes[^.;]*|Kuis[^.;]*|Tugas[^.;]*|Laporan[^.;]*|Presentasi[^.;]*|Proyek[^.;]*|Praktikum[^.;]*|UTS|UAS|Ujian[^.;]*)/i.exec(tt); if (mt && q > 1) { tek = mt[1].trim().slice(0, 45); break; } }
      if (full) tek = full.split(/\.\s|Kriteria/i)[0].replace(/\s+/g, ' ').trim().slice(0, 50);
      var bk = /Teknik\s*:[^;]*;\s*Bentuk(?:\s+Penilaian)?\s*:\s*([^;]+)/i.exec(wrows.length ? (r[2] || '') : r.slice(2).join(' ')); if (bk) tek = clean(bk[1]).slice(0, 50);
      tek = tek.replace(/\s*Bentuk\s+Penilaian\s*$/i, '');
      if (/UTS|tengah semester|midterm/i.test(r.join(' '))) tek = 'UTS'; else if (/UAS|akhir semester|final/i.test(r.join(' ')) && +wk[1] >= 15) tek = tek || 'UAS';
      var ujian = /UTS|tengah semester|midterm/i.test(r.join(' ')) ? 'UTS' : /UAS|akhir semester|final/i.test(r.join(' ')) && +wk[1] >= 15 ? 'UAS' : '';
      var kriT = r.length > 3 ? (r[2] || '') : r.slice(2).join(' ');
      weeks.push({wk: c0.replace(/\s+/g, ''), n: +wk[1], ujian: ujian, refs: refs, srefs: srefs, kats: ujian ? [] : KATW.filter(function (K) { return K[1].test(kriT); }).map(function (K) { return K[0]; })});
      if (last != null && last > 0 && last <= 100) items.push({id: 'M' + c0.replace(/\s+/g, ''), minggu: c0.replace(/\s+/g, ''), label: tek || 'Penilaian', teknik: (full || r.slice(1).join(' ')).slice(0, 600), bobot: last, refs: refs, srefs: srefs});
    });
    // RPS punya tabel rekapitulasi bobot per komponen: bagi bobot komponen ke minggu yang menyebut komponen itu di kolom kriteria/teknik
    var catatan = [];
    if (rek) {
      var allN = cpmk.map(function (c) { return c.n; }), uni = function (ws) { var o = []; ws.forEach(function (w) { w.refs.forEach(function (n) { if (o.indexOf(n) < 0) o.push(n); }); }); return o.sort(function (a, b) { return a - b; }); };
      items = [];
      Object.keys(rek).forEach(function (k) {
        if (!(rek[k] > 0)) return;
        if (k === 'UTS' || k === 'UAS') {
          var wu = weeks.filter(function (w) { return w.ujian === k; })[0], src = weeks.filter(function (w) { return !w.ujian && (k === 'UTS' ? w.n < (wu ? wu.n : 8) : w.n > (weeks.filter(function (x) { return x.ujian === 'UTS'; })[0] || {n: 8}).n); });
          var rf = uni(src), sf = []; src.forEach(function (w) { (w.srefs || []).forEach(function (x) { if (sf.indexOf(x) < 0) sf.push(x); }); }); items.push({id: 'M' + (wu ? wu.wk : k), minggu: wu ? wu.wk : (k === 'UTS' ? '8' : '16'), label: k, teknik: k, bobot: rek[k], refs: rf.length ? rf : allN, srefs: rf.length ? sf : []});
          return;
        }
        var ws = weeks.filter(function (w) { return w.kats.indexOf(k) >= 0; });
        if (!ws.length) { items.push({id: 'X' + k, minggu: '-', label: k, teknik: k, bobot: rek[k], refs: allN.slice()}); catatan.push(k + ' ' + rek[k] + '% tidak disebut di rencana mingguan, sementara dipetakan ke semua CPMK'); return; }
        var b = Math.round(rek[k] / ws.length * 100) / 100;
        ws.forEach(function (w, wi) { items.push({id: 'M' + w.wk + k, minggu: w.wk, label: k, teknik: k, bobot: wi === ws.length - 1 ? Math.round((rek[k] - b * (ws.length - 1)) * 100) / 100 : b, refs: w.refs.slice(), srefs: (w.srefs || []).slice()}); });
      });
      items.sort(function (a, b) { return (parseInt(a.minggu, 10) || 99) - (parseInt(b.minggu, 10) || 99); });
    }
    delete mk._dp;
    return {mk: mk, cpl: cpl, cpmk: cpmk, items: items, rekap: rek, catatan: catatan};
  }
  // tabel rencana mingguan dari PDF: kolom ditentukan dari posisi judul kolom, baris lanjutan digabung
  function pdfWeek(lines) {
    var out = [], cols = null, cur = null, hdr = null, WK = /^(\d{1,2}(\s*[-\u2013,&]\s*\d{1,2})?|UTS|UAS)$/i;
    var HK = /^(Mg|Minggu|Pertemuan|Week|Kemampuan|tahapan|Sub[\s-]*CPMK|Capaian|Indikator|Kriteria|Teknik|Bentuk|Metode|Pengalaman|Materi|Pustaka|Referensi|Bobot|Penilaian)/i;
    function colOf(x) { var k = -1; cols.bd.forEach(function (b, i) { if (x >= b) k = i; }); return k; }
    function isBob(it) { return colOf(it.x) === cols.iBob && /^\d+(?:[.,]\d+)?\s*%?$/.test(it.s.trim()); }
    function flush() {
      if (!cur) return; var c = {};
      cur.lines.forEach(function (its) { its.forEach(function (it) { var k = colOf(it.x); if (k < 0 || k === cols.iMg) return; (c[k] = c[k] || []).push(it.s.trim()); }); });
      out.push([cur.wk, (c[cols.iSub] || []).join(' '), (c[cols.iKri] || []).join(' '), (c[cols.iBob] || []).join(' ').trim()]); cur = null;
    }
    lines.forEach(function (ln) {
      var mg = ln.its.filter(function (it) { return /^(Mg|Minggu|Pertemuan|Week)\b/i.test(it.s.trim()); })[0];
      if (mg) {
        var all = []; lines.forEach(function (l) { if (l.p === ln.p && Math.abs(l.y - ln.y) <= 30) all = all.concat(l.its.map(function (t) { return {x: t.x, w: t.w, s: t.s, y: l.y}; })); });
        var bb = all.filter(function (t) { return /^Bobot/i.test(t.s.trim()); })[0];
        if (bb) {
          flush();
          var hits = all.filter(function (t) { return HK.test(t.s.trim()); }), sub = hits.some(function (t) { return /^(Indikator|Kriteria)/i.test(t.s.trim()); });
          hits = hits.filter(function (t) { return !(sub && /^Penilaian/i.test(t.s.trim())); }).sort(function (a, b) { return a.x - b.x; });
          var xs = [], xe = []; hits.forEach(function (t) { if (!xs.length || t.x - xs[xs.length - 1] >= 15) { xs.push(t.x); xe.push(t.x + t.w); } else xe[xe.length - 1] = Math.max(xe[xe.length - 1], t.x + t.w); });
          var bd = xs.map(function (x, i) { return i ? Math.min(x - 6, (xe[i - 1] + x) / 2) : -1e9; });
          var idx = function (x) { var k = 0; xs.forEach(function (cx, i) { if (Math.abs(cx - x) < Math.abs(xs[k] - x)) k = i; }); return k; };
          var fx = function (re) { var t = hits.filter(function (i) { return re.test(i.s.trim()); })[0]; return t ? idx(t.x) : -1; };
          cols = {xs: xs, bd: bd, iMg: idx(mg.x), iSub: fx(/^(Kemampuan|tahapan|Sub[\s-]*CPMK|Capaian)/i), iKri: fx(/^(Kriteria|Teknik)/i) >= 0 ? fx(/^(Kriteria|Teknik)/i) : fx(/^Penilaian/i), iBob: idx(bb.x)};
          if (cols.iSub < 0) cols.iSub = cols.iMg + 1;
          // kolom nomor minggu sempit: isi kolom sesudahnya bisa mulai tepat setelah judul "Pertemuan-" berakhir
          if (cols.iMg + 1 < bd.length) bd[cols.iMg + 1] = Math.min(bd[cols.iMg + 1], xe[cols.iMg] + 4);
          hdr = {p: ln.p, y: Math.min.apply(null, all.map(function (t) { return t.y; }))}; return;
        }
      }
      if (!cols) return;
      if (hdr && ln.p === hdr.p && ln.y >= hdr.y) return;
      var first = ln.its[0], ft = first.s.trim().replace(/[.\u25cf\u2022\u25aa]+$/, '').trim();
      if (/^(TM\s*=|Total\s+(bobot|nilai|penilaian)|Jumlah\s+(bobot|total|nilai)|Lampiran\b|Daftar\s+(Pustaka|Referensi)|Rencana\s+Tugas|Catatan\b|PEMETAAN|Pemetaan|Peta\s+CPL|Rekapitulasi|Rekap\b)/i.test(ft)) { flush(); cols = null; return; }
      if (colOf(first.x) === cols.iMg && WK.test(ft)) {
        var nc = {wk: ft, lines: [ln.its.slice(1)]};
        // nomor minggu di tengah sel: baris di atasnya (sejak angka bobot terakhir) milik minggu baru
        if (cur && ln.its.length === 1) { var bi = []; cur.lines.forEach(function (its, i) { if (its.some(isBob)) bi.push(i); }); if (bi.length >= 2) { var cut = bi[bi.length - 1]; nc.lines = cur.lines.splice(cut).concat(nc.lines); } }
        flush(); cur = nc; return;
      }
      if (cur) cur.lines.push(ln.its);
    });
    flush();
    return out;
  }
  // ---- PDF: identitas MK dari posisi kolom di bawah judul tabel (Mata Kuliah | Kode | ... | SKS | Semester)
  function pdfIdent(lines) {
    var mk = {};
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i], tx0 = ln.its.map(function (t) { return t.s; }).join(' | ');
      if (!(/mata\s*kuliah|course/i.test(tx0) && /kode|code/i.test(tx0))) continue;
      // baris judul yang terpecah (mis. "Bobot" di atas, "(SKS)" di bawah) ikut dihitung sebagai judul
      var hl = []; for (var j0 = Math.max(0, i - 3); j0 < Math.min(lines.length, i + 4); j0++) if (j0 !== i && lines[j0].p === ln.p && Math.abs(lines[j0].y - ln.y) <= 10) hl.push(j0);
      var tx = [tx0].concat(hl.map(function (k) { return lines[k].its.map(function (t) { return t.s; }).join(' | '); })).join(' | ');
      if (!/sks|bobot|credit/i.test(tx)) continue;
      var hs = []; ln.its.forEach(function (t) { var pv = hs[hs.length - 1], gap = pv ? t.x - (pv.x + pv.w) : 1e9; if (pv && (gap < 8 || (gap < 20 && /^(kode|nama|code)$/i.test(pv.s.trim()) && /^(mata\s*kuliah|mk|course)/i.test(t.s.trim())))) { pv.s += ' ' + t.s; pv.w = t.x + t.w - pv.x; } else hs.push({x: t.x, w: t.w, s: t.s}); });
      hl.forEach(function (k) { lines[k].its.forEach(function (t) { var o = hs.filter(function (h) { return t.x < h.x + h.w && t.x + t.w > h.x; })[0]; if (o) { o.s = lines[k].y > ln.y ? t.s + ' ' + o.s : o.s + ' ' + t.s; var x2 = Math.max(o.x + o.w, t.x + t.w); o.x = Math.min(o.x, t.x); o.w = x2 - o.x; } else hs.push({x: t.x, w: t.w, s: t.s}); }); });
      hs.sort(function (a, b) { return a.x - b.x; });
      hs.forEach(function (h) { h.c = h.x + h.w / 2; h.v = []; });
      for (var j = i + 1; j < lines.length; j++) {
        if (hl.indexOf(j) >= 0) continue;
        var l2 = lines[j]; if (l2.p !== ln.p || ln.y - l2.y > 70) break;
        if (/pengembang|otorisasi|pengesahan|koordinator|dosen|capaian/i.test(l2.its.map(function (t) { return t.s; }).join(' '))) break;
        l2.its.forEach(function (t) { var c = t.x + t.w / 2, best = null, bd = 1e9; hs.forEach(function (h) { var dd = Math.abs(h.c - c); if (dd < bd) { bd = dd; best = h; } }); if (best) best.v.push(t.s.trim()); });
      }
      hs.forEach(function (h) {
        var v = h.v.join(' ').replace(/\s+/g, ' ').trim(); if (!v) return;
        if (/^(kode|code)\b/i.test(h.s.trim()) && !/dokumen/i.test(h.s)) { if (/\d{3,}/.test(v)) mk.kode = v.replace(/\s+/g, ''); }
        else if (/mata\s*kuliah|course|nama/i.test(h.s) && !/rumpun|rumpen|syarat/i.test(h.s)) mk.nama = v;
        else if (/sks|bobot|credit/i.test(h.s)) {
          // total berdiri sendiri ("3 sks") diutamakan; rincian "T = 2 sks; P = 1 sks" dijumlahkan hanya bila total tidak ada
          var t = 0, tot = 0, re = /(\d+)\s*\)?\s*(sks|kredit|credits?)/gi, m;
          while ((m = re.exec(v))) { if (/[A-Za-z]\s*[=:]\s*$/.test(v.slice(0, m.index))) t += +m[1]; else if (!tot) tot = +m[1]; }
          t = tot || t; if (!t) { (v.match(/\b\d\b/g) || []).slice(0, 3).forEach(function (x) { t += +x; }); } if (t && t <= 12) mk.sks = String(t);
        }
        else if (/semester/i.test(h.s)) { var tk = v.split(/[\s;,\/()]+/).filter(Boolean); for (var q = 0; q < tk.length; q++) { var sv = tk[q].toUpperCase(), nx = (tk[q + 1] || '').toLowerCase(); if (/^(sks|kredit|credits?)$/.test(nx) || (q && /[=:]$/.test(tk[q - 1]))) continue; if (ROM[sv]) { mk.semester = ROM[sv]; break; } if (/^\d{1,2}$/.test(sv)) { mk.semester = +sv; break; } } }
      });
      break;
    }
    return mk;
  }
  // ---- PDF: kalimat CPL/CPMK. Label bisa di tengah sel (kalimat di atas & bawah label) atau sejajar baris pertama.
  var LBRE = /^(Sub[\s\-\u2013]*CPMK[\s\-\u2013_.]*\d+\s*[.\-]\s*\d+|CPMK[\s\-\u2013_.]*\d+|(?:CPL|PLO)[\s\-\u2013_.]*(?:PRODI[\s\-\u2013]*)?(?:S|P|KU|KK|PP|KS)?[\s\-\u2013_.]*\d+)\s*[:.]?$/i;
  // PDF: label "Dosen Pengampu" (bisa terpecah dua baris: "Dosen" / "Pengampu"), nama di kolom kanan sampai label berikutnya
  function pdfDosen(lines, R) {
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], t = l.its[0]; if (!t) continue; var s = t.s.trim();
      var one = /^(Nama\s+)?Dosen\s+Pengampu\s*:?$/i.test(s) || /^Lecturers?\s*:?$/i.test(s);
      var two = /^Dosen\s*:?$/i.test(s) && lines.slice(i + 1, i + 4).some(function (q) { return q.p === l.p && q.its[0] && Math.abs(q.its[0].x - t.x) < 4 && /^Pengampu/i.test(q.its[0].s.trim()); });
      if (!one && !two) continue;
      var yEnd = -1e9, yTop = l.y + 14;
      for (var k0 = i - 1; k0 >= 0; k0--) { var q0 = lines[k0]; if (q0.p !== l.p) break; var g0 = q0.its[0]; if (g0 && Math.abs(g0.x - t.x) < 4) { yTop = Math.min(yTop, q0.y - 3); break; } }
      for (var k = i + 1; k < lines.length; k++) { var q = lines[k]; if (q.p !== l.p) break; var f0 = q.its[0]; if (f0 && Math.abs(f0.x - t.x) < 4 && !/^Pengampu/i.test(f0.s.trim())) { yEnd = q.y; break; } }
      // batas sel dari garis tabel (bila ada): garis horizontal terdekat di atas label dan di bawah baris label terakhir
      var lastL = l; for (var k1 = i + 1; k1 < Math.min(lines.length, i + 4); k1++) { var q1 = lines[k1]; if (q1.p === l.p && q1.its[0] && Math.abs(q1.its[0].x - t.x) < 4 && /^Pengampu/i.test(q1.its[0].s.trim())) lastL = q1; }
      var rr = R && R[l.p], hs = rr ? rr.H.filter(function (h) { return h.x1 - 2 <= t.x && h.x2 + 2 >= t.x + t.w; }).map(function (h) { return h.y; }) : [];
      var up = hs.filter(function (y) { return y > l.y; }), dn0 = hs.filter(function (y) { return y < lastL.y; });
      if (up.length && dn0.length) { yTop = Math.min.apply(null, up) - 1; yEnd = Math.max.apply(null, dn0) - 1; }
      var parts = [];
      lines.forEach(function (q) { if (q.p !== l.p || q.y > yTop || q.y <= yEnd + 2) return; q.its.forEach(function (it) { if (it.x > t.x + t.w + 8 && !/^Pengampu\b/i.test(it.s.trim()) && !/https?:|www\./i.test(it.s)) parts.push(it.s.trim()); }); });
      // tim dosen yang berlanjut ke baris tabel berikutnya (kolom label kosong, isinya nama bergelar)
      var GELAR = /(^|[\s,])(Dr|Drs|Prof|Ir|S\.\s?(Pd|Si|Kom|T|Sos|Kep|KM)|M\.\s?(Pd|Si|Sc|Kes|Kom|T|Ed|Hum)|Ph\.?\s?D)\b/;
      if (parts.length) { var after = 0; for (var k2 = i + 1; k2 < lines.length && after < 8; k2++) { var q2 = lines[k2]; if (q2.p !== l.p) { if (q2.p !== l.p + 1) break; } else if (q2.y > yEnd + 2) continue; after++;
        if (q2.its.some(function (it) { return it.x < t.x + t.w + 8; })) break;
        var tx2 = q2.its.map(function (it) { return it.s.trim(); }).join(' '); if (!GELAR.test(tx2) || /https?:|www\./i.test(tx2)) break; parts.push(tx2); } }
      var numbered = parts.some(function (x) { return /^\d+\.\s/.test(x); });
      var dn = namaDosen(parts.join(numbered ? ' ' : '\n')); if (dn) return dn;
    }
    return '';
  }
  // ---- PDF: tabel otorisasi berjudul kolom (Koordinator Mata Kuliah | TIM Pengampu | Koordinator Prodi), nama di bawah judul;
  // dosen = koordinator mata kuliah + seluruh tim pengampu (koordinator prodi tidak ikut)
  function pdfOtor(lines) {
    var HD = /^(TIM\s*(Pengampu|Dosen|Pengajar)|Team\b|Teaching\s*Team|Lecture\s*Points?|Lecturers?\b|Course\s*Coordinator|Dosen\s*Pengampu|Koordinator\s*(Mata\s*Kuliah|MK|RMK)|Koordinator\s*Program|Ka\.?\s*Prodi|Ketua\s*(Program|Prodi|Jurusan)|Dosen\s*Pengembang)/i;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i]; if (!ln.its.some(function (t) { return /^TIM\s*(Pengampu|Dosen|Pengajar)|^Team\b|Team\s*Teaching|Teaching\s*Team/i.test(t.s.trim()); })) continue;
      var hs = []; lines.forEach(function (l) { if (l.p === ln.p && Math.abs(l.y - ln.y) <= 8) l.its.forEach(function (t) { if (HD.test(t.s.trim())) hs.push({x: t.x, w: t.w, s: t.s.trim(), v: []}); }); });
      if (hs.length < 2) continue;
      hs.sort(function (a, b) { return a.x - b.x; });
      var bd = hs.map(function (h, k) { return k ? (hs[k - 1].x + hs[k - 1].w + h.x) / 2 : h.x - 60; });
      var yTop = Math.min.apply(null, lines.filter(function (l) { return l.p === ln.p && Math.abs(l.y - ln.y) <= 8; }).map(function (l) { return l.y; }));
      lines.forEach(function (l) {
        if (l.p !== ln.p || l.y >= yTop - 1 || yTop - l.y > 130) return;
        l.its.forEach(function (t) { var c = t.x + Math.min(t.w, 60) / 2, k = -1; bd.forEach(function (b, q) { if (c >= b) k = q; }); if (k >= 0) hs[k].v.push({y: l.y, s: t.s.trim()}); });
      });
      // berhenti di baris judul bagian berikutnya (Capaian Pembelajaran ...)
      var stop = -1e9; lines.forEach(function (l) { if (l.p === ln.p && l.y < yTop && l.its.some(function (t) { return /^Capaian|^Learning\s*Outcome|^CPL/i.test(t.s.trim()); })) stop = Math.max(stop, l.y); });
      var nm = [];
      hs.filter(function (h) { return !/Program|Prodi|Jurusan|Head|Ketua/i.test(h.s); }).forEach(function (h) {
        var byY = {}; h.v.forEach(function (v) { if (v.y <= stop + 1) return; (byY[v.y] = byY[v.y] || []).push(v.s); });
        var ys = Object.keys(byY).map(Number).sort(function (a, b) { return b - a; }), txt = [];
        ys.forEach(function (y, q) { var s2 = byY[y].join(' '); if (q && /^\d+\.\s|^\d+\.$/.test(s2)) txt.push('\n' + s2); else if (q && ys[q - 1] - y > 16) txt.push('\n' + s2); else txt.push(s2); });
        var dn = namaDosen(txt.join(' ').replace(/(^|\n)\s*\d+\.\s*/g, '$1').replace(/ \n/g, '\n'));
        if (dn) dn.split('; ').forEach(function (x) { if (nm.indexOf(x) < 0) nm.push(x); });
      });
      if (nm.length) return nm.join('; ');
    }
    return '';
  }
  // ---- PDF format lama: bagian CPL berisi "Ranah Sikap | S2 | kalimat", kode berdiri sendiri di kolomnya
  function pdfOldCpl(lines) {
    var a = -1, b = lines.length;
    for (var i = 0; i < lines.length; i++) { var t = lines[i].its.map(function (x) { return x.s; }).join(' '); if (a < 0 && /Capaian\s+Pembelajaran\s+Lulusan|CPL[\s\-]*PRODI/i.test(t)) a = i; else if (a >= 0 && /Capaian\s+Pembelajaran\s+Mata\s*Kuliah|\(CPMK\)/i.test(t)) { b = i; break; } }
    if (a < 0) return {};
    var out = pdfLabels(lines.slice(a + 1, b), /^(S|P|KU|KK)\s?-?\d{1,2}$/);
    // urutkan sesuai kemunculan di RPS
    var o2 = {}; lines.slice(a + 1, b).forEach(function (l) { l.its.forEach(function (t) { var k = cplCode(t.s.trim()); if (k && out[k] && !o2[k]) o2[k] = out[k]; }); });
    return o2;
  }
  // ---- PDF format lama: CPMK berupa daftar "1. Mampu ...", "2. Mampu ..." di bawah judul Capaian Pembelajaran Mata Kuliah
  function pdfNumCpmk(lines) {
    var h = -1; for (var i = 0; i < lines.length; i++) if (/Capaian\s+Pembelajaran\s+Mata\s*Kuliah|\(CPMK\)|Course\s+Learning\s+Outcomes?/i.test(lines[i].its.map(function (x) { return x.s; }).join(' '))) { h = i; break; }
    if (h < 0) return [];
    var out = [], nx = null, tx = null;
    for (var k = h + 1; k < lines.length && k < h + 60; k++) {
      var l = lines[k], f = l.its[0]; if (!f) continue;
      if (/^(Fakultas|Universitas|Halaman|Page)\b/i.test(f.s.trim()) && l.its.length === 1 && out.length && f.x > tx + 100) continue;
      var m = /^(\d{1,2})[.)]\s*(.*)$/.exec(f.s.trim());
      if (m && (nx == null || Math.abs(f.x - nx) < 6) && +m[1] === out.length + 1) {
        nx = f.x; var rest = (m[2] ? [m[2]] : []).concat(l.its.slice(1).map(function (t) { return t.s; }));
        if (tx == null) tx = l.its[1] ? l.its[1].x : f.x + 15;
        out.push(rest.join(' ')); continue;
      }
      if (nx == null) { if (k > h + 3) break; continue; }
      if (l.its.some(function (t) { return t.x < nx - 5; }) || /^\d{1,2}[.)]/.test(f.s.trim())) break;
      out[out.length - 1] += ' ' + l.its.map(function (t) { return t.s; }).join(' ');
    }
    out = out.map(clean).filter(function (s) { return s.replace(/[^a-z]/gi, '').length >= 12; });
    return out.length >= 2 ? out : [];
  }
  function labKode(s) { s = s.trim(); var sb = /^Sub[\s\-\u2013]*CPMK[\s\-\u2013_.]*(\d+)\s*[.\-]\s*(\d+)/i.exec(s); if (sb) return 'SUB-' + (+sb[1]) + '.' + (+sb[2]); var m = /^CPMK[\s\-\u2013_.]*(\d+)/i.exec(s); return m ? 'CPMK-' + (+m[1]) : cplCode(s); }
  function pdfLabels(lines, RE) {
    RE = RE || LBRE; var out = {}, pages = {};
    lines.forEach(function (l) { (pages[l.p] = pages[l.p] || []).push(l); });
    Object.keys(pages).forEach(function (p) {
      var L = pages[p], labs = [];
      L.forEach(function (l, li) { var it = l.its.filter(function (t) { return RE.test(t.s.trim()); })[0]; if (it) labs.push({li: li, y: l.y, it: it, k: labKode(it.s)}); });
      var groups = [];
      labs.forEach(function (a) { var g = groups.filter(function (g) { return Math.abs(g.x - a.it.x) < 15; })[0]; if (!g) { g = {x: a.it.x, labs: []}; groups.push(g); } g.labs.push(a); });
      groups.forEach(function (g) {
        var right = Math.max.apply(null, g.labs.map(function (a) { return a.it.x + a.it.w; })), tx = 1e9;
        g.labs.forEach(function (a) { [a.li - 1, a.li, a.li + 1].forEach(function (k) { if (L[k]) L[k].its.forEach(function (t) { if (t.x > right + 2 && t.x < tx) tx = t.x; }); }); });
        if (tx === 1e9) return;
        var isLab = {}; g.labs.forEach(function (a) { isLab[a.li] = a; a.own = L[a.li].its.filter(function (t) { return t.x >= tx - 3; }); a.has = a.own.length > 0; a.txt = []; if (a.has) a.txt.push({y: a.y, s: a.own.map(function (t) { return t.s; }).join(' ')}); });
        var orphan = function (l) { return l.its.length && l.its.every(function (t) { return t.x >= tx - 3; }); };
        var wall = L.map(function (l, li) { return !isLab[li] && l.its.some(function (t) { return t.x >= g.x - 30 && t.x < tx - 3; }); });
        var clear = function (i1, i2) { for (var q = Math.min(i1, i2) + 1; q < Math.max(i1, i2); q++) if (wall[q]) return false; return true; };
        var lo = g.labs[0].li, hi = g.labs[g.labs.length - 1].li, a0 = lo, b0 = hi;
        // format lama: baris yang hanya berisi label kolom kiri (Ranah / Keterampilan / Khusus) dilompati
        var left = function (l) { return RE !== LBRE && l.its.length && l.its.every(function (t) { return t.x < g.x - 30; }); };
        var ok = function (k, k2) { return orphan(L[k]) || (left(L[k]) && L[k2] && orphan(L[k2]) && Math.abs(L[k].y - L[k2].y) <= 18); };
        while (a0 - 1 >= 0 && ok(a0 - 1, a0 - 2) && L[a0 - 1].y - L[a0].y <= 18 && !isLab[a0 - 1]) a0--;
        while (b0 + 1 < L.length && ok(b0 + 1, b0 + 2) && L[b0].y - L[b0 + 1].y <= 18 && !isLab[b0 + 1]) b0++;
        for (var k = a0; k <= b0; k++) {
          if (isLab[k] || !orphan(L[k])) continue;
          var y = L[k].y, up = null, dn = null;
          g.labs.forEach(function (a) { if (a.y > y && (!up || a.y < up.y)) up = a; if (a.y < y && (!dn || a.y > dn.y)) dn = a; });
          var cands = []; if (up && clear(up.li, k)) cands.push(up); if (dn && !dn.has && clear(dn.li, k)) cands.push(dn);
          if (!cands.length) continue;
          var best = cands.sort(function (a, b) { return Math.abs(a.y - y) - Math.abs(b.y - y); })[0];
          best.txt.push({y: y, s: L[k].its.map(function (t) { return t.s; }).join(' ')});
        }
        g.labs.forEach(function (a) { var s = clean(a.txt.sort(function (x, z) { return z.y - x.y; }).map(function (x) { return x.s; }).join(' ')); if (s.replace(/[^a-z]/gi, '').length >= 12 && !/^(CPL|CPMK|PLO)\s*-?\s*\d/i.test(s) && !out[a.k]) out[a.k] = s; });
      });
    });
    return out;
  }
  // ---- peta CPMK-CPL (centang atau angka bobot), dari PDF (posisi) atau DOCX (sel tabel)
  var MARK = /^([\u2713\u2714\u221a\u2611\u2612vVxX\u25cf\u2022]|\d+(?:[.,]\d+)?%?)$/;
  function markW(s) { var n = parseFloat(s.replace(',', '.')); return isNaN(n) ? 1 : n; }
  function isCplOnly(s) { s = (s || '').trim(); return !!s && !!CPLRE.exec(s) && s.replace(CPLRE, '').trim() === ''; }
  function addMap(map, n, k, s) { var w = markW(s); if (!(w > 0)) return; var o = map[n] = map[n] || {}; if (/\d/.test(s) || o[k] == null) o[k] = /\d/.test(s) ? w : 1; }
  function pdfMatrix(lines, R) {
    var map = {};
    lines.forEach(function (ln, i) {
      var f0 = -1; ln.its.forEach(function (t, ti) { if (f0 < 0 && isCplOnly(t.s)) f0 = ti; }); if (f0 < 0 || f0 > 3) return;
      var hc = ln.its.slice(f0);
      if (!hc.length || !hc.every(function (t) { return isCplOnly(t.s); })) return;
      var cols = hc.map(function (t) { return {k: cplCode(t.s.trim()), c: t.x + t.w / 2}; });
      var labs = [], last = i;
      for (var j = i + 1; j < lines.length; j++) {
        // matriks boleh berlanjut ke halaman berikutnya (judul kolom di halaman sebelumnya)
        var l = lines[j]; if (l.p > ln.p + 1 || (l.p === ln.p && ln.y - l.y > 260) || j - i > 40) break;
        var cm = l.its.filter(function (t) { return /^CPMK[\s\-\u2013_.]*\d+$/i.test(t.s.trim()); })[0];
        if (cm) { labs.push({n: +cm.s.replace(/\D/g, ''), y: l.y, p: l.p, x: cm.x + cm.w}); last = j; continue; }
        if (l.p !== ln.p && !labs.length) continue;
        if (!l.its.every(function (t) { return MARK.test(t.s.trim()); })) break;
      }
      if (!labs.length) return;
      for (j = i + 1; j <= Math.min(last + 2, lines.length - 1); j++) if (lines[j].its.every(function (t) { return MARK.test(t.s.trim()) || /^CPMK[\s\-\u2013_.]*\d+$/i.test(t.s.trim()); })) lines[j].its.forEach(function (t) {
        var s = t.s.trim(); if (!MARK.test(s)) return;
        var c = t.x + t.w / 2, col = cols.filter(function (q) { return Math.abs(q.c - c) < 32; }).sort(function (a, b) { return Math.abs(a.c - c) - Math.abs(b.c - c); })[0]; if (!col) return;
        var lb = labs.filter(function (a) { return a.p === lines[j].p; }).sort(function (a, b) { return Math.abs(a.y - lines[j].y) - Math.abs(b.y - lines[j].y); })[0]; if (!lb || Math.abs(lb.y - lines[j].y) > 14 || t.x < lb.x) return;
        addMap(map, lb.n, col.k, s);
      });
      // sel yang hanya diwarnai (tanpa centang): warnanya beda dari warna sel label CPMK
      var fAt = function (p, x, y) { var F = (R && R[p] && R[p].F) || []; var hit = F.filter(function (r) { return x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2 && r.x2 - r.x1 < 160 && r.y2 - r.y1 < 70; }); return hit.length ? hit[hit.length - 1].c : ''; };
      labs.forEach(function (lb) { var lc = fAt(lb.p, lb.x - 3, lb.y + 3); cols.forEach(function (col) { if (map[lb.n] && map[lb.n][col.k] != null) return; var cc = fAt(lb.p, col.c, lb.y + 3) || fAt(lb.p, col.c, lb.y + 6) || fAt(lb.p, col.c, lb.y); if (cc && cc !== lc) addMap(map, lb.n, col.k, '\u2713'); }); });
    });
    return map;
  }
  function rowMatrix(rows) {
    var map = {};
    rows.forEach(function (r, i) {
      var raw = r.raw; if (!raw) return;
      var ks = raw.map(function (x) { return isCplOnly(x) ? cplCode(x.trim()) : null; });
      var nk = ks.filter(Boolean).length, lead = (raw[0] || '').trim();
      var other = raw.filter(function (x, ci) { return x && x.trim() && !ks[ci] && !(ci === 0 && /^(CP\s*-?\s*MK|Kode(\s*CPMK)?|CPL\s*[\/\\-]\s*CPMK|CPMK\s*[\/\\-]\s*CPL)$/i.test(lead)); }).length;
      if (!nk || other) return;
      for (var j = i + 1; j < rows.length && j < i + 40; j++) {
        var rr = rows[j].raw; if (!rr) break;
        var lab = rr.map(function (x) { return (x || '').trim(); }).filter(Boolean)[0] || '', cm = /^CPMK[\s\-\u2013_.]*(\d+)$/i.exec(lab); if (!cm) break;
        var off = rr.length - raw.length;
        var fl = rr.fill || [], lf = fl[rr.indexOf(rr.filter(function (x) { return (x || '').trim(); })[0])] || '';
        ks.forEach(function (k, ci) { if (!k) return; var v = (rr[ci + off] || '').trim(); if (v && MARK.test(v)) addMap(map, +cm[1], k, v); else if (!v && fl[ci + off] && fl[ci + off] !== lf && fl[ci + off] !== (raw.fill || [])[ci]) addMap(map, +cm[1], k, '\u2713'); });
      }
    });
    return map;
  }
  // ---- rekapitulasi bobot penilaian per komponen (Tugas 20%, Praktikum 15%, ...)
  function rekapBobot(text) {
    var i = text.search(/Rekap(?:itulasi)?\s+(?:Bobot\s+)?Penilaian|Komposisi\s+(?:Nilai|Penilaian)|Persentase\s+Penilaian/i); if (i < 0) return null;
    var seg = text.slice(i, i + 700), e = seg.search(/Jumlah|Total/i); if (e > 0) seg = seg.slice(0, e);
    var NM = {penugasan: 'Tugas', tugas: 'Tugas', praktikum: 'Praktikum', proyek: 'Proyek', project: 'Proyek', uts: 'UTS', uas: 'UAS', afektif: 'Afektif', sikap: 'Afektif', kuis: 'Kuis', quiz: 'Kuis'};
    var o = {}, re = /\b(Penugasan|Tugas|Praktikum|Proyek|Project|UTS|UAS|Afektif|Sikap|Kuis|Quiz)\b[^%\d]{0,30}?(\d+(?:[.,]\d+)?)\s*%/gi, m, t = 0;
    while ((m = re.exec(seg))) { var k = NM[m[1].toLowerCase()], v = parseFloat(m[2].replace(',', '.')); if (o[k] == null) { o[k] = v; t += v; } }
    return t >= 95 && t <= 105 ? o : null;
  }
  var KATW = [['Afektif', /afektif|keaktifan|sikap/i], ['Tugas', /penugasan|\btugas/i], ['Proyek', /proyek|project/i], ['Praktikum', /praktikum/i], ['Kuis', /kuis|quiz/i]];
  function clean(s) { return String(s || '').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim(); }
  function titleCase(s) { return s.toLowerCase().replace(/\s+/g, ' ').trim().replace(/\b(ipa|ips|pgsd|paud|pgpaud|pjkr|tik|ppkn)\b/g, function (x) { return x.toUpperCase(); }).replace(/(^|\s)([a-z])/g, function (a, b, c) { return b + c.toUpperCase(); }).replace(/\bIpa\b/, 'IPA'); }

  // semester = selisih tahun periode kuliah dan angkatan; periode dari nama file SIA (mis. 20251) atau RPS (2026/2027 Ganjil); angkatan dari nama kelas atau NIM
  function inferSem(g) {
    var yr = null, gj = null, pf = /(20\d\d)([123])(?!\d)/.exec(g.file || '');
    if (pf) { yr = +pf[1]; gj = pf[2] === '1' ? 1 : 2; }
    else { var pr = /(20\d\d)\s*\/\s*20\d\d\s*(ganjil|genap|gasal)?/i.exec((S.mk.periode || '') + ' ' + (S.mk.ta || '')); if (pr) { yr = +pr[1]; gj = /genap/i.test(pr[2] || '') ? 2 : 1; } }
    if (!yr) return null;
    var an = g.meta && g.meta.kelas && /\b(20\d\d)\b/.exec(g.meta.kelas); an = an ? +an[1] : null;
    if (!an && g.students && g.students.length) { var cnt = {}; g.students.forEach(function (s) { var m = /^(\d{2})\d{6,}/.exec(s.nim || ''); if (m) cnt[m[1]] = (cnt[m[1]] || 0) + 1; }); var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0]; if (top) an = 2000 + +top; }
    if (!an) return null;
    var sm = (yr - an) * 2 + gj; return sm >= 1 && sm <= 14 ? sm : null;
  }
  // semester dari daftar sebaran mata kuliah kurikulum (dicocokkan lewat kode MK)
  function semDariKode(kode, prodi) {
    var e = SEMMK && SEMMK[String(kode || '').replace(/\s+/g, '').toUpperCase()]; if (!e) return null;
    var ks = Object.keys(e), hit = ks.filter(function (p) { return prodi && words(p).join() === words(prodi).join(); })[0];
    return hit ? e[hit] : ks.length === 1 ? e[ks[0]] : null;
  }
  function finishParse(p) {
    S.skema = null; S.semAuto = 0;
    S.mk = Object.assign({nama: '', kode: '', prodi: '', fakultas: '', sks: '', semester: '', dosen: '', ta: ''}, p.mk);
    if (!S.mk.semester) { var sk = semDariKode(S.mk.kode, S.mk.prodi); if (sk) S.mk.semester = sk; }
    S.auto = {}; Object.keys(S.mk).forEach(function (k) { if (S.mk[k]) S.auto[k] = 1; });
    S.mk.fakultas = 'Fakultas Keguruan dan Ilmu Pendidikan';
    S.cpl = p.cpl.map(function (c) { return {kode: c.kode, desk: c.desk || ''}; });
    S.cpmk = p.cpmk.map(function (c) { return {kode: c.kode, desk: c.desk || (c.subs[0] ? c.subs.map(function (s) { return s.desk; }).join('; ') : ''), subs: c.subs, cw: c.cw ? Object.keys(c.cw).reduce(function (o, k) { o[S.cpl.some(function (x) { return x.kode === k; }) ? k : 'CPL-' + k] = c.cw[k]; return o; }, {}) : null, cpl: c.cpl.map(function (k) { return S.cpl.some(function (x) { return x.kode === k; }) ? k : 'CPL-' + k; }).filter(function (k, i, arr) { return arr.indexOf(k) === i && S.cpl.some(function (x) { return x.kode === k; }); })}; });
    // tebak pemetaan CPMK -> CPL
    S.cpmk.forEach(function (c) {
      if (!c.cw) delete c.cw;
      if (c.cpl.length || !S.cpl.length) return;
      if (S.cpl.length === 1) { c.cpl = [S.cpl[0].kode]; return; }
      var txt = c.desk + ' ' + c.subs.map(function (x) { return x.desk; }).join(' ');
      var PR = /praktikum|laborator|\bK3\b|keselamatan/i, isPr = PR.test(txt);
      var pool = S.cpl.filter(function (l) { return isPr ? PR.test(l.desk) : !PR.test(l.desk); }); if (!pool.length) pool = S.cpl;
      var best = pool[0].kode, bs = 0; pool.forEach(function (l) { var s = sim(txt, l.desk); if (s > bs) { bs = s; best = l.kode; } });
      c.cpl = [best];
    });
    S.items = p.items.map(function (it) { return {id: it.id, minggu: it.minggu, label: it.label, teknik: it.teknik || it.label, bobot: it.bobot, refs: it.refs.map(function (n) { return 'CPMK-' + n; }), srefs: (it.srefs || []).slice()}; });
    fillSem(); saveMk(); renderCek(); go(2);
  }

  /* ---------------- tampilan langkah 2 ---------------- */
  function renderCek() {
    ['Nama', 'Kode', 'Prodi', 'Fak', 'Sks', 'Smt', 'Ta', 'Dosen'].forEach(function (k) { var key = {Nama: 'nama', Kode: 'kode', Prodi: 'prodi', Fak: 'fakultas', Sks: 'sks', Smt: 'semester', Ta: 'ta', Dosen: 'dosen'}[k]; var el = $('#mk' + k); el.value = S.mk[key] || ''; el.classList.toggle('auto', !!S.mk[key] && !!S.auto && S.auto[key]); el.oninput = function () { S.mk[key] = el.value; el.classList.remove('auto'); if (key === 'semester') S.semAuto = 0; saveMk(); }; });
    $('#thr').value = S.thr; $('#target').value = S.target;
    var tb = $('#tblCpl tbody'); tb.innerHTML = S.cpl.map(function (c, i) { return '<tr><td><input class="t" style="width:90px" data-i="' + i + '" data-f="kode" value="' + esc(c.kode) + '"></td><td><textarea class="t" data-i="' + i + '" data-f="desk">' + esc(c.desk) + '</textarea></td><td class="c"><button class="btn o" data-del="' + i + '" title="Hapus"><i class="fa fa-trash"></i></button></td></tr>'; }).join('') || '<tr><td colspan="3" class="small">Belum ada CPL terbaca dari RPS. Klik Tambah CPL lalu ketik kode dan deskripsi sesuai kurikulum prodi.</td></tr>';
    tb.querySelectorAll('[data-f]').forEach(function (el) { el.oninput = function () { var c = S.cpl[+el.dataset.i]; var old = c.kode; c[el.dataset.f] = el.value; if (el.dataset.f === 'kode') S.cpmk.forEach(function (m) { m.cpl = m.cpl.map(function (k) { return k === old ? el.value : k; }); }); saveMk(); if (el.dataset.f === 'kode') renderCpmk(); }; });
    tb.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var k = S.cpl[+b.dataset.del].kode; S.cpl.splice(+b.dataset.del, 1); S.cpmk.forEach(function (m) { m.cpl = m.cpl.filter(function (x) { return x !== k; }); }); saveMk(); renderCek(); }; });
    renderCpmk(); renderItems();
  }
  function renderCpmk() {
    var th = '<tr><th>Kode</th><th>Deskripsi CPMK</th>' + S.cpl.map(function (c) { return '<th class="c">' + esc(c.kode) + '</th>'; }).join('') + '<th class="c">Hapus</th></tr>';
    $('#tblCpmk thead').innerHTML = th;
    $('#tblCpmk tbody').innerHTML = S.cpmk.map(function (m, i) {
      return '<tr><td><input class="t" style="width:100px" data-i="' + i + '" data-f="kode" value="' + esc(m.kode) + '"></td><td><textarea class="t" data-i="' + i + '" data-f="desk">' + esc(m.desk) + '</textarea>' + (m.subs && m.subs.length ? '<div class="small">Sub-CPMK: ' + m.subs.map(function (s) { return esc(s.kode); }).join(', ') + '</div>' : '') + '</td>' +
        S.cpl.map(function (c) { return '<td class="c"><input type="checkbox" data-i="' + i + '" data-c="' + esc(c.kode) + '"' + (m.cpl.indexOf(c.kode) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '<td class="c"><button class="btn o" data-del="' + i + '"><i class="fa fa-trash"></i></button></td></tr>';
    }).join('') || '<tr><td colspan="9" class="small">Belum ada CPMK terbaca. Klik "Tambah CPMK".</td></tr>';
    $$('#tblCpmk [data-f]').forEach(function (el) { el.oninput = function () { var m = S.cpmk[+el.dataset.i]; var old = m.kode; m[el.dataset.f] = el.value; if (el.dataset.f === 'kode') S.items.forEach(function (it) { it.refs = it.refs.map(function (k) { return k === old ? el.value : k; }); }); saveMk(); }; el.onchange = function () { if (el.dataset.f === 'kode') renderItems(); }; });
    $$('#tblCpmk [data-c]').forEach(function (el) { el.onchange = function () { var m = S.cpmk[+el.dataset.i]; var k = el.dataset.c; m.cpl = m.cpl.filter(function (x) { return x !== k; }); if (el.checked) m.cpl.push(k); saveMk(); }; });
    $$('#tblCpmk [data-del]').forEach(function (b) { b.onclick = function () { var k = S.cpmk[+b.dataset.del].kode; S.cpmk.splice(+b.dataset.del, 1); S.items.forEach(function (it) { it.refs = it.refs.filter(function (x) { return x !== k; }); }); saveMk(); renderCpmk(); renderItems(); }; });
  }
  function renderItems() {
    $('#tblItems thead').innerHTML = '<tr><th>Minggu/ID</th><th>Bentuk penilaian</th><th class="r">Bobot (%)</th>' + S.cpmk.map(function (m) { return '<th class="c">' + esc(m.kode) + '</th>'; }).join('') + '<th class="c">Hapus</th></tr>';
    $('#tblItems tbody').innerHTML = S.items.map(function (it, i) {
      return '<tr><td><input class="t" style="width:80px" data-i="' + i + '" data-f="minggu" value="' + esc(it.minggu) + '"></td><td><input class="t" data-i="' + i + '" data-f="label" value="' + esc(it.label) + '"></td><td class="r"><input class="t num" type="number" step="0.5" data-i="' + i + '" data-f="bobot" value="' + it.bobot + '"></td>' +
        S.cpmk.map(function (m) { return '<td class="c"><input type="checkbox" data-i="' + i + '" data-r="' + esc(m.kode) + '"' + (it.refs.indexOf(m.kode) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '<td class="c"><button class="btn o" data-del="' + i + '"><i class="fa fa-trash"></i></button></td></tr>';
    }).join('') || '<tr><td colspan="9" class="small">Bobot penilaian per minggu tidak terbaca dari RPS. Tambahkan komponen (mis. Tugas, UTS, UAS) secara manual, atau atur bobot langsung pada langkah unggah nilai.</td></tr>';
    $$('#tblItems [data-f]').forEach(function (el) { el.oninput = function () { var it = S.items[+el.dataset.i]; it[el.dataset.f] = el.dataset.f === 'bobot' ? parseFloat(el.value) || 0 : el.value; if (el.dataset.f === 'minggu') it.id = 'M' + el.value; saveMk(); sumItems(); }; });
    $$('#tblItems [data-r]').forEach(function (el) { el.onchange = function () { var it = S.items[+el.dataset.i]; var k = el.dataset.r; it.refs = it.refs.filter(function (x) { return x !== k; }); if (el.checked) it.refs.push(k); saveMk(); sumItems(); }; });
    $$('#tblItems [data-del]').forEach(function (b) { b.onclick = function () { S.items.splice(+b.dataset.del, 1); saveMk(); renderItems(); }; });
    sumItems();
  }
  function sumItems() {
    var t = S.items.reduce(function (a, b) { return a + (+b.bobot || 0); }, 0);
    var nomap = S.items.filter(function (i) { return !i.refs.length; }).length;
    $('#itemSum').innerHTML = S.items.length ? 'Total bobot: <b class="' + (Math.abs(t - 100) < 0.6 ? 'ok' : 'no') + '">' + fmt(t) + '%</b>' + (nomap ? ' &middot; <span class="no">' + nomap + ' komponen belum dipetakan ke CPMK</span>' : '') : '';
  }

  /* ---------------- nilai ---------------- */
  function readGrades(file) {
    return file.arrayBuffer().then(function (buf) {
      var wb = XLSX.read(buf, {type: 'array'});
      var best = null;
      wb.SheetNames.forEach(function (sn) {
        var a = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: true, defval: ''});
        for (var i = 0; i < Math.min(25, a.length); i++) {
          var r = a[i].map(function (x) { return String(x).trim(); });
          var ni = r.findIndex(function (x) { return /^(nim|npm|no\.?\s*induk|nomor\s*induk|student\s*id)/i.test(x); });
          var na = r.findIndex(function (x) { return /^(nama(\s*(mahasiswa|lengkap|mhs))?|(student\s*|full\s*)?name)$/i.test(x); });
          if (ni >= 0 || (na >= 0 && r.indexOf(':') < 0)) { if (!best) best = {aoa: a, h: i, ni: ni, na: na, sheet: sn}; break; }
        }
      });
      if (!best) throw new Error('Baris judul kolom (NIM / Nama) tidak ditemukan.');
      var meta = {};
      best.aoa.slice(0, best.h).forEach(function (r) { var k = String(r[0] || '').trim(); var v = r.slice(1).map(function (x) { return String(x).trim(); }).filter(function (x) { return x && x !== ':'; }).join(' ').replace(/^:\s*/, ''); if (/^(kelas|class)\b/i.test(k)) meta.kelas = v; else if (/mata\s*kuliah/i.test(k)) meta.mk = v; else if (/(tahun|semester|periode)/i.test(k)) meta.periode = v; });
      var head = best.aoa[best.h].map(function (x) { return String(x).trim(); });
      var data = best.aoa.slice(best.h + 1).filter(function (r) { return String(r[best.ni >= 0 ? best.ni : best.na] || '').trim() !== '' && !/^(rata|jumlah|total|min|maks)/i.test(String(r[best.na] || '')); });
      var cols = [];
      head.forEach(function (hd, ci) {
        if (ci === best.ni || ci === best.na || !hd) return;
        if (/^(no\.?|nomor|kelas|ket|keterangan|huruf|grade|indeks|mutu|nilai\s*akhir|na$|total|jumlah|rata|status|bobot)/i.test(hd)) return;
        var nums = data.filter(function (r) { return r[ci] !== '' && !isNaN(parseFloat(String(r[ci]).replace(',', '.'))); }).length;
        if (nums < Math.max(1, data.length * 0.5)) return;
        cols.push(matchCol(hd, ci));
      });
      var mx = 0; data.forEach(function (r) { cols.forEach(function (c) { var v = num(r[c.ci]); if (v != null && v > mx) mx = v; }); });
      var scale = mx <= 1 ? 1 : mx <= 4 ? 4 : mx <= 10 ? 10 : 100;
      // kolom "Kelas" per mahasiswa: dipakai bila semua baris sama
      var kci = head.findIndex(function (x) { return /^(kelas|class|kls)$/i.test(x); }); if (kci >= 0) { var kv = data.map(function (r) { return String(r[kci] || '').trim(); }).filter(Boolean); if (kv.length && kv.every(function (x) { return x === kv[0]; })) meta.kelasKol = kv[0]; }
      var students = data.map(function (r) { var o = {nim: String(best.ni >= 0 ? r[best.ni] : '').trim(), nama: String(best.na >= 0 ? r[best.na] : '').trim(), v: {}}; cols.forEach(function (c) { o.v[c.ci] = num(r[c.ci]); }); return o; });
      return {file: file.name, sheet: best.sheet, cols: cols, students: students, scale: scale, meta: meta};
    });
  }
  function num(x) { if (x === '' || x == null) return null; var v = parseFloat(String(x).replace(',', '.')); return isNaN(v) ? null : v; }
  var KAT = [
    ['UTS', /\bUTS\b|tengah\s*semester|midterm/i],
    ['UAS', /\bUAS\b|akhir\s*semester|final\s*(exam|semester)/i],
    ['Praktikum', /praktikum|laborator|\blab\b/i],
    ['Proyek', /proyek|project|PjBL|rancangan|produk|seminar\s*(hasil|proyek)/i],
    ['Kuis', /kuis|quiz|(?<!non[\s-]?)\btes\b|pre-?test|post-?test|soal/i],
    ['Afektif', /afektif|sikap|keaktifan|partisipasi|observasi\s*sikap/i],
    ['Tugas', /tugas|memo|lembar\s*kerja|makalah|esai|resume|analisis\s*kasus|laporan|presentasi|diskusi|non-?tes/i]
  ];
  function katOf(t) { for (var i = 0; i < KAT.length; i++) if (KAT[i][1].test(t || '')) return KAT[i][0]; return null; }
  function katCol(hd) { var h = String(hd).trim(); for (var i = 0; i < KAT.length; i++) if (new RegExp('^' + KAT[i][0] + '\\b', 'i').test(h) || (KAT[i][0] === 'Afektif' && /^sikap/i.test(h)) || (KAT[i][0] === 'Proyek' && /^project/i.test(h)) || (KAT[i][0] === 'Kuis' && /^quiz/i.test(h))) return KAT[i][0]; return null; }
  function matchCol(hd, ci) {
    var col = {ci: ci, name: hd, bobot: 0, refs: [], src: ''};
    var wk = /^(?:M|Mg|Minggu|P|Pert(?:emuan)?|W|Week)\s*-?\s*(\d{1,2}(?:\s*-\s*\d{1,2})?)\b/i.exec(hd) || /^(\d{1,2})$/.exec(hd);
    if (wk) { var key = wk[1].replace(/\s+/g, ''); var it = S.items.filter(function (i) { return i.minggu === key; })[0]; if (it) { col.bobot = it.bobot; col.refs = it.refs.slice(); col.src = 'RPS minggu ' + key; return col; } }
    var kat = katCol(hd);
    if (kat && !/CPMK/i.test(hd)) {
      var its = S.items.filter(function (i) { return katOf(i.teknik || i.label) === kat; });
      if (its.length) { col.bobot = r1(its.reduce(function (a, i) { return a + (+i.bobot || 0); }, 0)); its.forEach(function (i) { i.refs.forEach(function (k) { if (col.refs.indexOf(k) < 0) col.refs.push(k); }); }); col.src = 'RPS: ' + its.length + ' penilaian ' + kat.toLowerCase() + ' (mg ' + its.map(function (i) { return i.minggu; }).join(', ') + ')'; }
      else col.src = '';
      col.refs = col.refs.filter(function (k) { return S.cpmk.some(function (m) { return m.kode === k; }); });
      return col;
    }
    var sub = /Sub[\s\-]*CPMK[\s\-]*(\d+)\.(\d+)/i.exec(hd); if (sub) { col.refs = ['CPMK-' + sub[1]]; col.src = 'Sub-CPMK'; }
    var cm = /(?:^|[^b-])CPMK[\s\-]*(\d+)/i.exec(hd.replace(/Sub[\s\-]*CPMK[\s\-]*\d+\.\d+/gi, '')); if (cm && !sub) { var all = hd.match(/CPMK[\s\-]*\d+/gi) || []; col.refs = all.map(function (x) { return 'CPMK-' + x.replace(/\D/g, ''); }).filter(function (k, i, a) { return a.indexOf(k) === i; }); col.src = 'judul kolom'; }
    var bw = /\((\d+(?:[.,]\d+)?)\s*%\)/.exec(hd); if (bw) col.bobot = parseFloat(bw[1].replace(',', '.'));
    col.refs = col.refs.filter(function (k) { return S.cpmk.some(function (m) { return m.kode === k; }); });
    return col;
  }

  /* ---------- skema penilaian AIS Unmul ---------- */
  var SKEMA = {1: [0, 15, 25, 25, 25, 0, 10], 2: [10, 10, 20, 25, 25, 0, 10], 3: [0, 15, 20, 20, 20, 15, 10], 4: [10, 10, 20, 15, 15, 20, 10], 5: [0, 15, 25, 15, 15, 20, 10], 6: [0, 10, 25, 0, 15, 40, 10], 7: [0, 10, 25, 30, 25, 0, 10], 8: [10, 15, 20, 0, 15, 30, 10]};
  var SK_KAT = ['Kuis', 'UTS', 'UAS', 'Proyek', 'Tugas', 'Praktikum', 'Afektif'];
  function skemaW(n, kat) { var i = SK_KAT.indexOf(kat); return SKEMA[n] && i >= 0 ? SKEMA[n][i] : 0; }
  function rpsKat() { var o = {}; SK_KAT.forEach(function (k) { o[k] = 0; }); S.items.forEach(function (i) { var k = katOf(i.teknik || i.label); if (k) o[k] += +i.bobot || 0; }); return o; }
  function saranSkema() { var o = rpsKat(), best = 1, bd = 1e9; Object.keys(SKEMA).forEach(function (n) { var d = 0; SK_KAT.forEach(function (k, i) { d += Math.abs(SKEMA[n][i] - o[k]); }); if (d < bd) { bd = d; best = +n; } }); return best; }
  function defaultRefs(kat) {
    var refs = [], add = function (k) { if (refs.indexOf(k) < 0) refs.push(k); };
    S.items.filter(function (i) { return katOf(i.teknik || i.label) === kat; }).forEach(function (i) { i.refs.forEach(add); });
    if (!refs.length && (kat === 'UTS' || kat === 'UAS')) S.items.filter(function (i) { var m = parseInt(i.minggu, 10); return kat === 'UTS' ? m <= 8 : m >= 9; }).forEach(function (i) { i.refs.forEach(add); });
    if (!refs.length) S.cpmk.forEach(function (m) { add(m.kode); });
    return refs;
  }
  function dariNilai() {
    var G = S.grade; if (!G) return null;
    var filled = {}, any = false;
    G.cols.forEach(function (c) { var k = katCol(c.name); if (!k) return; var f = G.students.some(function (st) { return st.v[c.ci] != null && st.v[c.ci] > 0; }); if (f) { filled[k] = 1; any = true; } });
    if (!any) return null;
    var o = rpsKat(), byRps = function (a, b) { var da = 0, db = 0; SK_KAT.forEach(function (k, i) { da += Math.abs(SKEMA[a][i] - o[k]); db += Math.abs(SKEMA[b][i] - o[k]); }); return da - db; };
    var cand = Object.keys(SKEMA).filter(function (n) { return SK_KAT.every(function (k, i) { return (SKEMA[n][i] > 0) === !!filled[k]; }); }).sort(byRps), partial = false;
    // nilai belum lengkap (mis. tengah semester): cari skema yang memuat semua komponen yang sudah terisi
    if (!cand.length) { cand = Object.keys(SKEMA).filter(function (n) { return SK_KAT.every(function (k, i) { return !filled[k] || SKEMA[n][i] > 0; }); }).sort(byRps); partial = cand.length > 0; }
    return {filled: Object.keys(filled), cand: cand.map(Number), partial: partial};
  }
  var SKMK_LS = 'obe_skema_mk_v1';
  function skemaMk() { try { return JSON.parse(localStorage.getItem(SKMK_LS) || '{}'); } catch (e) { return {}; } }
  function fillSkema() {
    var sel = $('#skema'), sar = saranSkema(), dn = dariNilai(), info = '', kunci = (S.mk.kode || S.mk.nama || '').trim(), ingat = kunci ? skemaMk()[kunci] : null;
    sel.style.outline = '';
    if (ingat && (!dn || !dn.cand.length || dn.cand.indexOf(+ingat) >= 0)) { sar = +ingat; info = 'Dipakai <b>Skema ' + sar + '</b> sesuai pilihan terakhir untuk mata kuliah ini. Ganti bila skema di AIS berbeda.'; }
    else if (dn && dn.cand.length > 1 && !dn.partial) { sar = dn.cand[0]; sel.style.outline = '3px solid #e0a800'; info = 'Komponen yang dinilai di file: <b>' + SK_KAT.filter(function (k) { return dn.filled.indexOf(k) >= 0; }).join(', ') + '</b>. <span class="no"><b>Pola ini cocok dengan Skema ' + dn.cand.join(' dan ') + '</b> (komponennya sama, bobotnya berbeda), sehingga skema tidak bisa dipastikan dari file nilai.</span> Sementara dipilih Skema ' + sar + ' (paling mirip RPS). <b>Pilih skema yang sesuai dengan AIS</b>; pilihan Anda akan diingat untuk mata kuliah ini.'; }
    else if (dn && dn.cand.length) { sar = dn.cand[0]; info = 'Komponen yang dinilai di file: <b>' + SK_KAT.filter(function (k) { return dn.filled.indexOf(k) >= 0; }).join(', ') + '</b> &rarr; ' + (dn.partial ? 'nilai belum lengkap (komponen lain masih kosong). Skema yang memuat komponen ini: ' + dn.cand.join(', ') + '; dipilih <b>Skema ' + sar + '</b> (paling mirip RPS). <b>Pastikan skema sesuai yang dipilih di AIS.</b>' : 'terbaca <b>Skema ' + sar + '</b>' + (dn.cand.length > 1 ? ' (pola yang sama dengan Skema ' + dn.cand.slice(1).join(', ') + '; dipilih yang paling mirip RPS, ganti bila perlu)' : '')) + '.'; }
    else if (dn) info = '<span class="no">Komponen yang terisi (' + dn.filled.join(', ') + ') tidak cocok dengan skema AIS mana pun.</span> Disarankan dari RPS: <b>Skema ' + sar + '</b>.';
    S.skema = null;
    sel.innerHTML = '<option value="0">Tanpa skema AIS (bobot dari RPS)</option>' + Object.keys(SKEMA).map(function (n) { return '<option value="' + n + '">Skema ' + n + ': ' + SK_KAT.map(function (k, i) { return k + ' ' + SKEMA[n][i]; }).join(', ') + (+n === sar ? '  (disarankan)' : '') + '</option>'; }).join('');
    var o = rpsKat(); $('#skemaSaran').innerHTML = info || ('Semua kolom nilai masih kosong/0, jadi skema belum bisa dibaca dari file. Sebaran bobot di RPS: ' + SK_KAT.filter(function (k) { return o[k]; }).map(function (k) { return k + ' ' + r1(o[k]) + '%'; }).join(', ') + ' &rarr; paling mirip <b>Skema ' + sar + '</b>.');
    sel.value = sar; sel.onchange = function () { S.skema = +sel.value; sel.style.outline = ''; if (kunci) { var m = skemaMk(); m[kunci] = S.skema; try { localStorage.setItem(SKMK_LS, JSON.stringify(m)); } catch (e) {} } saveMk(); applySkema(); renderCols(); };
    S.skema = sar;
  }
  function applySkema() {
    var G = S.grade; if (!G) return; var n = S.skema;
    G.cols.forEach(function (c) { var kat = katCol(c.name); if (!kat || /CPMK/i.test(c.name)) return; if (n) { c.bobot = skemaW(n, kat); c.refs = c.bobot ? (c.refs.length ? c.refs : defaultRefs(kat)) : c.refs; c.src = 'Skema AIS ' + n + (c.refs.length ? '' : ' (pilih CPMK)'); } else { var f = matchCol(c.name, c.ci); c.bobot = f.bobot; c.refs = f.refs; c.src = f.src; } });
  }
  function renderCols() {
    var G = S.grade;
    $('#tblCols thead').innerHTML = '<tr><th>Kolom nilai</th><th>Sumber pemetaan</th><th class="r">Bobot (%)</th>' + S.cpmk.map(function (m) { return '<th class="c">' + esc(m.kode) + '</th>'; }).join('') + '</tr>';
    $('#tblCols tbody').innerHTML = G.cols.map(function (c, i) {
      var kosong = !G.students.some(function (st) { return st.v[c.ci] != null && st.v[c.ci] > 0; });
      return '<tr><td><b>' + esc(c.name) + '</b>' + (kosong ? ' <span class="pill no">tidak dinilai</span>' : '') + '</td><td class="small">' + (c.src ? esc(c.src) : '<span class="no">atur manual</span>') + '</td><td class="r"><input class="t num" type="number" step="0.5" data-i="' + i + '" value="' + c.bobot + '"></td>' +
        S.cpmk.map(function (m) { return '<td class="c"><input type="checkbox" data-i="' + i + '" data-r="' + esc(m.kode) + '"' + (c.refs.indexOf(m.kode) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '</tr>';
    }).join('');
    $$('#tblCols input.num').forEach(function (el) { el.oninput = function () { G.cols[+el.dataset.i].bobot = parseFloat(el.value) || 0; sumCols(); }; });
    $$('#tblCols [data-r]').forEach(function (el) { el.onchange = function () { var c = G.cols[+el.dataset.i]; var k = el.dataset.r; c.refs = c.refs.filter(function (x) { return x !== k; }); if (el.checked) c.refs.push(k); sumCols(); }; });
    $('#scaleMax').value = G.scale; $('#scaleMax').oninput = function () { G.scale = parseFloat($('#scaleMax').value) || 100; };
    sumCols(); $('#colMapWrap').classList.remove('hide');
  }
  function sumCols() {
    var G = S.grade; var t = G.cols.reduce(function (a, b) { return a + (b.refs.length ? +b.bobot || 0 : 0); }, 0);
    var bad = G.cols.filter(function (c) { return (c.bobot > 0) !== (c.refs.length > 0); }).length;
    $('#colSum').innerHTML = 'Total bobot kolom yang dipetakan: <b class="' + (Math.abs(t - 100) < 0.6 ? 'ok' : 'no') + '">' + fmt(t) + '%</b>' + (bad ? ' &middot; <span class="no">' + bad + ' kolom punya bobot tanpa CPMK atau sebaliknya (tidak dihitung)</span>' : '') + (Math.abs(t - 100) >= 0.6 && t > 0 ? ' &middot; bobot akan dinormalkan otomatis' : '');
  }

  /* ---------------- perhitungan ---------------- */
  function fillSem() { if (S.grade && (!S.mk.semester || S.semAuto)) { var sm = inferSem(S.grade); if (sm) { S.mk.semester = sm; S.semAuto = 1; var e = $('#mkSmt'); if (e) { e.value = sm; e.classList.add('auto'); } saveMk(); } } }
  function cwOf(m, k) { return m.cw && m.cw[k] > 0 ? m.cw[k] : 1; }
  function compute() {
    fillSem();
    var G = S.grade, scale = G.scale || 100, thr = S.thr;
    var isi = function (c) { return G.students.some(function (st) { return st.v[c.ci] != null && st.v[c.ci] > 0; }); };
    var mapped = G.cols.filter(function (c) { return c.bobot > 0 && c.refs.length; });
    // komponen berbobot 0% tidak dihitung; komponen berbobot tetap dihitung walau masih kosong (bernilai 0)
    var cols = mapped, pend = mapped.filter(function (c) { return !isi(c); });
    if (!cols.length) throw new Error('Belum ada kolom nilai yang memiliki bobot dan dipetakan ke CPMK.');
    var cpmkPlan = {}; mapped.forEach(function (c) { c.refs.forEach(function (k) { cpmkPlan[k] = 1; }); });
    var tot = cols.reduce(function (a, c) { return a + c.bobot; }, 0);
    var W = {}; S.cpmk.forEach(function (m) { W[m.kode] = 0; });
    cols.forEach(function (c) { var sh = c.bobot / tot * 100 / c.refs.length; c.refs.forEach(function (k) { W[k] += sh; }); });
    var cpmkA = S.cpmk.filter(function (m) { return W[m.kode] > 0; });
    var cplW = {}; S.cpl.forEach(function (l) { cplW[l.kode] = cpmkA.filter(function (m) { return m.cpl.indexOf(l.kode) >= 0; }).reduce(function (a, m) { return a + W[m.kode] * cwOf(m, l.kode); }, 0); });
    var cplA = S.cpl.filter(function (l) { return cplW[l.kode] > 0; });
    var studs = G.students.map(function (s) {
      var sc = {}, na = 0;
      cpmkA.forEach(function (m) { var num_ = 0, den = 0; cols.forEach(function (c) { if (c.refs.indexOf(m.kode) < 0) return; var sh = c.bobot / tot * 100 / c.refs.length; var v = s.v[c.ci]; num_ += sh * (v == null ? 0 : Math.max(0, Math.min(1, v / scale)) * 100); den += sh; }); sc[m.kode] = den ? num_ / den : null; });
      cols.forEach(function (c) { var v = s.v[c.ci]; na += c.bobot / tot * (v == null ? 0 : Math.max(0, Math.min(1, v / scale)) * 100); });
      var cl = {}; cplA.forEach(function (l) { var n2 = 0, d2 = 0; cpmkA.forEach(function (m) { if (m.cpl.indexOf(l.kode) < 0) return; n2 += W[m.kode] * cwOf(m, l.kode) * sc[m.kode]; d2 += W[m.kode] * cwOf(m, l.kode); }); cl[l.kode] = d2 ? n2 / d2 : null; });
      return {nim: s.nim, nama: s.nama, na: na, cpmk: sc, cpl: cl, miss: cols.filter(function (c) { return s.v[c.ci] == null; }).length};
    });
    function agg(key, list) { return list.map(function (x) { var vals = studs.map(function (s) { return s[key][x.kode]; }).filter(function (v) { return v != null; }); var avg = vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length || 1); var pass = vals.filter(function (v) { return v >= thr; }).length; return {kode: x.kode, desk: x.desk, avg: avg, pass: pass, pct: vals.length ? pass / vals.length * 100 : 0, n: vals.length}; }); }
    var pendCpmk = S.cpmk.filter(function (m) { return cpmkPlan[m.kode] && !(W[m.kode] > 0); }).map(function (m) { return m.kode; });
    S.res = {pend: pend.map(function (c) { return c.name + ' ' + c.bobot + '%'; }), pendCpmk: pendCpmk, cols: cols, tot: tot, W: W, cplW: cplW, cpmkA: cpmkA, cplA: cplA, studs: studs, rCpmk: agg('cpmk', cpmkA), rCpl: agg('cpl', cplA), naAvg: studs.reduce(function (a, s) { return a + s.na; }, 0) / (studs.length || 1), colAvg: cols.map(function (c) { var t = 0; G.students.forEach(function (s) { var v = s.v[c.ci]; t += v == null ? 0 : Math.max(0, Math.min(1, v / scale)) * 100; }); return {name: c.name, avg: G.students.length ? t / G.students.length : 0}; })};
  }
  function status(r) { return r.avg >= S.thr && r.pct >= S.target; }

  /* ---------------- tampilan hasil ---------------- */
  var charts = {};
  // angka nilai di setiap titik/batang (dataset pertama)
  // garis batas tercapai pada diagram batang: selalu melintang penuh (juga bila hanya 1-2 CPL/CPMK)
  function isThr(d) { return d && (d._thr || /^(Batas|Threshold|Achievement threshold)/i.test(d.label || '')); }
  if (window.Chart) Chart.register({id: 'thrFull', afterDatasetsDraw: function (ch) {
    var y = ch.scales.y, a = ch.chartArea; if (!y || !a || ch.config.type === 'radar') return;
    ch.data.datasets.forEach(function (d, i) { if (!isThr(d) || ch.getDatasetMeta(i).hidden) return; var v = (d.data || [])[0]; if (v == null) return; var py = y.getPixelForValue(v), x = ch.ctx;
      x.save(); x.beginPath(); x.setLineDash(d.borderDash || [6, 4]); x.lineWidth = d.borderWidth || 2; x.strokeStyle = d.borderColor || '#f2b705'; x.moveTo(a.left, py); x.lineTo(a.right, py); x.stroke(); x.restore(); });
  }});
  if (window.Chart) Chart.register({id: 'vlab', afterDatasetsDraw: function (ch) {
    var ds = ch.data.datasets[0]; if (!ds || /^(Batas|Threshold)/.test(ds.label || '')) return;
    var meta = ch.getDatasetMeta(0); if (meta.hidden) return;
    var x = ch.ctx, fs = Math.max(12, Math.round(ch.width / 40)), r = ch.scales.r;
    x.save(); x.font = '700 ' + fs + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    meta.data.forEach(function (el, i) {
      var v = ds.data[i]; if (v == null || isNaN(v)) return; var px = el.x, py = el.y, t = String(r1(v)).replace('.', ',');
      if (r) { var dx = px - r.xCenter, dy = py - r.yCenter, d = Math.sqrt(dx * dx + dy * dy) || 1; px += dx / d * fs * 1.25; py += dy / d * fs * 1.25; } else py -= fs * 0.9;
      x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(t, px, py); x.fillStyle = '#1f5e2a'; x.fillText(t, px, py);
    });
    x.restore();
  }});
  function radar(id, labels, sets) {
    if (charts[id]) charts[id].destroy();
    if (labels.length < 3) {
      charts[id] = new Chart(document.getElementById(id), {type: 'bar', data: {labels: labels, datasets: sets.map(function (d, i) { return i === 0 ? Object.assign({}, d, {type: 'bar', backgroundColor: d.borderColor, borderRadius: 6, maxBarThickness: 70}) : isThr(d) ? Object.assign({}, d, {type: 'line', fill: false, pointRadius: 0, showLine: false, _thr: 1}) : Object.assign({}, d, {type: 'bar', backgroundColor: '#b9d8a8', borderColor: '#b9d8a8', borderDash: [], borderRadius: 6, maxBarThickness: 70}); })}, options: {responsive: true, animation: false, scales: {y: {min: 0, max: 100, ticks: {stepSize: 20}}, x: {ticks: {font: {weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, font: {size: 11}}}}}});
      return;
    }
    charts[id] = new Chart(document.getElementById(id), {type: 'radar', data: {labels: labels, datasets: sets}, options: {responsive: true, animation: false, scales: {r: {min: 0, max: 100, ticks: {stepSize: 20, display: false}, grid: {color: '#dcebd5'}, angleLines: {color: '#dcebd5'}, pointLabels: {font: {size: 12, weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, font: {size: 11}}}}}});
  }
  function ds(label, data, color, fill, dash) { return {label: label, data: data, borderColor: color, backgroundColor: fill || 'transparent', pointBackgroundColor: color, borderWidth: 2, borderDash: dash || [], pointRadius: dash ? 0 : 3, fill: !!fill}; }
  function renderHasil() {
    var R = S.res, thr = S.thr;
    $('#hasilSub').innerHTML = esc([S.mk.nama, S.mk.kode, S.mk.sks ? S.mk.sks + ' SKS' : '', S.mk.semester ? 'Semester ' + S.mk.semester : '', S.mk.prodi, S.mk.ta].filter(Boolean).join(' \u00b7 ')) + '<br>Batas tercapai: nilai &ge; ' + thr + ' &middot; target ketuntasan kelas &ge; ' + S.target + '% mahasiswa';
    if (R.pend.length) $('#hasilSub').innerHTML += '<br><b class="no">Catatan:</b> komponen ' + esc(R.pend.join(', ')) + ' masih kosong untuk semua mahasiswa dan dihitung 0.';
    var okCpl = R.rCpl.filter(status).length, okCpmk = R.rCpmk.filter(status).length;
    $('#stats').innerHTML = [[R.studs.length, 'mahasiswa'], [fmt(R.naAvg), 'rata-rata nilai akhir'], [okCpmk + '/' + R.rCpmk.length, 'CPMK tercapai'], [okCpl + '/' + R.rCpl.length, 'CPL tercapai']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    var thrSet = function (n) { return ds('Batas tercapai (' + thr + ')', new Array(n).fill(thr), '#f2b705', null, [6, 4]); };
    radar('chCpl', R.rCpl.map(function (r) { return r.kode; }), [ds('Rata-rata kelas', R.rCpl.map(function (r) { return r1(r.avg); }), '#2f7a3a', 'rgba(47,122,58,.18)'), thrSet(R.rCpl.length)]);
    radar('chCpmk', R.rCpmk.map(function (r) { return r.kode; }), [ds('Rata-rata kelas', R.rCpmk.map(function (r) { return r1(r.avg); }), '#2f7a3a', 'rgba(47,122,58,.18)'), thrSet(R.rCpmk.length)]);
    function resTbl(list, w, extra) {
      return '<thead><tr><th>Kode</th><th>Deskripsi</th><th class="r">Bobot</th>' + (extra ? '<th>CPL</th>' : '') + '<th class="r">Rata-rata</th><th class="r">Mhs &ge; ' + thr + '</th><th class="r">% tuntas</th><th class="c">Status</th></tr></thead><tbody>' +
        list.map(function (r) { var m = S.cpmk.filter(function (x) { return x.kode === r.kode; })[0]; var st = status(r); return '<tr><td><b>' + esc(r.kode) + '</b></td><td>' + esc(r.desk) + '</td><td class="r">' + fmt(w[r.kode]) + '%</td>' + (extra ? '<td>' + (m ? m.cpl.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') : '') + '</td>' : '') + '<td class="r"><span class="sc ' + (r.avg >= thr ? 'ok' : 'no') + '">' + fmt(r.avg) + '</span></td><td class="r">' + r.pass + '/' + r.n + '</td><td class="r">' + fmt(r.pct) + '%</td><td class="c"><span class="pill ' + (st ? 'ok' : 'no') + '">' + (st ? 'Tercapai' : 'Belum tercapai') + '</span>' + (st ? '' : '<div class="small" style="margin-top:3px">' + (r.avg < thr ? 'rata-rata &lt; ' + thr : 'tuntas ' + fmt(r.pct) + '% &lt; target ' + S.target + '%') + '</div>') + '</td></tr>'; }).join('') + '</tbody>';
    }
    var cplWn = {}; var sw = R.cplA.reduce(function (a, l) { return a + R.cplW[l.kode]; }, 0); R.cplA.forEach(function (l) { cplWn[l.kode] = R.cplW[l.kode] / (sw || 1) * 100; });
    $('#tblResCpl').innerHTML = resTbl(R.rCpl, cplWn, false);
    $('#tblResCpmk').innerHTML = resTbl(R.rCpmk, R.W, true);
    // per mahasiswa
    $('#tblResMhs').innerHTML = '<thead><tr><th>No</th><th>NIM</th><th>Nama</th><th class="r">Nilai akhir</th>' + R.cpmkA.map(function (m) { return '<th class="c">' + esc(m.kode) + '</th>'; }).join('') + R.cplA.map(function (l) { return '<th class="c">' + esc(l.kode) + '</th>'; }).join('') + '<th class="c">CPL tercapai</th></tr></thead><tbody>' +
      R.studs.map(function (s, i) { var okc = R.cplA.filter(function (l) { return s.cpl[l.kode] >= thr; }).length; return '<tr class="click" data-i="' + i + '"><td>' + (i + 1) + '</td><td>' + esc(s.nim) + '</td><td>' + esc(s.nama) + (s.miss ? ' <span class="small" title="nilai kosong dihitung 0">(' + s.miss + ' kosong)</span>' : '') + '</td><td class="r"><b>' + fmt(s.na) + '</b></td>' + R.cpmkA.map(function (m) { var v = s.cpmk[m.kode]; return '<td class="c"><span class="sc ' + (v >= thr ? 'ok' : 'no') + '">' + fmt(v) + '</span></td>'; }).join('') + R.cplA.map(function (l) { var v = s.cpl[l.kode]; return '<td class="c"><span class="sc ' + (v >= thr ? 'ok' : 'no') + '">' + fmt(v) + '</span></td>'; }).join('') + '<td class="c">' + okc + '/' + R.cplA.length + '</td></tr>'; }).join('') + '</tbody>';
    $$('#tblResMhs tr.click').forEach(function (tr) { tr.onclick = function () { selMhs(+tr.dataset.i); }; });
    selMhs(S.sel >= 0 && S.sel < R.studs.length ? S.sel : 0);
    // bobot
    $('#tblBobot').innerHTML = '<thead><tr><th>CPMK</th><th class="r">Bobot terhadap MK</th><th>CPL yang didukung</th><th>Kolom nilai pengukur</th></tr></thead><tbody>' + R.cpmkA.map(function (m) { return '<tr><td><b>' + esc(m.kode) + '</b></td><td class="r">' + fmt(R.W[m.kode]) + '%</td><td>' + m.cpl.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') + '</td><td class="small">' + R.cols.filter(function (c) { return c.refs.indexOf(m.kode) >= 0; }).map(function (c) { return esc(c.name); }).join('; ') + '</td></tr>'; }).join('') + '</tbody>';
    $('#metode').innerHTML = metodeText();
  }
  function metodeText() {
    return '<b>Nilai CPMK mahasiswa</b> = rata-rata tertimbang nilai komponen yang mengukur CPMK itu (bobot komponen dibagi rata bila satu komponen mengukur beberapa CPMK). ' +
      '<b>Bobot CPMK</b> = jumlah bobot komponen yang mengukurnya. <b>Nilai CPL mahasiswa</b> = rata-rata nilai CPMK pendukungnya, ditimbang dengan bobot CPMK. ' +
      '<b>Tercapai per mahasiswa</b> bila nilai &ge; ' + S.thr + '. <b>Tercapai di tingkat kelas</b> bila rata-rata kelas &ge; ' + S.thr + ' <i>dan</i> sedikitnya ' + S.target + '% mahasiswa mencapai batas tersebut. Nilai kosong dihitung 0; nilai dikonversi ke skala 0-100 dari skala maksimum ' + (S.grade ? S.grade.scale : 100) + '.';
  }
  function selMhs(i) {
    var R = S.res, s = R.studs[i]; if (!s) return; S.sel = i;
    $$('#tblResMhs tr.click').forEach(function (tr) { tr.classList.toggle('sel', +tr.dataset.i === i); });
    $('#mhsCplT').textContent = 'CPL: ' + (s.nama || s.nim); $('#mhsCpmkT').textContent = 'CPMK: ' + (s.nama || s.nim);
    radar('chMCpl', R.cplA.map(function (l) { return l.kode; }), [ds(s.nama || s.nim, R.cplA.map(function (l) { return r1(s.cpl[l.kode]); }), '#1f5e2a', 'rgba(242,183,5,.25)'), ds('Rata-rata kelas', R.rCpl.map(function (r) { return r1(r.avg); }), '#5f9e3f', null, [4, 3])]);
    radar('chMCpmk', R.cpmkA.map(function (m) { return m.kode; }), [ds(s.nama || s.nim, R.cpmkA.map(function (m) { return r1(s.cpmk[m.kode]); }), '#1f5e2a', 'rgba(242,183,5,.25)'), ds('Rata-rata kelas', R.rCpmk.map(function (r) { return r1(r.avg); }), '#5f9e3f', null, [4, 3])]);
    var lab = R.cplA.map(function (l) { return l.kode; }).concat(R.cpmkA.map(function (m) { return m.kode; }));
    var vS = R.cplA.map(function (l) { return r1(s.cpl[l.kode]); }).concat(R.cpmkA.map(function (m) { return r1(s.cpmk[m.kode]); }));
    var vK = R.rCpl.map(function (r) { return r1(r.avg); }).concat(R.rCpmk.map(function (r) { return r1(r.avg); }));
    if (charts.chMBar) charts.chMBar.destroy();
    $('#mhsBarT').textContent = 'Diagram batang CPL & CPMK: ' + (s.nama || s.nim);
    charts.chMBar = new Chart(document.getElementById('chMBar'), {type: 'bar', data: {labels: lab, datasets: [
      {label: s.nama || s.nim, data: vS, backgroundColor: vS.map(function (v) { return v >= S.thr ? '#2f7a3a' : '#d9534f'; }), borderRadius: 4, maxBarThickness: 38},
      {label: 'Rata-rata kelas', data: vK, backgroundColor: '#b9d8a8', borderRadius: 4, maxBarThickness: 38},
      {type: 'line', label: 'Batas tercapai (' + S.thr + ')', data: new Array(lab.length).fill(S.thr), borderColor: '#f2b705', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false, showLine: false, _thr: 1}]},
      options: {responsive: true, aspectRatio: 2.8, animation: false, scales: {y: {min: 0, max: 100, ticks: {stepSize: 20}}, x: {ticks: {font: {weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, font: {size: 11}}}}}});
    $('#btnPdfMhs').disabled = false; var ba = $('#btnPdfAll'); if (ba) ba.disabled = false;
  }

  /* ---------------- unduhan ---------------- */
  // kode kelas (A, B, A1, ...) dari kolom Kelas, baris "Kelas :" di berkas nilai, atau nama berkas nilai
  function kelasKode(s, bebas) { s = String(s || '').trim(); if (!s) return '';
    var m = /(?:^|[\s_\-.(])(?:kelas|kls|class)[\s_\-.:]*([A-Z]{1,2}\d{0,2})(?![A-Za-z0-9])/i.exec(s); if (m && !/^(fk|pend|s1|ipa)$/i.test(m[1])) return m[1].toUpperCase();
    if (!bebas) return ''; var tk = s.split(/[\s_\-.]+/).filter(Boolean), t = tk[tk.length - 1] || ''; return /^[A-Z]{1,2}\d{0,2}$/i.test(t) && !/^\d/.test(t) ? t.toUpperCase() : ''; }
  function kelasOf(g) { if (!g) return ''; var mt = g.meta || {}, k = kelasKode(mt.kelasKol, 1) || kelasKode(mt.kelas, 1); if (k) return k;
    var f = String(g.file || '').replace(/\.[A-Za-z0-9]+$/, ''), sia = /kelas\s+(.+?)\s+(?:mata\s*kuliah|matakuliah|mk)\b/i.exec(f);
    return sia ? kelasKode(sia[1], 1) : (kelasKode(f) || (/[_\s\-]([A-H]\d?)$/i.exec(f) || [])[1] || '').toUpperCase(); }
  // nama berkas unduhan: Capaian_CPL_CPMK_<kode>_<Nama-Mata-Kuliah>[_<kelas>][_tambahan].ext
  function fname(ext, extra) {
    var part = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' dan ').replace(/[^A-Za-z0-9]+/g, ' ').trim(); };
    var kode = part(S.mk.kode).replace(/\s+/g, ''), nama = part(S.mk.nama).replace(/\s+/g, '-'), ex = part(extra).replace(/\s+/g, '_');
    var kls = ex === 'format_nilai' ? '' : part(kelasOf(S.grade)).replace(/\s+/g, '');
    return [window.OBE_LANG === 'en' ? 'PLO_CLO_Attainment' : 'Capaian_CPL_CPMK', kode, nama].filter(Boolean).join('_') + (!kode && !nama ? '_MK' : '') + (kls ? '_' + kls : '') + (ex ? '_' + ex : '') + '.' + ext; }
  function template() {
    var kats = ['Praktikum', 'Tugas', 'Kuis', 'Afektif', 'UTS', 'UAS', 'Proyek'];
    var aoa = [['Nama Kelas', ':', S.mk.ta || ''], ['Mata Kuliah', ':', S.mk.nama || ''], ['No', 'NIM', 'Nama'].concat(kats)];
    for (var k = 1; k <= 3; k++) aoa.push([k, '', ''].concat(kats.map(function () { return ''; })));
    var wb = XLSX.utils.book_new(); var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{wch: 12}, {wch: 14}, {wch: 32}].concat(kats.map(function () { return {wch: 11}; }));
    XLSX.utils.book_append_sheet(wb, ws, 'Worksheet');
    var map = [['Petunjuk format nilai - ' + (S.mk.nama || '')], ['Skema AIS yang disarankan dari RPS: Skema ' + saranSkema()], ['Format sama dengan ekspor nilai SIA. Isi nilai 0-100. Jangan mengubah judul kolom.'], [], ['Kolom', 'Bobot dari RPS (%)', 'CPMK yang diukur', 'Penilaian RPS (minggu)']];
    kats.forEach(function (kt) { var its = S.items.filter(function (i) { return katOf(i.teknik || i.label) === kt; }); var cp = []; its.forEach(function (i) { i.refs.forEach(function (r) { if (cp.indexOf(r) < 0) cp.push(r); }); }); map.push([kt, r1(its.reduce(function (x, i) { return x + (+i.bobot || 0); }, 0)), cp.join(', '), its.map(function (i) { return i.minggu; }).join(', ')]); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(map), 'Petunjuk');
    XLSX.writeFile(wb, fname('xlsx', 'format_nilai'));
  }
  function exportXlsx() {
    var R = S.res, wb = XLSX.utils.book_new(), thr = S.thr;
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Mata kuliah', S.mk.nama], ['Kode', S.mk.kode], ['Program studi', S.mk.prodi], ['SKS', S.mk.sks], ['Semester', S.mk.semester], ['Tahun akademik / kelas', S.mk.ta], ['Dosen', S.mk.dosen], ['Skema penilaian', skemaTxt()], ['Batas tercapai', thr], ['Target ketuntasan kelas (%)', S.target], ['Jumlah mahasiswa', R.studs.length], ['Rata-rata nilai akhir', r1(R.naAvg)]]), 'Identitas');
    var rk = [['Jenis', 'Kode', 'Deskripsi', 'Bobot (%)', 'Rata-rata', 'Mhs tercapai', 'Jumlah mhs', '% tuntas', 'Status']];
    R.rCpl.forEach(function (r) { rk.push(['CPL', r.kode, r.desk, '', r1(r.avg), r.pass, r.n, r1(r.pct), status(r) ? 'Tercapai' : 'Belum tercapai']); });
    R.rCpmk.forEach(function (r) { rk.push(['CPMK', r.kode, r.desk, r1(R.W[r.kode]), r1(r.avg), r.pass, r.n, r1(r.pct), status(r) ? 'Tercapai' : 'Belum tercapai']); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rk), 'Rekap Kelas');
    var ph = ['No', 'NIM', 'Nama', 'Nilai akhir'].concat(R.cpmkA.map(function (m) { return m.kode; }), R.cplA.map(function (l) { return l.kode; }), ['CPL tercapai']);
    var pm = [ph].concat(R.studs.map(function (s, i) { return [i + 1, s.nim, s.nama, r1(s.na)].concat(R.cpmkA.map(function (m) { return r1(s.cpmk[m.kode]); }), R.cplA.map(function (l) { return r1(s.cpl[l.kode]); }), [R.cplA.filter(function (l) { return s.cpl[l.kode] >= thr; }).length + '/' + R.cplA.length]); }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pm), 'Per Mahasiswa');
    var bb = [['Kolom nilai', 'Bobot (%)', 'CPMK diukur']].concat(R.cols.map(function (c) { return [c.name, c.bobot, c.refs.join(', ')]; }));
    bb.push([]); bb.push(['CPMK', 'Bobot (%)', 'CPL didukung']); R.cpmkA.forEach(function (m) { bb.push([m.kode, r1(R.W[m.kode]), m.cpl.join(', ')]); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bb), 'Bobot');
    var dc = [['KodeMK', 'NamaMK', 'SKS', 'Semester', 'TahunKelas', 'Prodi', 'Fakultas', 'NIM', 'Nama', 'CPL', 'DeskripsiCPL', 'Nilai', 'BobotCPLdiMK']];
    var sw = R.cplA.reduce(function (a, l) { return a + R.cplW[l.kode]; }, 0);
    R.studs.forEach(function (st) { R.cplA.forEach(function (l) { dc.push([S.mk.kode, S.mk.nama, parseFloat(S.mk.sks) || 0, S.mk.semester, S.mk.ta, S.mk.prodi, S.mk.fakultas, st.nim, st.nama, l.kode, l.desk, r1(st.cpl[l.kode]), r1(R.cplW[l.kode] / (sw || 1) * 100)]); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dc), 'DataCPL');
    XLSX.writeFile(wb, fname('xlsx'));
  }
  var LOGO = null;
  fetch('logo-unmul.png').then(function (r) { return r.blob(); }).then(function (bl) { var fr = new FileReader(); fr.onload = function () { LOGO = fr.result; }; fr.readAsDataURL(bl); }).catch(function () {});
  var SAMPUL = null;
  fetch('sampul-p.jpg?v=1').then(function (r) { return r.blob(); }).then(function (bl) { var fr = new FileReader(); fr.onload = function () { SAMPUL = fr.result; }; fr.readAsDataURL(bl); }).catch(function () {});
  // halaman sampul laporan evaluasi prodi (A4 lanskap): kiri identitas, kanan ilustrasi
  function sampul(doc, prodi, fak, ta) {
    // sampul A4 potret: ilustrasi penuh, teks putih di bagian atas, pita putih berisi tanggal dan alamat di bawah
    doc.__sampul = true;
    var EN = window.OBE_LANG === 'en', T = function (a, b) { return EN ? b : a; };
    var tua = [17, 64, 34], kuning = [242, 183, 5];
    if (SAMPUL) doc.addImage(SAMPUL, 'JPEG', 0, 0, 210, 297); else { doc.setFillColor(tua[0], tua[1], tua[2]); doc.rect(0, 0, 210, 297, 'F'); }
    doc.setFillColor(255, 255, 255); doc.circle(32, 32, 15.5, 'F');
    if (LOGO) doc.addImage(LOGO, 'PNG', 20, 20, 24, 24);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(255, 255, 255); doc.text('UNIVERSITAS MULAWARMAN', 53, 30);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(222, 240, 226); doc.text(doc.splitTextToSize(String(fak || 'Fakultas Keguruan dan Ilmu Pendidikan').toUpperCase(), 140), 53, 36.5);
    doc.setFillColor(kuning[0], kuning[1], kuning[2]); doc.rect(18, 62, 36, 1.8, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(31); doc.setTextColor(255, 255, 255);
    var y = 80; [T('LAPORAN EVALUASI', 'EVALUATION REPORT'), T('KETERCAPAIAN', 'ON THE ATTAINMENT OF'), 'CPL & CPMK'].forEach(function (t) { doc.text(t, 18, y); y += 13; });
    doc.setTextColor(kuning[0], kuning[1], kuning[2]); doc.setFontSize(20); doc.text(T('PROGRAM STUDI', 'STUDY PROGRAM'), 18, y + 2); y += 11.5;
    doc.setTextColor(255, 255, 255); doc.setFontSize(18); var pl = doc.splitTextToSize(String(prodi || '').toUpperCase(), 175); doc.text(pl, 18, y); y += pl.length * 8 + 4;
    if (ta) { doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); var tw = doc.getTextWidth(ta); doc.setFillColor(kuning[0], kuning[1], kuning[2]); doc.roundedRect(18, y - 5.8, tw + 10, 9, 4.5, 4.5, 'F'); doc.setTextColor(43, 32, 0); doc.text(ta, 23, y); }
    var BL = T(['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']), now = new Date();
    doc.setFillColor(255, 255, 255); doc.rect(0, 263, 210, 34, 'F'); doc.setFillColor(kuning[0], kuning[1], kuning[2]); doc.rect(0, 261.6, 210, 1.6, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(tua[0], tua[1], tua[2]); doc.text((BL[now.getMonth()] + ' ' + now.getFullYear()).toUpperCase(), 18, 273);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 75, 62);
    doc.text([T('Program Studi ', '') + (prodi || '') + T('', ' Study Program'), String(fak || 'Fakultas Keguruan dan Ilmu Pendidikan'), 'Universitas Mulawarman'], 18, 279.5, {lineHeightFactor: 1.4});
  }
  // font laporan: Times (font standar PDF setara Times New Roman, bebas lisensi); semua setFont('helvetica') dialihkan ke Times
  function pdfDoc(orient, mg) {
    var J = window.jspdf.jsPDF; var d = new J({orientation: orient === 'p' ? 'portrait' : 'landscape', unit: 'mm', format: 'a4'}); d = window.OBE_PDF ? window.OBE_PDF(d) : d;
    var sf = d.setFont; d.setFont = function (n) { var a = [].slice.call(arguments); if (!n || /^helvetica$/i.test(n)) a[0] = 'times'; return sf.apply(this, a); }; d.setFont('times', 'normal');
    if (orient === 'p') { var ap = d.addPage; d.addPage = function () { return arguments.length || !d.__orient ? ap.apply(d, arguments) : ap.call(d, 'a4', d.__orient); }; }
    if (orient === 'p' || mg) {
      if (orient !== 'p') d.__mg = mg;
      var at = d.autoTable; d.autoTable = function (o) { o = Object.assign({}, o); var m = o.margin || {}; o.margin = Object.assign(mg ? {left: mg, right: mg, top: mg} : {left: 12, right: 12}, m, {bottom: Math.max(m.bottom || 0, mg || 16)}); return at.call(d, o); };
    }
    return d;
  }
  function kop(doc, prodi, fak, title, subtitle) {
    var w = doc.internal.pageSize.getWidth(), cx = w / 2, km = doc.__mg || 12, dy = doc.__mg ? doc.__mg - 6.4 : 0;
    if (LOGO) doc.addImage(LOGO, 'PNG', doc.__mg || 16, doc.__mg || 7, 24, 24);
    doc.setTextColor(0); doc.setFont('times', 'normal'); doc.setFontSize(12); doc.text('KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI', cx, 11 + dy, {align: 'center'});
    doc.setFont('times', 'bold'); doc.setFontSize(15); doc.text('UNIVERSITAS MULAWARMAN', cx, 17.5 + dy, {align: 'center'});
    doc.setFontSize(12.5); doc.text(String(fak || 'Fakultas Keguruan dan Ilmu Pendidikan').toUpperCase(), cx, 23.5 + dy, {align: 'center'});
    if (prodi) { doc.setFontSize(11.5); doc.text(('Program Studi ' + prodi).toUpperCase(), cx, 29 + dy, {align: 'center'}); }
    doc.setFont('times', 'normal'); doc.setFontSize(8.5);
    var addr = /keguruan/i.test(fak || 'keguruan') ? 'Jalan Muara Pahu, Kampus Gunung Kelua, Samarinda 75123  |  Laman: www.fkip.unmul.ac.id' : 'Kampus Gunung Kelua, Samarinda, Kalimantan Timur  |  Laman: www.unmul.ac.id';
    doc.text(addr, cx, (prodi ? 33.5 : 29) + dy, {align: 'center'});
    var ly = (prodi ? 36 : 31.5) + dy; doc.setDrawColor(0); doc.setLineWidth(0.9); doc.line(km, ly, w - km, ly); doc.setLineWidth(0.25); doc.line(km, ly + 1.2, w - km, ly + 1.2);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(31, 94, 42); doc.text(title, cx, ly + 8, {align: 'center'});
    var y = ly + 12; if (subtitle) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60); doc.text(subtitle, cx, y, {align: 'center'}); y += 5; }
    doc.setTextColor(36, 59, 39); return y + 1;
  }
  function miniHead(doc, title) { var w = doc.internal.pageSize.getWidth(), m = doc.__mg || 12, t = doc.__mg ? doc.__mg + 4 : 13; doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(31, 94, 42); doc.text(title, m, t); doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.8); doc.line(m, t + 2.5, w - m, t + 2.5); doc.setTextColor(36, 59, 39); return t + 7; }
  function identRows() { return [['Mata kuliah', (S.mk.nama || '-') + (S.mk.kode ? ' (' + S.mk.kode + ')' : '')], ['SKS / Semester', (S.mk.sks || '-') + ' SKS / Semester ' + (S.mk.semester || '-')], ['Tahun akademik / kelas', S.mk.ta || '-'], ['Dosen pengampu', S.mk.dosen || '-'], ['Skema penilaian', skemaTxt()], ].concat(S.res && S.res.pend && S.res.pend.length ? [['Catatan', 'Komponen ' + S.res.pend.join(', ') + ' masih kosong untuk semua mahasiswa dan dihitung 0']] : []).concat([['Kriteria', 'Tercapai bila nilai >= ' + S.thr + '; kelas tercapai bila rata-rata >= ' + S.thr + ' dan >= ' + S.target + '% mahasiswa tuntas']]); }
  function addChart(doc, id, cx, y, maxW, maxH) { var c = document.getElementById(id); if (!c || !c.width || !c.height) return 0; var r = c.height / c.width, w = maxW, h = w * r; if (h > maxH) { h = maxH; w = h / r; } doc.addImage(jpg(c), 'JPEG', cx - w / 2, y, w, h); return h; }
  function jpg(c) { var t = document.createElement('canvas'); t.width = c.width; t.height = c.height; var x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t.width, t.height); x.drawImage(c, 0, 0); return t.toDataURL('image/jpeg', 0.88); }
  function chartImg(id) { var c = document.getElementById(id); return c ? c.toDataURL('image/png', 1) : null; }
  var head = {fillColor: [47, 122, 58], textColor: 255, fontStyle: 'bold'};
  var stCol = function (idx) { return function (d) { if (d.section === 'body' && d.column.index === idx) d.cell.styles.textColor = /^(Tercapai|Achieved)/.test(d.cell.raw) ? [31, 94, 42] : /diukur|measured/i.test(d.cell.raw) ? [120, 130, 122] : [180, 64, 46]; }; };

  /* ---------------- evaluasi: analisis SWOT & rencana tindak lanjut ---------------- */
  var ENL = window.OBE_LANG === 'en';
  function L(a, b) { return ENL ? (window.OBE_T || String)(b) : a; }
  function susunEvaluasi() {
    var R = S.res, thr = S.thr, tg = S.target, o = {s: [], w: [], o: [], t: []}, rtl = [];
    var all = R.rCpl.map(function (r) { return Object.assign({j: 'CPL'}, r); }).concat(R.rCpmk.map(function (r) { return Object.assign({j: 'CPMK'}, r); }));
    var ok = all.filter(status).sort(function (a, b) { return b.avg - a.avg; }), no = all.filter(function (r) { return !status(r); }).sort(function (a, b) { return a.avg - b.avg; });
    var n = R.studs.length || 1, okCpl = R.rCpl.filter(status).length;
    var naSd = Math.sqrt(R.studs.reduce(function (a, s) { return a + Math.pow(s.na - R.naAvg, 2); }, 0) / n);
    var belum = R.studs.filter(function (s) { return R.cplA.some(function (l) { return !(s.cpl[l.kode] >= thr); }); }).length;
    var unggul = R.studs.filter(function (s) { return R.cplA.length && R.cplA.every(function (l) { return s.cpl[l.kode] >= 80; }); }).length;
    var kosong = R.studs.filter(function (s) { return s.miss > R.pend.length; }).length;
    var cols = (R.colAvg || []).slice().sort(function (a, b) { return a.avg - b.avg; }), low = cols.length > 1 ? cols[0] : null;
    // Kekuatan
    if (R.rCpl.length && okCpl === R.rCpl.length) o.s.push(L('Seluruh CPL yang dibebankan pada mata kuliah ini (' + R.rCpl.length + ') tercapai di tingkat kelas.', 'All CPL assigned to this course (' + R.rCpl.length + ') are attained at class level.'));
    ok.slice(0, 3).forEach(function (r) { o.s.push(L(r.kode + ' tercapai dengan rata-rata ' + fmt(r.avg) + ' dan ' + fmt(r.pct) + '% mahasiswa tuntas.', r.kode + ' is attained with an average of ' + fmt(r.avg) + ' and ' + fmt(r.pct) + '% of students passing.')); });
    if (R.naAvg >= thr) o.s.push(L('Rata-rata nilai akhir kelas ' + fmt(R.naAvg) + ', di atas batas tercapai (' + thr + ').', 'The class final-grade average is ' + fmt(R.naAvg) + ', above the attainment threshold (' + thr + ').'));
    if (!o.s.length && all.length) { var hi = all.slice().sort(function (a, b) { return b.avg - a.avg; })[0]; o.s.push(L('Capaian tertinggi ada pada ' + hi.kode + ' (rata-rata ' + fmt(hi.avg) + ').', 'The highest attainment is in ' + hi.kode + ' (average ' + fmt(hi.avg) + ').')); }
    // Kelemahan
    no.forEach(function (r) { o.w.push(L(r.kode + ' belum tercapai: rata-rata ' + fmt(r.avg) + ', ' + fmt(r.pct) + '% mahasiswa tuntas (target ' + tg + '%).', r.kode + ' is not yet attained: average ' + fmt(r.avg) + ', ' + fmt(r.pct) + '% of students passing (target ' + tg + '%).')); });
    if (!no.length && all.length) { var lo = all.slice().sort(function (a, b) { return a.avg - b.avg; })[0]; o.w.push(L('Semua CPL dan CPMK tercapai; capaian terendah ada pada ' + lo.kode + ' (rata-rata ' + fmt(lo.avg) + ') dan perlu dijaga.', 'All CPL and CPMK are attained; the lowest is ' + lo.kode + ' (average ' + fmt(lo.avg) + ') and needs attention.')); }
    if (low) o.w.push(L('Komponen penilaian dengan rata-rata terendah: ' + low.name + ' (' + fmt(low.avg) + ').', 'Assessment component with the lowest average: ' + low.name + ' (' + fmt(low.avg) + ').'));
    if (R.pend.length) o.w.push(L('Komponen ' + R.pend.join(', ') + ' belum dinilai sehingga dihitung 0.', 'Component(s) ' + R.pend.join(', ') + ' have not been graded and are counted as 0.'));
    // Peluang
    if (unggul) o.o.push(L(unggul + ' mahasiswa mencapai seluruh CPL dengan nilai >= 80 dan dapat dilibatkan sebagai tutor sebaya.', unggul + ' students attain every CPL with scores >= 80 and can serve as peer tutors.'));
    var okM = ok.filter(function (r) { return r.j === 'CPMK'; }), noM = no.filter(function (r) { return r.j === 'CPMK'; });
    if (okM.length && noM.length) o.o.push(L('Strategi pembelajaran yang berhasil pada ' + okM[0].kode + ' dapat diterapkan untuk memperkuat ' + noM.map(function (r) { return r.kode; }).join(', ') + '.', 'The successful learning strategy for ' + okM[0].kode + ' can be applied to strengthen ' + noM.map(function (r) { return r.kode; }).join(', ') + '.'));
    o.o.push(L('Hasil evaluasi ini dapat menjadi dasar penyempurnaan RPS, instrumen penilaian, dan rubrik pada semester berikutnya.', 'These results can inform improvements to the RPS, assessment instruments, and rubrics next semester.'));
    o.o.push(L('Capaian CPL mata kuliah ini dapat digabung ke capaian CPL prodi (menu CPL Prodi) untuk pemantauan kurikulum.', 'This course CPL attainment can be combined into the program CPL attainment (Program CPL menu) for curriculum monitoring.'));
    // Ancaman
    if (belum) o.t.push(L(belum + ' mahasiswa (' + fmt(belum / n * 100) + '%) belum mencapai batas pada sedikitnya satu CPL; bila tidak ditindaklanjuti dapat menurunkan capaian CPL prodi.', belum + ' students (' + fmt(belum / n * 100) + '%) have not reached the threshold on at least one CPL; without follow-up this may lower program CPL attainment.'));
    if (naSd >= 15) o.t.push(L('Sebaran nilai akhir lebar (simpangan baku ' + fmt(naSd) + '), menandakan kesenjangan kemampuan antarmahasiswa.', 'Final grades are widely spread (standard deviation ' + fmt(naSd) + '), indicating ability gaps between students.'));
    if (kosong) o.t.push(L(kosong + ' mahasiswa memiliki nilai kosong yang dihitung 0.', kosong + ' students have missing grades counted as 0.'));
    if (!o.t.length) o.t.push(L('Belum tampak ancaman berarti dari data nilai; perhatikan faktor luar seperti kehadiran, beban studi, dan kesiapan sarana.', 'No significant threat appears in the grade data; watch external factors such as attendance, study load, and facilities.'));
    // Rencana tindak lanjut
    var sem = L('Semester berikutnya', 'Next semester'), pj = L('Dosen pengampu', 'Course lecturer(s)'), tgt = L('Rata-rata >= ' + thr + ' dan >= ' + tg + '% mahasiswa tuntas', 'Average >= ' + thr + ' and >= ' + tg + '% of students passing');
    no.forEach(function (r) {
      var temuan = L(r.kode + ' belum tercapai (rata-rata ' + fmt(r.avg) + '; ' + fmt(r.pct) + '% tuntas)', r.kode + ' not yet attained (average ' + fmt(r.avg) + '; ' + fmt(r.pct) + '% passing)');
      if (r.j === 'CPMK') rtl.push([temuan, L('Tinjau materi dan strategi pembelajaran untuk ' + r.kode + '; tambah latihan dan umpan balik formatif; periksa kesesuaian soal/rubrik dengan Sub-CPMK.', 'Review the content and learning strategy for ' + r.kode + '; add practice and formative feedback; check that test items/rubrics match the Sub-CPMK.'), tgt, sem, pj]);
      else { var dk = R.cpmkA.filter(function (m) { return m.cpl.indexOf(r.kode) >= 0; }).map(function (m) { return m.kode; }).join(', '); rtl.push([temuan, L('Perkuat CPMK pendukung' + (dk ? ' (' + dk + ')' : '') + ' dan selaraskan bobot penilaiannya.', 'Strengthen the supporting CPMK' + (dk ? ' (' + dk + ')' : '') + ' and align their assessment weights.'), tgt, sem, L('Dosen pengampu / tim mata kuliah', 'Course lecturer(s) / course team')]); }
    });
    if (belum) rtl.push([L(belum + ' mahasiswa belum mencapai batas pada sedikitnya satu CPL', belum + ' students below the threshold on at least one CPL'), L('Berikan remedial, tugas perbaikan, atau pendampingan terarah sesuai CPL yang belum tercapai.', 'Provide remedial work, improvement tasks, or targeted mentoring for the unattained CPL.'), L('Setiap mahasiswa mencapai nilai >= ' + thr + ' pada setiap CPL', 'Every student scores >= ' + thr + ' on every CPL'), L('Sebelum nilai akhir ditetapkan', 'Before final grades are set'), pj]);
    if (low && low.avg < thr) rtl.push([L('Rata-rata komponen ' + low.name + ' rendah (' + fmt(low.avg) + ')', 'Low average on ' + low.name + ' (' + fmt(low.avg) + ')'), L('Analisis butir soal/rubrik ' + low.name + '; sesuaikan tingkat kesulitan dan berikan latihan serupa sebelumnya.', 'Analyse the ' + low.name + ' items/rubric; adjust difficulty and provide similar practice beforehand.'), L('Rata-rata komponen >= ' + thr, 'Component average >= ' + thr), sem, pj]);
    if (!no.length) rtl.push([L('Semua CPL dan CPMK tercapai', 'All CPL and CPMK attained'), L('Dokumentasikan praktik baik dan pertimbangkan menaikkan target ketuntasan.', 'Document good practices and consider raising the pass target.'), L('Capaian tetap atau lebih tinggi', 'Attainment maintained or higher'), sem, pj]);
    rtl.push([L('Hasil evaluasi mata kuliah', 'Course evaluation results'), L('Perbarui RPS, instrumen, dan rubrik penilaian berdasarkan temuan di atas; laporkan ke program studi.', 'Update the RPS, instruments, and rubrics based on the findings above; report to the study program.'), L('RPS hasil revisi tersedia', 'Revised RPS available'), L('Awal semester berikutnya', 'Start of next semester'), L('Dosen pengampu / tim mata kuliah', 'Course lecturer(s) / course team')]);
    S.ev = {s: o.s.join('\n'), w: o.w.join('\n'), o: o.o.join('\n'), t: o.t.join('\n'), rtl: rtl};
  }
  var RTL_H = function () { return [L('Temuan', 'Finding'), L('Rencana tindakan', 'Action plan'), L('Target / indikator', 'Target / indicator'), L('Waktu', 'Timeline'), L('Penanggung jawab', 'Person in charge')]; };
  function renderEvaluasi() {
    var E = S.ev; if (!E) return;
    ['s', 'w', 'o', 't'].forEach(function (k) { var t = $('#ev_' + k); t.value = E[k]; t.oninput = function () { E[k] = t.value; }; });
    $('#tblRtl').innerHTML = '<thead><tr><th class="c">No</th>' + RTL_H().map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '<th class="noprint"></th></tr></thead><tbody>' +
      E.rtl.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td>' + r.map(function (c, j) { return '<td><textarea class="t rtl" data-i="' + i + '" data-j="' + j + '" rows="3">' + esc(c) + '</textarea></td>'; }).join('') + '<td class="noprint"><button class="btn o rtlDel" data-i="' + i + '" title="' + esc(L('Hapus baris', 'Delete row')) + '"><i class="fa fa-trash"></i></button></td></tr>'; }).join('') + '</tbody>';
    $$('#tblRtl textarea').forEach(function (t) { t.oninput = function () { E.rtl[+t.dataset.i][+t.dataset.j] = t.value; }; });
    $$('#tblRtl .rtlDel').forEach(function (b) { b.onclick = function () { E.rtl.splice(+b.dataset.i, 1); renderEvaluasi(); }; });
  }
  function pdfEvaluasi(doc) {
    var E = S.ev; if (!E) return;
    doc.addPage(); var y = miniHead(doc, L('Evaluasi: Analisis SWOT dan Rencana Tindak Lanjut - ', 'Evaluation: SWOT Analysis and Follow-up Plan - ') + (S.mk.nama || ''));
    var bul = function (t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '\u2022 ' + x; }).join('\n') || '-'; };
    var cs = {0: {cellWidth: KW / 2}, 1: {cellWidth: KW / 2}}, st = {fontSize: 8.5, cellPadding: 2.2, valign: 'top'};
    doc.autoTable({startY: y, head: [[L('Kekuatan (Strengths)', 'Strengths'), L('Kelemahan (Weaknesses)', 'Weaknesses')]], body: [[bul(E.s), bul(E.w)]], headStyles: head, styles: st, columnStyles: cs});
    doc.autoTable({startY: doc.lastAutoTable.finalY + 3, head: [[L('Peluang (Opportunities)', 'Opportunities'), L('Ancaman (Threats)', 'Threats')]], body: [[bul(E.o), bul(E.t)]], headStyles: {fillColor: [242, 183, 5], textColor: [43, 32, 0], fontStyle: 'bold'}, styles: st, columnStyles: cs});
    var yy = doc.lastAutoTable.finalY + 8; if (yy > KB - 22) { doc.addPage(); yy = miniHead(doc, L('Rencana Tindak Lanjut - ', 'Follow-up Plan - ') + (S.mk.nama || '')); }
    else { doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(31, 94, 42); doc.text(L('Rencana Tindak Lanjut', 'Follow-up Plan'), KM, yy); doc.setTextColor(36, 59, 39); doc.setFont('helvetica', 'normal'); yy += 2.5; }
    doc.autoTable({startY: yy, head: [['No'].concat(RTL_H())], body: E.rtl.map(function (r, i) { return [i + 1].concat(r.map(function (c) { return c || '-'; })); }), headStyles: head, styles: {fontSize: 8, cellPadding: 1.6, valign: 'top'}, columnStyles: {0: {cellWidth: 8, halign: 'center'}, 1: {cellWidth: 56}, 2: {cellWidth: 83}, 3: {cellWidth: 43}, 4: {cellWidth: 27}, 5: {cellWidth: 29.2}}});
  }
  // keterkaitan CPL - CPMK - Sub-CPMK pada laporan mata kuliah (lanskap)
  // bobot Sub-CPMK dari bobot per pertemuan (Rencana Pembelajaran Mingguan RPS): bobot CPMK dibagi menurut jumlah bobot
  // pertemuan yang menilai tiap Sub-CPMK. Pertemuan yang menilai beberapa Sub-CPMK dibagi rata; pertemuan tanpa Sub-CPMK tertentu tidak dibagikan.
  function subNo(s) { var m = /(\d+)\.(\d+)/.exec(String(s && s.kode != null ? s.kode : s)); return m ? +m[1] + '.' + +m[2] : null; }
  function subNoDi(c, sb) { var n = (/(\d+)\s*$/.exec(c.kode) || [])[1], x = subNo(sb); if (x) return x; var m = /(\d+)\s*$/.exec(String(sb.kode || '')); return n && m ? +n + '.' + +m[1] : null; }
  function bobotSub(c) {
    var R = S.res, n = (/(\d+)\s*$/.exec(c.kode) || [])[1], raw = {}, tot = 0, ada = 0; if (!n || !R || !(R.W[c.kode] > 0)) return null;
    (S.items || []).forEach(function (it) {
      if (!(it.bobot > 0) || !it.refs || it.refs.indexOf(c.kode) < 0) return;
      var sh = it.bobot / it.refs.length; tot += sh;
      var ss = (it.srefs || []).map(subNo).filter(function (x, i, a) { return x && x.split('.')[0] === String(+n) && a.indexOf(x) === i; });
      if (!ss.length) return; ada = 1; ss.forEach(function (x) { raw[x] = (raw[x] || 0) + sh / ss.length; });
    });
    if (!ada || !tot) return null; var o = {}; Object.keys(raw).forEach(function (x) { o[x] = R.W[c.kode] * raw[x] / tot; }); return o;
  }
  function subKode(s) { var k = String(s.kode || '').trim(); return /^sub/i.test(k) ? k : 'Sub-CPMK ' + k; }
  function kurSegarkan() { try { var kk = localStorage.getItem(KUR_LS); P.kur = kk ? JSON.parse(kk) : null; } catch (e) {} }
  var KM = 25.4, KR = 297 - KM, KW = 297 - 2 * KM, KB = 210 - KM;
  // narasi laporan mata kuliah (lanskap): 12 pt rata kiri-kanan, pindah halaman otomatis dengan judul lanjutan
  function narasiMk(doc, judul) {
    var o = {y: 0}, gaya = function (st) { doc.setFont('helvetica', st.b ? 'bold' : 'normal'); doc.setFontSize(st.fs); doc.setTextColor(st.c[0], st.c[1], st.c[2]); }, kini = null;
    o.br = function (y) { if (y > KB - 0.5) { doc.addPage(); y = miniHead(doc, judul + ' (lanjutan)') + 3; if (kini) gaya(kini); } return y; };
    o.tulis = function (t, st, y) { kini = st; gaya(st); return st.kiri ? tulisKiri(doc, t, KM + (st.hang || 0), KW - (st.hang || 0), y, st.lh, o.br) : tulisRata(doc, t, KM, KW, y, st.lh, st.ind || 0, st.hang || 0, o.br); };
    return o;
  }
  function tulisKiri(doc, t, x, w, y, lh, br) { doc.splitTextToSize(String(t), w).forEach(function (l) { y = br(y); doc.text(l, x, y); y += lh; }); return y; }
  var GJ = {fs: 12, lh: 5.6, b: 1, kiri: 1, c: [31, 94, 42]}, GN = {fs: 12, lh: 5.6, ind: 12.5, c: [36, 59, 39]}, GP = {fs: 10, lh: 4.6, kiri: 1, c: [36, 59, 39]}, GC = {fs: 9, lh: 3.9, c: [92, 115, 95]};
  function pdfPeta(doc) {
    kurSegarkan();
    var R = S.res, nm = S.mk.nama || '', W = KW, y;
    var sw = R.cplA.reduce(function (x, l) { return x + R.cplW[l.kode]; }, 0), rps = {}; R.cplA.forEach(function (l) { rps[cplCode(l.kode)] = R.cplW[l.kode] / (sw || 1) * 100; });
    var km = typeof kurMk === 'function' ? kurMk(nm) : null, kur = {}; if (km) Object.keys(km.cpl).forEach(function (k) { kur[cplCode(k)] = km.cpl[k]; });
    var cpmkOf = function (k) { return S.cpmk.filter(function (c) { return (c.cpl || []).some(function (x) { return cplCode(x) === k; }) && R.W[c.kode] > 0; }); };
    var deskL = function (k) { var b = P.kur ? P.kur.cpl.filter(function (c) { return cplCode(c.kode) === k; })[0] : null; if (b && b.desk) return b.desk; var a = R.cplA.filter(function (l) { return cplCode(l.kode) === k; })[0]; return a ? a.desk || '' : ''; };
    // 1. semua CPL prodi + bobot
    doc.addPage(); y = miniHead(doc, (P.kur ? L('CPL Program Studi dan Bobotnya pada Mata Kuliah - ', 'Study Program PLOs and Their Weights in the Course - ') : L('CPL yang Didukung Mata Kuliah - ', 'PLOs Supported by the Course - ')) + nm);
    var kodeAll = (P.kur ? P.kur.cpl.map(function (c) { return cplCode(c.kode); }) : []);
    R.cplA.forEach(function (l) { var k = cplCode(l.kode); if (kodeAll.indexOf(k) < 0) kodeAll.push(k); });
    var ket = function (k) { var a = kur[k] != null, b = rps[k] > 0; if (a && b) return kur[k] > 0 && Math.abs(kur[k] - rps[k]) >= 10 ? L('Dibebankan dan diukur; bobot RPS berbeda dari kurikulum', 'Assigned and measured; RPS weight differs from the curriculum') : L('Dibebankan dan diukur', 'Assigned and measured'); if (a) return L('Dibebankan di kurikulum, belum diukur di RPS', 'Assigned in the curriculum, not yet measured in the RPS'); if (b) return km ? L('Diukur di RPS, tidak tercantum di kurikulum', 'Measured in the RPS, not listed in the curriculum') : L('Diukur di RPS', 'Measured in the RPS'); return L('Tidak dibebankan pada mata kuliah ini', 'Not assigned to this course'); };
    var pk = function (v) { return v == null ? '-' : v === 0 ? 'v' : fmt(v) + '%'; };
    if (P.kur) {
    doc.autoTable({startY: y, head: [[L('CPL', 'PLO'), L('Deskripsi', 'Description'), L('Bobot di kurikulum', 'Curriculum weight'), L('Bobot di RPS', 'RPS weight'), L('CPMK pendukung', 'Supporting CLOs'), L('Keterangan', 'Remarks')]], body: kodeAll.map(function (k) { return [k, deskL(k), pk(kur[k]), rps[k] > 0 ? fmt(rps[k]) + '%' : '-', cpmkOf(k).map(function (c) { return c.kode; }).join(', ') || '-', ket(k)]; }), headStyles: head, styles: {fontSize: 8, cellPadding: 1.5, valign: 'top'}, columnStyles: {0: {cellWidth: 18, fontStyle: 'bold'}, 1: {cellWidth: 120}, 2: {cellWidth: 24, halign: 'center'}, 3: {cellWidth: 22, halign: 'center'}, 4: {cellWidth: 32, halign: 'center'}},
      didParseCell: function (d) { if (d.section !== 'body') return; var t = d.row.raw[5]; if (/^(Tidak|Not assigned)/.test(t)) d.cell.styles.textColor = [140, 150, 142]; else if (d.column.index === 5 && /belum|tidak tercantum|berbeda|not yet|not listed|differs/.test(t)) d.cell.styles.textColor = [176, 92, 18]; else if (d.column.index === 5) d.cell.styles.textColor = [31, 94, 42]; }});
    } else {
      doc.autoTable({startY: y, head: [[L('CPL', 'PLO'), L('Deskripsi', 'Description'), L('Bobot di RPS', 'RPS weight'), L('CPMK pendukung', 'Supporting CLOs')]], body: kodeAll.map(function (k) { return [k, deskL(k), fmt(rps[k] || 0) + '%', cpmkOf(k).map(function (c) { return c.kode; }).join(', ') || '-']; }), headStyles: head, styles: {fontSize: 8, cellPadding: 1.5, valign: 'top'}, columnStyles: {0: {cellWidth: 20, fontStyle: 'bold'}, 2: {cellWidth: 26, halign: 'center'}, 3: {cellWidth: 50}}});
    }
    var cat = P.kur ? (km ? L('Bobot di kurikulum: persentase kaitan mata kuliah ' + nm + ' dengan CPL menurut matriks MK-CPL dokumen kurikulum (' + (P.kur.nama || '') + '); "v" = ditandai tanpa persentase. ', 'Curriculum weight: the percentage linking the course ' + nm + ' to each PLO in the course-PLO matrix of the curriculum document (' + (P.kur.nama || '') + '); "v" = marked without a percentage. ') : L('Mata kuliah ' + nm + ' tidak ditemukan pada matriks MK-CPL dokumen kurikulum (' + (P.kur.nama || '') + '), sehingga bobot kurikulum tidak dapat ditampilkan. ', 'The course ' + nm + ' was not found in the course-PLO matrix of the curriculum document (' + (P.kur.nama || '') + '), so curriculum weights cannot be shown. ')) : L('Tabel ini memuat CPL yang didukung mata kuliah ' + nm + ' menurut RPS. Untuk menampilkan semua CPL prodi beserta persentase kaitannya menurut kurikulum, unggah dokumen kurikulum (opsional) sebelum mengunduh laporan. ', 'This table lists the PLOs supported by the course ' + nm + ' according to the RPS. To show all study program PLOs with their curriculum percentages, upload the curriculum document (optional) before downloading the report. ');
    cat += L('Bobot di RPS: proporsi bobot penilaian yang mengukur CPL tersebut pada mata kuliah ini.', 'RPS weight: the share of the assessment weight that measures the PLO in this course.');
    narasiMk(doc, L('CPL Program Studi - ', 'Study Program PLOs - ') + nm).tulis(cat, GC, doc.lastAutoTable.finalY + 5); doc.setTextColor(36, 59, 39);
    // 2. narasi
    doc.addPage(); var hN = L('Uraian CPL, CPMK, dan Sub-CPMK - ', 'PLO, CLO, and Sub-CLO Descriptions - ') + nm; y = miniHead(doc, hN) + 3;
    var adaBs = 0, NU = narasiMk(doc, hN), tulis = function (t, st, hang) { y = NU.tulis(t, hang ? Object.assign({}, st, {hang: hang}) : st, y) + (st === GN ? 1.6 : 0.6); };
    R.cplA.forEach(function (l) {
      var k = cplCode(l.kode), cs = cpmkOf(k);
      if (y + 14 > KB) y = KB; tulis(k + '. ' + (deskL(k) || l.desk), GJ);
      var dc = daftar(cs.map(function (c) { return c.kode; }));
      tulis(L((km && kur[k] != null ? 'Menurut kurikulum, ' + k + ' dibebankan pada mata kuliah ' + nm + (kur[k] ? ' sebesar ' + fmt(kur[k]) + '%' : '') + '. ' : '') + 'Dalam RPS, ' + k + ' mendapat ' + fmt(rps[k]) + '% dari bobot penilaian mata kuliah ini dan dijabarkan ke dalam ' + (cs.length ? cs.length + ' CPMK: ' + dc + '.' : 'CPMK yang belum dipetakan.'),
        (km && kur[k] != null ? 'According to the curriculum, ' + k + ' is assigned to the course ' + nm + (kur[k] ? ' with a weight of ' + fmt(kur[k]) + '%' : '') + '. ' : '') + 'In the RPS, ' + k + ' receives ' + fmt(rps[k]) + '% of the assessment weight of this course and is broken down into ' + (cs.length ? cs.length + (cs.length > 1 ? ' CLOs: ' : ' CLO: ') + dc + '.' : 'CLOs that have not been mapped yet.')), GN);
      if (cs.length) {
        // tabel CPMK dan Sub-CPMK: baris CPMK berlatar hijau muda dengan kode tebal, Sub-CPMK menjorok di bawahnya
        var tb = []; cs.forEach(function (c) { tb.push({j: 'c', r: [c.kode, c.desk || '-', fmt(R.W[c.kode]) + '%']}); var bs = bobotSub(c); if (bs) adaBs = 1; (c.subs || []).forEach(function (sb) { var v = bs ? bs[subNoDi(c, sb)] : null; tb.push({j: 's', r: [subKode(sb), sb.desk || '-', v > 0 ? fmt(v) + '%' : '-']}); }); });
        doc.autoTable({startY: y - 1, head: [[L('Kode', 'Code'), L('Uraian CPMK dan Sub-CPMK', 'CLO and Sub-CLO description'), L('Bobot', 'Weight')]], body: tb.map(function (t) { return t.r; }), headStyles: head, theme: 'grid',
          styles: {fontSize: 10, cellPadding: 1.6, valign: 'top', lineColor: [214, 232, 206], lineWidth: 0.2, textColor: [36, 59, 39]}, columnStyles: {0: {cellWidth: 34}, 2: {cellWidth: 20, halign: 'center'}},
          didParseCell: function (d) { if (d.section !== 'body') return; var t = tb[d.row.index]; if (t.j === 'c') { d.cell.styles.fillColor = [238, 246, 234]; if (d.column.index !== 1) d.cell.styles.fontStyle = 'bold'; if (d.column.index === 0) d.cell.styles.textColor = [31, 94, 42]; } else { d.cell.styles.fillColor = [255, 255, 255]; if (d.column.index === 0) d.cell.styles.cellPadding = {top: 1.6, bottom: 1.6, left: 5, right: 1.6}; } }});
        y = doc.lastAutoTable.finalY + 7;
      } else y += 3;
    });
    var tanpa = S.cpmk.filter(function (c) { return R.W[c.kode] > 0 && !(c.cpl || []).length; });
    if (adaBs) y = NU.tulis(L('Bobot Sub-CPMK dihitung dari kolom Bobot (%) per pertemuan pada Rencana Pembelajaran Mingguan RPS: bobot CPMK dibagi menurut jumlah bobot pertemuan yang menilai tiap Sub-CPMK. Bila semua pertemuan menyebut Sub-CPMK-nya, jumlah bobot Sub-CPMK sama dengan bobot CPMK induknya. Tanda "-" berarti Sub-CPMK tersebut tidak dinilai pada pertemuan mana pun.', 'Sub-CLO weights are derived from the per-meeting Weight (%) column of the RPS weekly learning plan: each CLO weight is divided according to the total weight of the meetings that assess each Sub-CLO. When every meeting names its Sub-CLO, the Sub-CLO weights add up to the weight of their parent CLO. A "-" means the Sub-CLO is not assessed in any meeting.'), GC, y) + 2;
    if (tanpa.length) tulis(L('CPMK yang belum dikaitkan dengan CPL: ', 'CLOs not yet linked to a PLO: ') + tanpa.map(function (c) { return c.kode; }).join(', ') + '.', GP);
    // 3. peta keterkaitan
    doc.addPage(); y = miniHead(doc, L('Peta Keterkaitan CPL - CPMK - Sub-CPMK - ', 'PLO - CLO - Sub-CLO Linkage Map - ') + nm);
    var L1 = R.cplA.map(function (l) { return {k: cplCode(l.kode), d: deskL(cplCode(l.kode)) || l.desk}; });
    var L2 = S.cpmk.filter(function (c) { return R.W[c.kode] > 0; }), L3 = [];
    L2.forEach(function (c) { (c.subs || []).forEach(function (sb) { L3.push({k: subKode(sb), d: sb.desk || '', p: c.kode}); }); });
    var ada3 = L3.length > 0, top = y + 8, bot = KB - 6;
    var BW = ada3 ? 74 : 111.5, X = ada3 ? [KM, KM + BW + 12.1, KR - BW] : [KM, KR - BW];
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(31, 94, 42);
    ['CPL', 'CPMK', 'Sub-CPMK'].slice(0, ada3 ? 3 : 2).forEach(function (t, i) { doc.text(t, X[i] + BW / 2, y + 3, {align: 'center'}); });
    var tata = function (list, xi) { var n = list.length || 1, slot = Math.min(24, (bot - top) / n), h = Math.max(6, Math.min(16, slot - 2.5)), y0 = top + ((bot - top) - slot * n) / 2; list.forEach(function (it, i) { it.x = X[xi]; it.h = h; it.y = y0 + slot * i + (slot - h) / 2; }); };
    tata(L1, 0);
    if (ada3) {
      // baris kanan: Sub-CPMK, ditambah satu baris kosong untuk CPMK yang tidak punya Sub-CPMK; CPMK diletakkan sejajar dengan Sub-CPMK-nya
      var baris = []; L2.forEach(function (c) { var ss = L3.filter(function (s) { return s.p === c.kode; }); if (ss.length) baris = baris.concat(ss); else baris.push({kosong: 1, p: c.kode}); });
      tata(baris, 2); L2.forEach(function (c) { var rr = baris.filter(function (r) { return r.p === c.kode; }), y1 = rr[0].y, y2 = rr[rr.length - 1].y + rr[rr.length - 1].h, h = Math.min(Math.max(rr[0].h, 12), y2 - y1); c.x = X[1]; c.h = h; c.y = (y1 + y2) / 2 - h / 2; });
    } else tata(L2, 1);
    var garis = function (a, b) { doc.setDrawColor(120, 170, 120); doc.setLineWidth(0.35); doc.line(a.x + BW, a.y + a.h / 2, b.x, b.y + b.h / 2); };
    L2.forEach(function (c) { (c.cpl || []).forEach(function (k) { var a = L1.filter(function (l) { return l.k === cplCode(k); })[0]; if (a) garis(a, c); }); });
    L3.forEach(function (s) { var c = L2.filter(function (x) { return x.kode === s.p; })[0]; if (c) garis(c, s); });
    var kotak = function (it, kode, desk, warna) {
      doc.setFillColor(warna[0], warna[1], warna[2]); doc.setDrawColor(47, 122, 58); doc.setLineWidth(0.3); doc.roundedRect(it.x, it.y, BW, it.h, 1.5, 1.5, 'FD');
      var fs = it.h < 9 ? 6.3 : 7; doc.setFontSize(fs); doc.setFont('helvetica', 'bold'); doc.setTextColor(31, 94, 42); var kw = doc.getTextWidth(kode + '  ');
      doc.text(kode, it.x + 1.8, it.y + 3.2); doc.setFont('helvetica', 'normal'); doc.setTextColor(36, 59, 39);
      var maxL = Math.max(1, Math.floor((it.h - 1.5) / (fs * 0.42))), ls = doc.splitTextToSize(desk || '', BW - 3.6 - kw);
      if (ls.length > maxL) { ls = ls.slice(0, maxL); ls[maxL - 1] = ls[maxL - 1].replace(/\s*\S*$/, '') + '...'; }
      doc.text(ls, it.x + 1.8 + kw, it.y + 3.2, {lineHeightFactor: 1.2});
    };
    L1.forEach(function (l) { kotak(l, l.k, l.d, [232, 244, 228]); });
    L2.forEach(function (c) { kotak(c, c.kode, c.desk, [255, 248, 222]); });
    L3.forEach(function (s) { kotak(s, s.k.replace(/^Sub-CPMK\s*/i, ''), s.d, [255, 255, 255]); });
    if (!ada3) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(92, 115, 95); doc.text(L('Sub-CPMK tidak terbaca dari RPS, sehingga peta hanya menampilkan CPL dan CPMK.', 'No Sub-CLOs were read from the RPS, so the map shows PLOs and CLOs only.'), KM, KB - 1); }
    doc.setTextColor(36, 59, 39);
  }
  function pdfKelas() {
    var R = S.res, thr = S.thr, doc = pdfDoc('l', KM);
    var y = kop(doc, S.mk.prodi, S.mk.fakultas, 'LAPORAN EVALUASI CPL DAN CPMK MATA KULIAH', [S.mk.nama, S.mk.ta].filter(Boolean).join(' - '));
    doc.autoTable({startY: y, theme: 'plain', margin: {left: KM, right: 297 - KM - 122}, styles: {fontSize: 9, cellPadding: 1}, columnStyles: {0: {fontStyle: 'bold', cellWidth: 40}}, body: identRows()});
    var yId = doc.lastAutoTable.finalY;
    doc.autoTable({startY: y, margin: {left: KM + 128, right: KM}, head: [['Mahasiswa', 'Rata-rata NA', 'CPMK tercapai', 'CPL tercapai']], body: [[R.studs.length, fmt(R.naAvg), R.rCpmk.filter(status).length + '/' + R.rCpmk.length, R.rCpl.filter(status).length + '/' + R.rCpl.length]], headStyles: head, styles: {fontSize: 10, halign: 'center'}});
    var y2 = Math.max(doc.lastAutoTable.finalY, yId, y + 30) + 8;
    doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.text('Jaring laba-laba CPL (rata-rata kelas)', KM + 41, y2, {align: 'center'}); doc.text('Jaring laba-laba CPMK (rata-rata kelas)', KM + 126, y2, {align: 'center'}); doc.setFont('helvetica', 'normal');
    var cw = Math.min(82, KB - y2 - 3); addChart(doc, 'chCpl', KM + 41, y2 + 2, 82, cw); addChart(doc, 'chCpmk', KM + 126, y2 + 2, 84, cw);
    doc.autoTable({startY: y2 - 3, margin: {left: KR - 73, right: KM}, head: [['Kode', 'Rata', '% tuntas', 'Status']], body: R.rCpl.map(function (r) { return [r.kode, fmt(r.avg), fmt(r.pct) + '%', status(r) ? 'Tercapai' : 'Belum']; }).concat(R.rCpmk.map(function (r) { return [r.kode, fmt(r.avg), fmt(r.pct) + '%', status(r) ? 'Tercapai' : 'Belum']; })), headStyles: head, styles: {fontSize: 8, cellPadding: 1.2, halign: 'center'}, didParseCell: stCol(3)});
    pdfPeta(doc);
    doc.addPage(); y = miniHead(doc, 'Capaian CPL dan CPMK - ' + (S.mk.nama || ''));
    var rows = function (list, w) { return list.map(function (r) { var m = S.cpmk.filter(function (x) { return x.kode === r.kode; })[0]; return [r.kode, r.desk, w ? fmt(w[r.kode]) + '%' : '-', m ? m.cpl.join(', ') : S.cpmk.filter(function (c) { return c.cpl.indexOf(r.kode) >= 0 && R.W[c.kode] > 0; }).map(function (c) { return c.kode; }).join(', '), fmt(r.avg), r.pass + '/' + r.n, fmt(r.pct) + '%', status(r) ? 'Tercapai' : 'Belum tercapai']; }); };
    var cs = {0: {cellWidth: 20, fontStyle: 'bold'}, 1: {cellWidth: 108}, 2: {halign: 'right'}, 3: {halign: 'center'}, 4: {halign: 'right'}, 5: {halign: 'center'}, 6: {halign: 'right'}, 7: {halign: 'center'}};
    var cplWn = {}; var sw = R.cplA.reduce(function (x, l) { return x + R.cplW[l.kode]; }, 0); R.cplA.forEach(function (l) { cplWn[l.kode] = R.cplW[l.kode] / (sw || 1) * 100; });
    doc.autoTable({startY: y, head: [['CPL', 'Deskripsi', 'Bobot', 'CPMK', 'Rata-rata', 'Mhs >= ' + thr, '% tuntas', 'Status']], body: rows(R.rCpl, cplWn), headStyles: head, styles: {fontSize: 8, cellPadding: 1.5, valign: 'top'}, columnStyles: cs, didParseCell: stCol(7)});
    doc.autoTable({startY: doc.lastAutoTable.finalY + 5, head: [['CPMK', 'Deskripsi', 'Bobot', 'CPL', 'Rata-rata', 'Mhs >= ' + thr, '% tuntas', 'Status']], body: rows(R.rCpmk, R.W), headStyles: head, styles: {fontSize: 8, cellPadding: 1.5, valign: 'top'}, columnStyles: cs, didParseCell: stCol(7)});
    pdfEvaluasi(doc);
    doc.addPage(); y = miniHead(doc, 'Capaian per Mahasiswa (%) - ' + (S.mk.nama || ''));
    var ph = ['No', 'NIM', 'Nama', 'NA'].concat(R.cpmkA.map(function (m) { return m.kode; }), R.cplA.map(function (l) { return l.kode; }), ['CPL tercapai']);
    var pb = R.studs.map(function (st, i) { return [i + 1, st.nim, st.nama, fmt(st.na)].concat(R.cpmkA.map(function (m) { return fmt(st.cpmk[m.kode]); }), R.cplA.map(function (l) { return fmt(st.cpl[l.kode]); }), [R.cplA.filter(function (l) { return st.cpl[l.kode] >= thr; }).length + '/' + R.cplA.length]); });
    var last = 4 + R.cpmkA.length + R.cplA.length;
    doc.autoTable({startY: y, head: [ph], body: pb, headStyles: head, styles: {fontSize: 7.5, cellPadding: 1.2, halign: 'center'}, columnStyles: {2: {halign: 'left', cellWidth: 52}, 1: {cellWidth: 26}}, didParseCell: function (d) { if (d.section === 'body' && d.column.index >= 4 && d.column.index < last) { var v = parseFloat(String(d.cell.raw).replace(',', '.')); if (!isNaN(v)) d.cell.styles.fillColor = v >= thr ? [238, 246, 234] : [251, 233, 229]; } }});
    var NM = narasiMk(doc, 'Capaian per Mahasiswa (%) - ' + (S.mk.nama || '')); NM.tulis(L(plain(metodeText()), 'Student CPMK score = weighted average of the assessment components that measure that CPMK (a component\'s weight is split equally when it measures several CPMK). CPMK weight = the total weight of the components that measure it. Student CPL score = average of its supporting CPMK scores, weighted by CPMK weight. Achieved per student when the score >= ' + S.thr + '. Achieved at class level when the class average >= ' + S.thr + ' and at least ' + S.target + '% of students reach that threshold. Empty scores count as 0; scores are converted to a 0-100 scale from a maximum scale of ' + (S.grade ? S.grade.scale : 100) + '.'), GN, doc.lastAutoTable.finalY + 8);
    // diagram batang per mahasiswa: 6 per halaman
    var pw = (KW - 4.2) / 2, ih = 37, gx = [KM, KR - pw], gy = [KM + 10.6, KM + 61.6, KM + 112.6];
    R.studs.forEach(function (st, i) {
      var k = i % 6; if (k === 0) { doc.addPage(); miniHead(doc, 'Diagram Batang CPL dan CPMK per Mahasiswa - ' + (S.mk.nama || '')); }
      var x = gx[k % 2], yy = gy[Math.floor(k / 2)], okc = R.cplA.filter(function (l) { return st.cpl[l.kode] >= thr; }).length;
      doc.setDrawColor(214, 232, 206); doc.setLineWidth(0.3); doc.roundedRect(x, yy, pw, ih + 9, 2, 2);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(31, 94, 42); doc.text((i + 1) + '. ' + (st.nama || '-'), x + 3, yy + 5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(80, 90, 80); doc.text((st.nim || '') + '  |  NA ' + fmt(st.na) + '  |  CPL tercapai ' + okc + '/' + R.cplA.length, x + pw - 3, yy + 5, {align: 'right'});
      doc.addImage(barImg(st, 1064, Math.round(1064 * ih / (pw - 2))), 'JPEG', x + 1, yy + 7.5, pw - 2, ih);
    });
    doc.setTextColor(36, 59, 39);
    var sw = R.cplA.reduce(function (a, l) { return a + R.cplW[l.kode]; }, 0);
    var data = {v: 2, cpmk: R.rCpmk.map(function (r) { return [r.kode, r.desk, r1(r.avg), r1(r.pct), status(r) ? 1 : 0]; }), mk: {kode: S.mk.kode, nama: S.mk.nama, sks: parseFloat(S.mk.sks) || 0, semester: S.mk.semester, ta: S.mk.ta, prodi: S.mk.prodi, fakultas: S.mk.fakultas}, cpl: R.cplA.map(function (l) { return [l.kode, l.desk, r1(R.cplW[l.kode] / (sw || 1) * 100)]; }), s: R.studs.map(function (st) { return [st.nim, st.nama, R.cplA.map(function (l) { return r1(st.cpl[l.kode]); })]; })};
    doc.setProperties({title: 'Capaian CPL & CPMK ' + (S.mk.nama || ''), subject: 'Laporan capaian CPL & CPMK', keywords: 'OBECPL:' + btoa(unescape(encodeURIComponent(JSON.stringify(data))))});
    stamp(doc); doc.save(fname('pdf'));
  }
  function skemaTxt() { return S.skema ? 'Skema AIS ' + S.skema + ' (' + SK_KAT.map(function (k, i) { return k + ' ' + SKEMA[S.skema][i] + '%'; }).filter(function (t) { return !/ 0%$/.test(t); }).join(', ') + ')' : 'Bobot dari RPS'; }
  function plain(h) { return h.replace(/<[^>]+>/g, '').replace(/&ge;/g, '>=').replace(/&middot;/g, '-').replace(/&times;/g, 'x').replace(/&amp;/g, '&'); }
  function pdfMhs() { var R = S.res, st = R.studs[S.sel]; if (!st) return; var doc = pdfDoc(); mhsPages(doc, S.sel); stamp(doc); doc.save(fname('pdf', (st.nim || st.nama || 'mhs'))); }
  function pdfAll() {
    var R = S.res; if (!R || !R.studs.length) return; var keep = S.sel, doc = pdfDoc();
    R.studs.forEach(function (st, i) { if (i) doc.addPage(); selMhs(i); mhsPages(doc, i); });
    selMhs(keep); stamp(doc); doc.save(fname('pdf', 'semua_mahasiswa'));
  }
  function mhsPages(doc, idx) {
    var R = S.res, st = R.studs[idx], thr = S.thr; if (S.sel !== idx) selMhs(idx);
    var y = kop(doc, S.mk.prodi, S.mk.fakultas, 'CAPAIAN CPL DAN CPMK MAHASISWA', (S.mk.nama || '') + (S.mk.ta ? ' - ' + S.mk.ta : ''));
    doc.autoTable({startY: y, theme: 'grid', margin: {left: 12, right: 160}, styles: {fontSize: 9, cellPadding: 1.3}, columnStyles: {0: {fontStyle: 'bold', cellWidth: 30, fillColor: [238, 246, 234]}}, body: [['NIM', st.nim], ['Nama', st.nama], ['Mata kuliah', (S.mk.nama || '') + (S.mk.kode ? ' (' + S.mk.kode + ')' : '')], ['Nilai akhir', fmt(st.na)], ['CPL tercapai', R.cplA.filter(function (l) { return st.cpl[l.kode] >= thr; }).length + ' dari ' + R.cplA.length]]});
    var cw = 78, yB = doc.lastAutoTable.finalY + 6;
    doc.setFontSize(9.5); doc.setFont('helvetica', 'bold'); doc.text('CPL (mahasiswa vs rata-rata kelas)', 179, y + 2, {align: 'center'}); doc.text('CPMK (mahasiswa vs rata-rata kelas)', 258, y + 2, {align: 'center'}); doc.text('Diagram batang CPL dan CPMK', 74, yB, {align: 'center'}); doc.setFont('helvetica', 'normal');
    addChart(doc, 'chMCpl', 179, y + 4, cw, cw); addChart(doc, 'chMCpmk', 258, y + 4, cw, cw);
    var hB = addChart(doc, 'chMBar', 74, yB + 2, 126, Math.max(40, y + cw + 6 - yB));
    var body = R.cplA.map(function (l, i) { var v = st.cpl[l.kode]; return ['CPL', l.kode, l.desk, fmt(v), fmt(R.rCpl[i].avg), v >= thr ? 'Tercapai' : 'Belum']; }).concat(R.cpmkA.map(function (m, i) { var v = st.cpmk[m.kode]; return ['CPMK', m.kode, m.desk, fmt(v), fmt(R.rCpmk[i].avg), v >= thr ? 'Tercapai' : 'Belum']; }));
    doc.autoTable({startY: Math.max(yB + 2 + hB + 6, y + cw + 8), head: [['Jenis', 'Kode', 'Deskripsi', 'Nilai', 'Rata kelas', 'Status']], body: body, headStyles: head, styles: {fontSize: 8, cellPadding: 1.4, valign: 'top'}, columnStyles: {0: {cellWidth: 14}, 1: {cellWidth: 20, fontStyle: 'bold'}, 2: {cellWidth: 175}, 3: {halign: 'right'}, 4: {halign: 'right'}, 5: {halign: 'center'}}, didParseCell: stCol(5)});
  }
  // gambar diagram batang satu mahasiswa (dibuat di kanvas tersembunyi, tidak bergantung tab yang terbuka)
  function barImg(st, w, h) {
    var R = S.res, thr = S.thr, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + w + 'px;height:' + h + 'px'; box.appendChild(cv); document.body.appendChild(box);
    var lab = R.cplA.map(function (l) { return l.kode; }).concat(R.cpmkA.map(function (m) { return m.kode; }));
    var vS = R.cplA.map(function (l) { return r1(st.cpl[l.kode]); }).concat(R.cpmkA.map(function (m) { return r1(st.cpmk[m.kode]); }));
    var vK = R.rCpl.map(function (r) { return r1(r.avg); }).concat(R.rCpmk.map(function (r) { return r1(r.avg); }));
    var ch = new Chart(cv, {type: 'bar', data: {labels: lab, datasets: [
      {label: 'Mahasiswa', data: vS, backgroundColor: vS.map(function (v) { return v >= thr ? '#2f7a3a' : '#d9534f'; }), borderRadius: 4, maxBarThickness: 46},
      {label: 'Rata-rata kelas', data: vK, backgroundColor: '#b9d8a8', borderRadius: 4, maxBarThickness: 46},
      {type: 'line', label: 'Batas tercapai (' + thr + ')', data: new Array(lab.length).fill(thr), borderColor: '#f2b705', borderDash: [8, 5], borderWidth: 2.5, pointRadius: 0, fill: false, showLine: false, _thr: 1}]},
      options: {responsive: false, animation: false, devicePixelRatio: 1, scales: {y: {min: 0, max: 100, ticks: {stepSize: 20, font: {size: 16}}}, x: {ticks: {font: {size: 17, weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {position: 'bottom', labels: {boxWidth: 16, font: {size: 15}}}}}});
    var url = jpg(cv); ch.destroy(); box.remove(); return url;
  }
  function stamp(doc, tot) {
    var n = tot || doc.getNumberOfPages(), d = new Date(); var t = 'Dibuat ' + d.toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'}) + ' dengan Kalkulator Capaian CPL & CPMK - Prodi Pendidikan IPA FKIP Unmul';
    for (var i = 1; i <= doc.getNumberOfPages(); i++) { if ((i === 1 && doc.__sampul) || i === doc.__belakang) continue; doc.setPage(i); var w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight(), fm = doc.__mg || 12; doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(92, 115, 95); var U = 'https://pendidikan-ipa.fkip.unmul.ac.id/page?content=Kalkulator.Capaian.CPL.CPMK', UT = 'pendidikan-ipa.fkip.unmul.ac.id (Fasilitas > Kalkulator Capaian CPL & CPMK)';
      if (w < 250) { doc.text(t + ':', fm, h - 9.5); doc.setTextColor(31, 94, 42); doc.textWithLink(UT, fm, h - 6, {url: U}); }
      else { doc.text(t + ':', fm, h - 9.5); doc.setTextColor(31, 94, 42); doc.textWithLink(UT, fm, h - 6, {url: U}); } doc.setTextColor(92, 115, 95); doc.text('Hal. ' + i + '/' + n, w - fm, h - 6, {align: 'right'}); }
  }

  /* ---------------- navigasi & event ---------------- */
  function gulir(el) { if (!el) return; if (window.__gulir) window.__gulir(el); else el.scrollIntoView({behavior: 'smooth', block: 'start'}); }
  function go(n) {
    $$('#steps .s').forEach(function (e) { var s = +e.dataset.s; e.classList.toggle('on', s === n); e.classList.toggle('done', s < n); });
    $('#stepCek').classList.toggle('hide', n < 2); $('#stepNilai').classList.toggle('hide', n < 3); $('#stepHasil').classList.toggle('hide', n < 4);
    var t = {1: '#stepRps', 2: '#stepCek', 3: '#stepNilai', 4: '#stepHasil'}[n]; setTimeout(function () { gulir($(t)); }, 60);
  }
  function msg(el, html, cls) { $(el).innerHTML = html ? '<div class="note ' + (cls || '') + '">' + html + '</div>' : ''; }
  function saveMk() { try { localStorage.setItem(LS, JSON.stringify({mk: S.mk, cpl: S.cpl, cpmk: S.cpmk, items: S.items, thr: S.thr, target: S.target, skema: S.skema})); } catch (e) {} }
  function drop(lbl, input, fn) { var d = $(lbl); ['dragover', 'dragenter'].forEach(function (e) { d.addEventListener(e, function (ev) { ev.preventDefault(); d.classList.add('over'); }); }); ['dragleave', 'drop'].forEach(function (e) { d.addEventListener(e, function () { d.classList.remove('over'); }); }); d.addEventListener('drop', function (ev) { ev.preventDefault(); if (ev.dataTransfer.files[0]) fn(ev.dataTransfer.files[0]); }); $(input).onchange = function () { if (this.files[0]) fn(this.files[0]); this.value = ''; }; }

  drop('#dropRps', '#fileRps', function (f) {
    msg('#rpsMsg', '<span class="spin"></span> Membaca ' + esc(f.name) + ' ...');
    var isPdf = /\.pdf$/i.test(f.name);
    f.arrayBuffer().then(function (b) { return isPdf ? pdfRows(b, function (t) { msg('#rpsMsg', '<span class="spin"></span> ' + esc(f.name) + ': ' + esc(t)); }) : docxRows(b); }).then(function (d) {
      var p = parseRps(d);
      var info = [p.mk.nama ? 'mata kuliah <b>' + esc(p.mk.nama) + '</b>' : null, p.cpl.length + ' CPL', p.cpmk.length + ' CPMK', p.items.length + ' komponen penilaian'].filter(Boolean).join(', ');
      msg('#rpsMsg', '<i class="fa fa-check"></i> Terbaca: ' + info + '.' + (isPdf ? ' (Dari PDF: periksa lebih teliti.)' : '') + (!p.cpmk.length || !p.items.length ? ' Beberapa bagian tidak terbaca; lengkapi di langkah 2.' : ''), p.cpmk.length && p.items.length ? 'g' : '');
      finishParse(p);
    }).catch(function (e) { msg('#rpsMsg', 'Gagal membaca file: ' + esc(e.message || e) + '. Coba simpan ulang RPS sebagai .docx, atau isi manual.', 'r'); });
  });
  drop('#dropNilai', '#fileNilai', function (f) {
    msg('#nilaiMsg', '<span class="spin"></span> Membaca ' + esc(f.name) + ' ...');
    readGrades(f).then(function (g) {
      S.grade = g; var auto = g.cols.filter(function (c) { return c.refs.length && c.bobot > 0; }).length;
      var warn = '';
      if (!S.mk.semester || S.semAuto) { var sm = inferSem(g); if (sm) { S.mk.semester = sm; S.semAuto = 1; $('#mkSmt').value = sm; $('#mkSmt').classList.add('auto'); saveMk(); } }
      if (g.meta && g.meta.kelas && (!S.mk.ta || (S.auto && S.auto.ta))) { var pm = /(\d{4})(\d)/.exec(g.file); S.mk.ta = g.meta.kelas + (pm ? ' - ' + pm[1] + (pm[2] === '1' ? ' Ganjil' : pm[2] === '2' ? ' Genap' : ' Antara') : ''); $('#mkTa').value = S.mk.ta; $('#mkTa').classList.remove('auto'); if (S.auto) S.auto.ta = 0; saveMk(); }
      if (g.meta && g.meta.mk && S.mk.nama && words(g.meta.mk).join() !== words(S.mk.nama).join() && sim(g.meta.mk, S.mk.nama) < 0.5) warn = ' <b class="no">Perhatian: file nilai untuk mata kuliah "' + esc(g.meta.mk) + '", sedangkan RPS untuk "' + esc(S.mk.nama) + '".</b>';
      var allZero = g.students.length && g.students.every(function (st) { return g.cols.every(function (c) { return !st.v[c.ci]; }); }); if (allZero) warn += ' <b class="no">Semua nilai masih 0 (format kosong).</b>';
      var unm = S.items.filter(function (i) { return !g.cols.some(function (c) { return c.src && c.src.indexOf('mg ') >= 0 && new RegExp('mg [^)]*\\b' + i.minggu + '\\b').test(c.src); }) && !g.cols.some(function (c) { return c.src === 'RPS minggu ' + i.minggu; }); });
      if (unm.length && g.cols.some(function (c) { return katCol(c.name); })) warn += ' Penilaian RPS yang belum masuk kolom mana pun: mg ' + unm.map(function (i) { return i.minggu + ' (' + esc(i.label) + ', ' + i.bobot + '%)'; }).join(', ') + '; bobotnya akan dinormalkan atau atur manual.';
      msg('#nilaiMsg', '<i class="fa fa-check"></i> ' + g.students.length + ' mahasiswa dan ' + g.cols.length + ' kolom nilai terbaca (lembar "' + esc(g.sheet) + '"); ' + auto + ' kolom langsung cocok dengan RPS.' + warn, warn ? '' : 'g');
      fillSkema(); applySkema(); renderCols();
    }).catch(function (e) { msg('#nilaiMsg', 'Gagal membaca nilai: ' + esc(e.message || e), 'r'); });
  });
  $('#btnManual').onclick = function () { finishParse({mk: {}, cpl: [], cpmk: [], items: []}); };
  $('#btnLast').onclick = function () { try { var o = JSON.parse(localStorage.getItem(LS)); Object.assign(S, o); renderCek(); go(2); } catch (e) {} };
  $('#btnDemo').onclick = function () {
    finishParse({mk: {nama: 'Contoh Mata Kuliah IPA', kode: 'CONTOH001', prodi: 'Pendidikan IPA', sks: '3', semester: 2, dosen: 'Dosen Contoh'},
      cpl: [{kode: 'CPL-3', desk: ''}, {kode: 'CPL-6', desk: ''}, {kode: 'CPL-9', desk: ''}],
      cpmk: [{n: 1, kode: 'CPMK-1', desk: 'Menjelaskan konsep dasar materi mata kuliah dan keterkaitannya dengan disiplin lain.', subs: [], cpl: ['CPL-3']}, {n: 2, kode: 'CPMK-2', desk: 'Merancang, melaksanakan, dan melaporkan praktikum secara terstruktur.', subs: [], cpl: ['CPL-6']}, {n: 3, kode: 'CPMK-3', desk: 'Mengomunikasikan hasil kajian secara lisan dan tulisan.', subs: [], cpl: ['CPL-9', 'CPL-3']}],
      items: [{id: 'M3', minggu: '3', label: 'Kuis', bobot: 15, refs: [1]}, {id: 'M6', minggu: '6', label: 'Laporan praktikum', bobot: 20, refs: [2]}, {id: 'M8', minggu: '8', label: 'UTS', bobot: 20, refs: [1]}, {id: 'M12', minggu: '12', label: 'Presentasi', bobot: 15, refs: [3]}, {id: 'M16', minggu: '16', label: 'UAS (proyek)', bobot: 30, refs: [2, 3]}]});
    S.mk.ta = 'Data contoh'; var names = ['Ahmad', 'Bunga', 'Citra', 'Dimas', 'Eka', 'Fajar', 'Gita', 'Hana', 'Indra', 'Joko', 'Kirana', 'Lestari'];
    var cols = S.items.map(function (it, i) { return {ci: i, name: 'M' + it.minggu + ' ' + it.label, bobot: it.bobot, refs: it.refs.slice(), src: 'RPS minggu ' + it.minggu}; });
    var seed = 7; var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    S.grade = {file: 'contoh', sheet: 'contoh', scale: 100, cols: cols, students: names.map(function (n, k) { var v = {}; cols.forEach(function (c) { v[c.ci] = Math.round(55 + rnd() * 40); }); return {nim: '26050000' + (k + 10), nama: n + ' (contoh)', v: v}; })};
    S.skema = 0; fillSkema(); renderCek(); go(3); msg('#nilaiMsg', 'Data contoh dimuat (12 mahasiswa fiktif). Klik "Hitung capaian".', 'g'); renderCols();
  };
  $('#btnAddCpl').onclick = function () { var n = S.cpl.length + 1; while (S.cpl.some(function (x) { return x.kode === 'CPL-' + n; })) n++; S.cpl.push({kode: 'CPL-' + n, desk: ''}); saveMk(); renderCek(); };
  $('#btnAddCpmk').onclick = function () { var n = S.cpmk.length + 1; S.cpmk.push({kode: 'CPMK-' + n, desk: '', subs: [], cpl: S.cpl.length ? [S.cpl[0].kode] : []}); saveMk(); renderCpmk(); renderItems(); };
  $('#btnAddItem').onclick = function () { S.items.push({id: 'M' + (S.items.length + 1), minggu: String(S.items.length + 1), label: 'Komponen', bobot: 0, refs: []}); saveMk(); renderItems(); };
  $('#thr').oninput = function () { S.thr = parseFloat(this.value) || 0; saveMk(); };
  $('#target').oninput = function () { S.target = parseFloat(this.value) || 0; saveMk(); };
  $('#btnTemplate').onclick = template;
  $('#btnToNilai').onclick = function () { if (!S.cpmk.length) { alertBox('Tambahkan minimal satu CPMK.'); return; } go(3); if (S.grade) { S.grade.cols = S.grade.cols.map(function (c) { var n = matchCol(c.name, c.ci); return n.src ? n : c; }); renderCols(); } };
  $('#btnHitung').onclick = function () { try { compute(); susunEvaluasi(); renderHasil(); renderEvaluasi(); go(4); } catch (e) { msg('#nilaiMsg', esc(e.message), 'r'); } };
  $('#btnEvalUlang').onclick = function () { if (S.res) { susunEvaluasi(); renderEvaluasi(); } };
  $('#btnRtlAdd').onclick = function () { if (!S.ev) return; S.ev.rtl.push(['', '', '', '', '']); renderEvaluasi(); };
  $('#btnPdf').onclick = pdfKelas; $('#btnPdfMhs').onclick = pdfMhs; $('#btnPdfAll').onclick = pdfAll;
  $$('#tabs button').forEach(function (b) { b.onclick = function () { $$('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); ['kelas', 'mhs', 'bobot', 'eval'].forEach(function (t) { $('#t' + t.charAt(0).toUpperCase() + t.slice(1)).classList.toggle('hide', t !== b.dataset.t); }); if (b.dataset.t === 'mhs') selMhs(S.sel < 0 ? 0 : S.sel); }; });
  function alertBox(t) { msg('#rpsMsg', esc(t), 'r'); }

  /* =============== MENU CPL PRODI =============== */
  var P = {files: [], res: null, sel: -1};
  $$('#mode button').forEach(function (b) { b.onclick = function () { $$('#mode button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#modeMk').classList.toggle('hide', b.dataset.m !== 'mk'); $('#modeProdi').classList.toggle('hide', b.dataset.m !== 'prodi'); }; });
  function readLaporan(file) {
    if (/\.pdf$/i.test(file.name)) return file.arrayBuffer().then(function (buf) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      var keep = buf.slice(0), np = 0;
      return pdfjsLib.getDocument({data: buf}).promise.then(function (pdf) { np = pdf.numPages; return pdf.getMetadata(); }).then(function (md) {
        var kw = (md.info && md.info.Keywords) || '', m = /OBECPL:([A-Za-z0-9+\/=]+)/.exec(kw);
        if (!m) throw new Error(file.name + ': bukan PDF laporan kelas dari menu CPL Mata Kuliah (unduh ulang laporan PDF kelas dari kalkulator ini).');
        var d = JSON.parse(decodeURIComponent(escape(atob(m[1])))), rows = [];
        d.s.forEach(function (st) { d.cpl.forEach(function (c, i) { if (st[2][i] != null) rows.push({nim: String(st[0] || '').trim(), nama: st[1], cpl: c[0], desk: c[1], nilai: +st[2][i], bobot: +c[2]}); }); });
        if (!rows.length) throw new Error(file.name + ': data CPL kosong.');
        return {name: file.name, mk: d.mk, rows: rows, cpmk: d.cpmk || null, buf: keep, np: np};
      });
    });
    return file.arrayBuffer().then(function (buf) {
      var wb = XLSX.read(buf, {type: 'array'}); var ws = wb.Sheets.DataCPL;
      if (!ws) throw new Error(file.name + ': bukan laporan dari menu CPL Mata Kuliah (lembar "DataCPL" tidak ada).');
      var rows = XLSX.utils.sheet_to_json(ws, {defval: ''});
      if (!rows.length) throw new Error(file.name + ': lembar DataCPL kosong.');
      var f = rows[0];
      return {name: file.name, mk: {kode: f.KodeMK, nama: f.NamaMK, sks: +f.SKS || 0, semester: f.Semester, ta: f.TahunKelas, prodi: f.Prodi, fakultas: f.Fakultas}, rows: rows.map(function (r) { return {nim: String(r.NIM).trim(), nama: r.Nama, cpl: String(r.CPL).trim(), desk: r.DeskripsiCPL, nilai: +r.Nilai, bobot: +r.BobotCPLdiMK}; })};
    });
  }
  function renderPList() {
    $('#pList').classList.toggle('hide', !P.files.length);
    $('#tblPMk').innerHTML = '<thead><tr><th>No</th><th>Mata kuliah</th><th>Kode</th><th class="r">SKS</th><th>Smt</th><th>Kelas / periode</th><th class="r">Mhs</th><th>CPL</th><th class="c">Hapus</th></tr></thead><tbody>' + P.files.map(function (f, i) {
      var cpls = []; f.rows.forEach(function (r) { if (cpls.indexOf(r.cpl) < 0) cpls.push(r.cpl); }); var nims = {}; f.rows.forEach(function (r) { nims[r.nim] = 1; });
      return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(f.mk.nama) + '</b></td><td>' + esc(f.mk.kode) + '</td><td class="r">' + esc(f.mk.sks) + '</td><td>' + esc(f.mk.semester) + '</td><td>' + esc(f.mk.ta) + '</td><td class="r">' + Object.keys(nims).length + '</td><td>' + cpls.map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('') + '</td><td class="c"><button class="btn o" data-del="' + i + '"><i class="fa fa-trash"></i></button></td></tr>';
    }).join('') + '</tbody>';
    $$('#tblPMk [data-del]').forEach(function (b) { b.onclick = function () { P.files.splice(+b.dataset.del, 1); renderPList(); }; });
    if (P.files.length && !$('#pProdi').value) $('#pProdi').value = P.files[0].mk.prodi || '';
    if (P.files.length && P.files[0].mk.fakultas && !$('#pFak').value) $('#pFak').value = P.files[0].mk.fakultas;
    if (P.kur) kurInfo();
  }
  drop('#dropProdi', '#fileProdi', function () {});
  function addProdiFiles(list) {
    msg('#pMsg', '<span class="spin"></span> Membaca ' + list.length + ' file ...');
    Promise.all([].slice.call(list).map(function (f) { return readLaporan(f).then(function (x) { return {ok: x}; }, function (e) { return {err: e.message}; }); })).then(function (rs) {
      var errs = []; rs.forEach(function (r) { if (r.ok) { P.files = P.files.filter(function (f) { return !(f.mk.kode === r.ok.mk.kode && f.mk.ta === r.ok.mk.ta); }); P.files.push(r.ok); } else errs.push(r.err); });
      msg('#pMsg', (rs.length - errs.length) + ' laporan mata kuliah ditambahkan.' + (errs.length ? '<br>' + errs.map(esc).join('<br>') : ''), errs.length ? 'r' : 'g'); renderPList();
    });
  }
  $('#fileProdi').onchange = function () { if (this.files.length) addProdiFiles(this.files); this.value = ''; };
  $('#dropProdi').addEventListener('drop', function (ev) { ev.preventDefault(); if (ev.dataTransfer.files.length) addProdiFiles(ev.dataTransfer.files); });
  $('#btnPReset').onclick = function () { P.files = []; P.res = null; renderPList(); $('#pHasil').classList.add('hide'); msg('#pMsg', ''); };
  /* ---- dokumen kurikulum prodi (opsional): daftar CPL & matriks MK-CPL (%), diproses di browser saja ---- */
  var KUR_LS = 'obe_kurikulum_v1';
  function parseKur(d) {
    var cpl = [], seen = {}, mk = [], persen = null, hdr = null, prevT = null, mkT = {}, isC = function (x) { x = String(x || '').trim(); return /^(?:(?:CPL|PLO)[\s\-\u2013_.]*(?:PRODI[\s\-\u2013]*)?(?:S|P|KU|KK|PP|KS)?[\s\-\u2013_.]*\d+|(?:S|P|KU|KK)[\s\-.]?\d{1,2})$/i.test(x) ? cplCode(x) : null; };
    var nilai = function (v) { v = String(v || '').trim(); if (!v) return null; var n = parseFloat(v.replace(',', '.').replace('%', '')); if (!isNaN(n) && n > 0) return n; return v.length <= 2 && /[\u221a\u2713\u2714vVxX\u25cf\u2022]/.test(v) ? 0 : null; };
    d.rows.forEach(function (r) {
      var raw = (r.raw || r).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); });
      if (raw.length < 2) { hdr = null; return; }
      var k0 = isC(raw[0]); if (k0 && !seen[k0] && raw[1].length > 25) { seen[k0] = 1; cpl.push({kode: k0, desk: raw[1]}); }
      var codes = raw.map(isC), nc = codes.filter(Boolean).length;
      if (k0 && prevT && prevT.length === raw.length) { raw.forEach(function (v, j) { var nmT = prevT[j], x = j ? nilai(v) : null; if (x != null && nmT) { (mkT[nmT] = mkT[nmT] || {})[k0] = x; } }); }
      var namaKol = raw.filter(function (x, j) { return j && x.length >= 6 && /[a-z]{3}/i.test(x) && !isC(x) && !/^(BK|PL|CPMK|Sub|Bahan|Deskripsi|Profil|Kode|No)\b/i.test(x); });
      if (!nc && namaKol.length >= 3 && raw.filter(function (x) { return nilai(x) != null; }).length === 0) prevT = raw.map(function (x, j) { return j && namaKol.indexOf(x) >= 0 ? x : null; }); else if (!k0) prevT = null;
      if (nc >= 3) { hdr = codes[0] ? null : {len: raw.length, cols: codes.map(function (c, i) { return c ? [i, c] : null; }).filter(Boolean)}; return; }
      if (!hdr) return;
      var off = hdr.len - raw.length, first = hdr.cols[0][0] - off; if (first < 1) return;
      var lead = raw.slice(0, first), nm = lead.filter(function (x) { return x && !/^\d+[.)]?$/.test(x); }).sort(function (a, b) { return b.length - a.length; })[0] || '';
      var vals = {}, any = false;
      hdr.cols.forEach(function (c) { var x = nilai(raw[c[0] - off]); if (x != null) { vals[c[1]] = x; any = true; } });
      if (/^persentase/i.test(nm)) { persen = vals; return; }
      if (/^(total|jumlah|rata)/i.test(nm)) return;
      if (nm && any) mk.push({nama: nm, cpl: vals});
    });
    if (!mk.length) Object.keys(mkT).forEach(function (n) { mk.push({nama: n, cpl: mkT[n]}); });
    return {cpl: cpl, mk: mk, persen: persen};
  }
  // kurikulum dalam PDF (teks atau hasil OCR): baca dari posisi kata; kolom CPL dari posisi kode di judul tabel,
  // baris tabel dari garis horizontal (PDF dari Word) atau dari nomor urut (PDF hasil pindai)
  function parseKurPdf(d) {
    var fixK = function (x) { return String(x || '').replace(/^(CPL|PLO)([\s\-\u2013_.]*)([\dlIO|]+)$/i, function (m, a, b, c) { return a + '-' + c.replace(/[lI|]/g, '1').replace(/O/g, '0'); }); };
    var isC = function (x) { x = fixK(x).trim(); return /^(?:(?:CPL|PLO)[\s\-\u2013_.]*(?:PRODI[\s\-\u2013]*)?(?:S|P|KU|KK|PP|KS)?[\s\-\u2013_.]*\d+|(?:S|P|KU|KK)[\-.]?\d{1,2})$/i.test(x) ? cplCode(x) : null; };
    var nilai = function (v) { v = String(v || '').trim(); if (!v) return null; if (/^\d+(?:[.,]\d+)?%?$/.test(v)) { var n = parseFloat(v.replace(',', '.')); return n > 0 ? n : null; } return v.length <= 2 && /^[\u221a\u2713\u2714vVxX\u25cf\u2022\u00d6]$/.test(v) ? 0 : null; };
    var lines = d.lines.map(function (ln) {
      var w = []; ln.its.forEach(function (it) { var str = it.s, L0 = str.length || 1, re = /\S+/g, m; while ((m = re.exec(str))) { var x0 = it.x + it.w * m.index / L0, x1 = it.x + it.w * (m.index + m[0].length) / L0; w.push({s: m[0], x: x0, x1: x1, cx: (x0 + x1) / 2}); } });
      // "CPL - 1" yang terpecah jadi beberapa kata: satukan
      for (var i = 0; i < w.length - 1; i++) { if (/^(CPL|PLO)$/i.test(w[i].s) && w[i + 1] && /^[\-\u2013]?[\dlIO|]+$/.test(w[i + 1].s.replace(/^[\-\u2013]\s*/, '-'))) { w[i].s += '-' + w[i + 1].s.replace(/^[\-\u2013]/, ''); w[i].x1 = w[i + 1].x1; w[i].cx = (w[i].x + w[i].x1) / 2; w.splice(i + 1, 1); } }
      return {p: ln.p, y: ln.y, w: w};
    });
    var cpl = [], seen = {}, mk = [], persen = null, hdr = null;
    // deskripsi CPL: baris diawali kode; baris lanjutan (di atas/bawah kode yang diletakkan di tengah sel) ditempelkan ke kode terdekat
    var kl = []; lines.forEach(function (ln, li) { var w = ln.w; if (!w.length) return; var k0 = isC(w[0].s); if (k0 && !w.slice(1, 4).some(function (x) { return isC(x.s); })) kl.push({k: k0, li: li, p: ln.p, y: ln.y, x: w[0].x1, ls: [ln]}); });
    // batas baris tabel: garis mendatar tepat di atas dan di bawah kode (bila PDF memuat garis tabel)
    kl.forEach(function (c) { var R = (d.rules || [])[c.p]; if (!R || !R.H) return; var xx = c.x + 8, hs = R.H.filter(function (h) { return h.x1 <= xx && h.x2 >= xx; }).map(function (h) { return h.y; }), up = hs.filter(function (y) { return y > c.y + 1; }), dn = hs.filter(function (y) { return y < c.y - 1; }); if (up.length && dn.length) { c.top = Math.min.apply(null, up); c.bot = Math.max.apply(null, dn); } });
    lines.forEach(function (ln) { var w = ln.w; if (!w.length || isC(w[0].s)) return; var pas = kl.filter(function (c) { return c.top != null && c.p === ln.p && ln.y > c.bot && ln.y < c.top && w[0].x >= c.x + 4; })[0]; if (pas) { pas.ls.push(ln); return; } var best = null, bd = 1e9; kl.forEach(function (c) { if (c.top != null && c.p === ln.p) return; if (c.p !== ln.p || w[0].x < c.x + 4) return; var dd = Math.abs(c.y - ln.y); if (dd < bd) { bd = dd; best = c; } }); if (best && bd <= 30) best.ls.push(ln); });
    kl.forEach(function (c) {
      if (seen[c.k]) return; var ls = c.ls.sort(function (a, b) { return b.y - a.y; }), lanj = ls.filter(function (l) { return !isC(l.w[0].s); });
      var xs = lanj.map(function (l) { return Math.round(l.w[0].x); }).sort(function (a, b) { return a - b; }), dX = xs.length ? xs[Math.floor(xs.length / 2)] : null;
      var txt = ls.map(function (l) { return l.w.filter(function (x) { return !isC(x.s) && nilai(x.s) == null && (dX == null || x.x >= dX - 6); }).map(function (x) { return x.s; }).join(' '); }).join(' ').replace(/\s+/g, ' ').trim();
      if (txt.length >= 25) { seen[c.k] = 1; cpl.push({kode: c.k, desk: txt}); }
    });
    cpl.sort(function (a, b) { return (+(/\d+/.exec(a.kode) || [0])[0]) - (+(/\d+/.exec(b.kode) || [0])[0]); });
    // kolom dari garis vertikal tabel; judul kolom yang tidak terbaca (mis. hasil OCR) dilengkapi dari urutan nomor CPL
    var kolomGaris = function (ln, cs) {
      var R = (d.rules || [])[ln.p]; if (!R || !R.V) return null;
      var vx = R.V.filter(function (v) { return v.y1 <= ln.y + 2 && v.y2 >= ln.y + 4; }).map(function (v) { return v.x; }).sort(function (a, b) { return a - b; }), u = [];
      vx.forEach(function (x) { if (!u.length || x - u[u.length - 1] > 4) u.push(x); });
      if (u.length < 4) return null;
      var sel = []; for (var i = 0; i < u.length - 1; i++) sel.push({a: u[i], b: u[i + 1], k: null});
      var num = function (k) { return +(/(\d+)$/.exec(k) || [0, 0])[1]; }, pre = cs[0].k.replace(/\d+$/, '');
      cs.forEach(function (c) { var t = sel.filter(function (x) { return c.cx >= x.a && c.cx <= x.b; })[0]; if (t && !t.k) t.k = c.k; });
      var idx = sel.map(function (x, i) { return x.k ? i : -1; }).filter(function (i) { return i >= 0; });
      if (idx.length < 2) return null;
      for (var j = 0; j < idx.length - 1; j++) { var i0 = idx[j], i1 = idx[j + 1], n0 = num(sel[i0].k), n1 = num(sel[i1].k); if (i1 - i0 === n1 - n0) for (var t2 = i0 + 1; t2 < i1; t2++) sel[t2].k = pre + (n0 + t2 - i0); }
      var maxN = Math.max.apply(null, [0].concat(cpl.filter(function (c) { return c.kode.indexOf(pre) === 0; }).map(function (c) { return num(c.kode); })));
      var last = idx[idx.length - 1], nl = num(sel[last].k); for (var t3 = last + 1; t3 < sel.length && nl + t3 - last <= maxN; t3++) sel[t3].k = pre + (nl + t3 - last);
      var first = idx[0], nf = num(sel[first].k); for (var t4 = first - 1; t4 >= 0 && nf - (first - t4) >= 1 && sel[t4].b - sel[t4].a < 2 * (sel[first].b - sel[first].a); t4--) sel[t4].k = pre + (nf - (first - t4));
      var cols = sel.filter(function (x) { return x.k; }).map(function (x) { return {k: x.k, cx: (x.a + x.b) / 2, a: x.a, b: x.b}; });
      return cols.length >= cs.length ? cols : null;
    };
    var seg = [], simpan = function (nm, v) { Object.keys(v).forEach(function (k) { if (v[k] > 100 && v[k] / 100 <= 100) v[k] = v[k] / 100; }); nm = nm.replace(/\s+/g, ' ').trim(); if (!nm || !Object.keys(v).length) return; if (/^persentase/i.test(nm)) persen = v; else if (!/^(total|jumlah|rata)/i.test(nm)) mk.push({nama: nm, cpl: v}); };
    // satu tabel selesai: kelompokkan baris-baris PDF menjadi baris tabel
    var olah = function () {
      if (!seg.length || !hdr) { seg = []; return; }
      var left = hdr.cols[0].a, grp = [], key = {};
      var bandOf = function (it) { var R = (d.rules || [])[it.p]; if (!R) return null; var hs = R.H.filter(function (h) { return h.x1 <= left - 4 && h.x2 >= left - 4 && h.x2 - h.x1 > 15; }).map(function (h) { return Math.round(h.y); }); var u = []; hs.sort(function (a, b) { return b - a; }).forEach(function (y) { if (!u.length || u[u.length - 1] - y > 2) u.push(y); }); return u.length >= 3 ? u.filter(function (y) { return y > it.y; }).length : null; };
      var pakaiGaris = seg.every(function (it) { it.band = bandOf(it); return it.band != null; });
      if (pakaiGaris) seg.forEach(function (it) { var k = it.p + ':' + it.band; if (!key[k]) { key[k] = {items: []}; grp.push(key[k]); } key[k].items.push(it); });
      else {
        var adaNo = seg.some(function (it) { return it.no; });
        var anc = seg.filter(function (it) { return adaNo ? (it.no || /^(total|jumlah|persentase)/i.test(it.nm)) : it.nv > 0; });
        anc.forEach(function (a) { a.g = {items: [a]}; grp.push(a.g); });
        seg.forEach(function (it) { if (it.g) return; var best = null, bd = 1e9; anc.forEach(function (a) { if (a.p !== it.p) return; var dd = Math.abs(a.y - it.y) + (a.y < it.y ? 0.5 : 0); if (dd < bd) { bd = dd; best = a; } }); if (best && bd <= (it.nv ? 10 : 30)) best.g.items.push(it); });
      }
      grp.forEach(function (g) { var v = {}, nm = g.items.sort(function (a, b) { return a.p - b.p || b.y - a.y; }).map(function (it) { Object.keys(it.v).forEach(function (k) { v[k] = it.v[k]; }); return it.nm; }).filter(Boolean).join(' '); simpan(nm, v); });
      seg = [];
    };
    lines.forEach(function (ln) {
      var w = ln.w, codes = w.filter(function (x) { return isC(x.s); });
      if (codes.length >= 3 && codes.length >= w.length * 0.6) { olah(); var cs = codes.map(function (x) { return {k: isC(x.s), cx: x.cx}; }).sort(function (a, b) { return a.cx - b.cx; }); hdr = {cols: cs.map(function (c, i2) { return {k: c.k, cx: c.cx, a: i2 ? (cs[i2 - 1].cx + c.cx) / 2 : c.cx - (cs[1].cx - c.cx) / 2, b: i2 < cs.length - 1 ? (c.cx + cs[i2 + 1].cx) / 2 : c.cx + (c.cx - cs[i2 - 1].cx) / 2}; })}; var kg = kolomGaris(ln, cs); if (kg) hdr.cols = kg; return; }
      if (!hdr) return;
      if (w.filter(function (x) { return /^(BK|PL|CPMK|Sub|PPL)[\s\-.]*\d/i.test(x.s); }).length >= 3) { olah(); hdr = null; return; }
      var left = hdr.cols[0].a, right = hdr.cols[hdr.cols.length - 1].b;
      var lead = w.filter(function (x) { return x.cx < left; }), inC = w.filter(function (x) { return x.cx >= left && x.cx <= right; });
      var vals = {}, nv = 0, teks = 0;
      inC.forEach(function (x) { var v = nilai(x.s); if (v == null) { if (/[a-z]{3}/i.test(x.s)) teks++; return; } var c = hdr.cols.filter(function (c2) { return x.cx >= c2.a && x.cx < c2.b; })[0]; if (c) { vals[c.k] = v; nv++; } });
      if (teks >= 2 && !nv) { olah(); hdr = null; return; } // paragraf/judul baru: tabel selesai
      var no = lead.length && /^\d{1,3}[.)]?$/.test(lead[0].s) ? lead[0].s : null, nmT = lead.filter(function (x, i2) { return !(i2 === 0 && no); }).map(function (x) { return x.s; }).join(' ');
      if (!nmT && !nv && !no) return;
      seg.push({p: ln.p, y: ln.y, no: no, nm: nmT, v: vals, nv: nv});
    });
    olah();
    return {cpl: cpl, mk: mk, persen: persen};
  }
  function nkMk(s) { return String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function kurMk(nama) {
    if (!P.kur) return null; var a = nkMk(nama), A = a.split(' '), best = null, bs = 0;
    P.kur.mk.forEach(function (m) {
      var b = nkMk(m.nama), B = b.split(' '), sc = a === b ? 1 : (a && b && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) ? 0.9 : A.filter(function (w) { return B.indexOf(w) >= 0; }).length / Math.max(A.length, B.length);
      var num = Object.keys(m.cpl).some(function (k) { return m.cpl[k] > 0; }); sc += num ? 0.01 : 0;
      if (sc > bs) { bs = sc; best = m; }
    });
    return bs >= 0.75 ? best : null;
  }
  function kurInfo() {
    var K = P.kur;
    if (!K) { $$('#kurMsg,#kurMsg2').forEach(function (e) { e.innerHTML = ''; }); return; }
    var cocok = P.files.filter(function (f) { return kurMk(f.mk.nama); }).length;
    var htm = '<div class="note g"><b>' + esc(L('Kurikulum terbaca', 'Curriculum read')) + ':</b> ' + esc(K.nama || '') + ' &middot; ' + K.cpl.length + ' CPL &middot; ' + K.mk.length + ' ' + esc(L('mata kuliah di matriks MK-CPL', 'courses in the course-CPL matrix')) + (P.files.length ? ' &middot; ' + cocok + '/' + P.files.length + ' ' + esc(L('laporan cocok dengan kurikulum', 'reports matched to the curriculum')) : '') + ' <button class="btn o btnKurDel" style="margin-left:8px;padding:2px 10px"><i class="fa fa-times"></i> ' + esc(L('Lepas', 'Remove')) + '</button></div>';
    $$('#kurMsg,#kurMsg2').forEach(function (e) { e.innerHTML = htm; });
    $$('.btnKurDel').forEach(function (b) { b.onclick = function () { P.kur = null; try { localStorage.removeItem(KUR_LS); } catch (e) {} kurInfo(); }; });
    // pemeriksaan kewajaran: bila hampir semua baris berjumlah 100%, baris lain kemungkinan salah baca (mis. hasil OCR)
    var pr = K.mk.map(function (m) { var v = Object.keys(m.cpl).map(function (k) { return +m.cpl[k] || 0; }); return {nama: m.nama, jml: v.reduce(function (a, b) { return a + b; }, 0), ada: v.some(function (x) { return x > 0; })}; }).filter(function (m) { return m.ada; });
    var pas = pr.filter(function (m) { return Math.abs(m.jml - 100) <= 1; });
    if (pr.length >= 5 && pas.length >= pr.length * 0.7 && pas.length < pr.length) {
      var cek = pr.filter(function (m) { return Math.abs(m.jml - 100) > 1; });
      $$('#kurMsg .note,#kurMsg2 .note').forEach(function (e) { e.insertAdjacentHTML('beforeend', '<div class="small" style="margin-top:6px;color:#9a4a12"><b>' + esc(L('Perlu diperiksa', 'Please check')) + ':</b> ' + esc(L('jumlah persentase CPL mata kuliah berikut tidak 100%, kemungkinan salah baca. Periksa dokumen kurikulumnya atau unggah versi Word/PDF teks', 'the CPL percentages of these courses do not add up to 100%, possibly misread. Check the curriculum document or upload a Word/text PDF version')) + ': ' + cek.map(function (m) { return esc(m.nama) + ' (' + fmt(m.jml) + '%)'; }).join(', ') + '.</div>'); });
    }
  }
  function bacaKur(file) {
    var isPdf = /\.pdf$/i.test(file.name);
    if (!isPdf && !/\.docx$/i.test(file.name)) { kurMsgAll(esc(L('Dokumen kurikulum harus berformat Word (.docx) atau PDF.', 'The curriculum document must be a Word (.docx) or PDF file.')), 'r'); return; }
    var say = function (t) { kurMsgAll('<span class="spin"></span> ' + esc(t)); };
    say(L('Membaca dokumen kurikulum ...', 'Reading the curriculum document ...'));
    file.arrayBuffer().then(function (buf) { return isPdf ? pdfRows(buf, say, {ocrEmpty: true}) : docxRows(buf); }).then(function (d) {
      var K = isPdf ? parseKurPdf(d) : parseKur(d); K.nama = file.name;
      if (!K.cpl.length && !K.mk.length) throw new Error(L('Tabel CPL dan matriks mata kuliah-CPL tidak ditemukan di dokumen ini.', 'No CPL table or course-CPL matrix was found in this document.'));
      P.kur = K; try { localStorage.setItem(KUR_LS, JSON.stringify(K)); } catch (e) {} kurInfo();
    }).catch(function (e) { kurMsgAll(esc(e.message || String(e)), 'r'); });
  }
  function kurMsgAll(h, c) { msg('#kurMsg', h, c); if ($('#kurMsg2')) msg('#kurMsg2', h, c); }
  function pCompute() {
    var thr = parseFloat($('#pThr').value) || 70, target = parseFloat($('#pTarget').value) || 75;
    var cplD = {}, studs = {}, mat = {};
    P.files.forEach(function (f, fi) {
      f.rows.forEach(function (r) {
        if (!cplD[r.cpl] || (!cplD[r.cpl].desk && r.desk)) cplD[r.cpl] = {kode: r.cpl, desk: r.desk || ''};
        var w = (f.mk.sks || 1) * (r.bobot || 0); if (!w || isNaN(r.nilai)) return;
        var s = studs[r.nim] = studs[r.nim] || {nim: r.nim, nama: r.nama, acc: {}, mk: {}};
        var a = s.acc[r.cpl] = s.acc[r.cpl] || {n: 0, d: 0, k: 0}; a.n += w * r.nilai; a.d += w; a.k++; s.mk[fi] = 1;
        var m = mat[fi + '|' + r.cpl] = mat[fi + '|' + r.cpl] || {n: 0, d: 0}; m.n += r.nilai; m.d++;
      });
    });
    var cpls = Object.keys(cplD).sort(function (a, b) { var na = +(/\d+/.exec(a) || [0])[0], nb = +(/\d+/.exec(b) || [0])[0]; return na - nb || a.localeCompare(b); }).map(function (k) { return cplD[k]; });
    if (P.kur && P.kur.cpl.length) { var kc = P.kur.cpl.map(function (c) { return {kode: c.kode, desk: c.desk || (cplD[c.kode] || {}).desk || ''}; }); cpls = kc.concat(cpls.filter(function (c) { return !kc.some(function (x) { return x.kode === c.kode; }); })); }
    P.files.forEach(function (f) { var km = kurMk(f.mk.nama); f.kur = km ? km.cpl : null; f.bob = {}; f.rows.forEach(function (r) { if (f.bob[r.cpl] == null) f.bob[r.cpl] = r.bobot; }); });
    var sl = Object.keys(studs).map(function (k) { var s = studs[k]; s.cpl = {}; cpls.forEach(function (c) { var a = s.acc[c.kode]; s.cpl[c.kode] = a && a.d ? a.n / a.d : null; }); s.nmk = Object.keys(s.mk).length; return s; }).sort(function (a, b) { return a.nim.localeCompare(b.nim); });
    var rc = cpls.map(function (c) { var vals = sl.map(function (s) { return s.cpl[c.kode]; }).filter(function (v) { return v != null; }); var avg = vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length || 1); var pass = vals.filter(function (v) { return v >= thr; }).length; var nmk = P.files.filter(function (f, fi) { return mat[fi + '|' + c.kode]; }).length; var nkur = P.kur ? P.kur.mk.filter(function (m) { return m.cpl[c.kode] != null; }).length : null; if (!vals.length) return {kode: c.kode, desk: c.desk, avg: null, pass: 0, n: 0, pct: null, nmk: 0, nkur: nkur, ok: false, nd: true}; return {kode: c.kode, desk: c.desk, avg: avg, pass: pass, n: vals.length, pct: pass / vals.length * 100, nmk: nmk, nkur: nkur, ok: avg >= thr && pass / vals.length * 100 >= target}; });
    P.res = {thr: thr, target: target, cpls: cpls, studs: sl, rc: rc, mat: mat};
  }
  function rv(x) { return x == null ? null : r1(x); }
  function stTxt(r) { return r.nd ? L('Belum diukur', 'Not measured') : r.ok ? L('Tercapai', 'Achieved') : L('Belum tercapai', 'Not achieved'); }
  function pctTxt(x) { return x == null ? '' : x === 0 ? '\u2713' : String(r1(x)).replace('.', ',') + '%'; }
  // isi sel matriks MK x CPL: [persentase kaitan (kurikulum, atau bobot RPS bila kurikulum tidak ada), rata-rata kelas]
  function mxCell(f, fi, kode) {
    var R = P.res, m = R.mat[fi + '|' + kode], p = f.kur ? f.kur[kode] : f.bob[kode];
    return [p == null ? null : p, m ? m.n / m.d : null];
  }
  function mjml(r) { return r.nkur != null ? r.nmk + '/' + r.nkur : String(r.nmk); }
  function pAvg(R) { var m = R.rc.filter(function (r) { return !r.nd; }); return m.length ? m.reduce(function (a, r) { return a + r.avg; }, 0) / m.length : null; }
  function pRender() {
    var R = P.res, thr = R.thr;
    $('#pSub').innerHTML = esc(['Program Studi ' + $('#pProdi').value, $('#pTa').value].filter(Boolean).join(' \u00b7 ')) + '<br>' + P.files.length + ' mata kuliah digabung &middot; batas tercapai &ge; ' + thr + ' &middot; target ketuntasan &ge; ' + R.target + '%';
    $('#pStats').innerHTML = [[P.files.length, 'mata kuliah'], [R.studs.length, 'mahasiswa'], [R.rc.filter(function (r) { return r.ok; }).length + '/' + R.rc.length, 'CPL tercapai'], [R.rc.filter(function (r) { return !r.nd; }).length + '/' + R.rc.length, 'CPL diukur'], [fmt(pAvg(R)), 'rata-rata CPL diukur']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    var lab = R.rc.map(function (r) { return r.kode; });
    var gap = function (d) { d.spanGaps = true; return d; };
    radar('chP', lab, [gap(ds('Rata-rata mahasiswa', R.rc.map(function (r) { return rv(r.avg); }), '#2f7a3a', 'rgba(47,122,58,.18)')), ds('Batas tercapai (' + thr + ')', new Array(lab.length).fill(thr), '#f2b705', null, [6, 4])]);
    radar('chPPct', lab, [gap(ds('% mahasiswa tuntas', R.rc.map(function (r) { return rv(r.pct); }), '#1f5e2a', 'rgba(242,183,5,.25)')), ds('Target (' + R.target + '%)', new Array(lab.length).fill(R.target), '#b4402e', null, [6, 4])]);
    $('#tblP').innerHTML = '<thead><tr><th>CPL</th><th>Deskripsi</th>' + (P.kur && P.kur.persen ? '<th class="r">Bobot kurikulum</th>' : '') + '<th class="r">' + (P.kur ? 'MK diukur / kurikulum' : 'Jumlah MK') + '</th><th class="r">Rata-rata</th><th class="r">Mhs &ge; ' + thr + '</th><th class="r">% tuntas</th><th class="c">Status</th></tr></thead><tbody>' + R.rc.map(function (r) { return '<tr' + (r.nd ? ' style="opacity:.6"' : '') + '><td><b>' + esc(r.kode) + '</b></td><td>' + esc(r.desk) + '</td>' + (P.kur && P.kur.persen ? '<td class="r">' + esc(pctTxt(P.kur.persen[r.kode])) + '</td>' : '') + '<td class="r">' + mjml(r) + '</td><td class="r">' + (r.nd ? '-' : '<span class="sc ' + (r.avg >= thr ? 'ok' : 'no') + '">' + fmt(r.avg) + '</span>') + '</td><td class="r">' + (r.nd ? '-' : r.pass + '/' + r.n) + '</td><td class="r">' + (r.nd ? '-' : fmt(r.pct) + '%') + '</td><td class="c"><span class="pill ' + (r.nd ? '' : r.ok ? 'ok' : 'no') + '">' + stTxt(r) + '</span></td></tr>'; }).join('') + '</tbody>';
    $('#tblPM').innerHTML = '<thead><tr><th>No</th><th>NIM</th><th>Nama</th><th class="r">MK</th>' + R.cpls.map(function (c) { return '<th class="c">' + esc(c.kode) + '</th>'; }).join('') + '<th class="c">CPL tercapai</th></tr></thead><tbody>' + R.studs.map(function (s, i) { var dn = R.cpls.filter(function (c) { return s.cpl[c.kode] != null; }); var ok = dn.filter(function (c) { return s.cpl[c.kode] >= thr; }).length; return '<tr class="click" data-i="' + i + '"><td>' + (i + 1) + '</td><td>' + esc(s.nim) + '</td><td>' + esc(s.nama) + '</td><td class="r">' + s.nmk + '</td>' + R.cpls.map(function (c) { var v = s.cpl[c.kode]; return '<td class="c">' + (v == null ? '<span class="small">-</span>' : '<span class="sc ' + (v >= thr ? 'ok' : 'no') + '">' + fmt(v) + '</span>') + '</td>'; }).join('') + '<td class="c">' + ok + '/' + dn.length + '</td></tr>'; }).join('') + '</tbody>';
    $$('#tblPM tr.click').forEach(function (tr) { tr.onclick = function () { pSel(+tr.dataset.i); }; });
    $('#tblPX').innerHTML = '<thead><tr><th>Mata kuliah</th><th class="r">SKS</th>' + R.cpls.map(function (c) { return '<th class="c">' + esc(c.kode) + '</th>'; }).join('') + '</tr></thead><tbody>' + P.files.map(function (f, fi) { return '<tr><td><b>' + esc(f.mk.nama) + '</b><div class="small">' + esc([f.mk.kode, f.mk.ta].filter(Boolean).join(' \u00b7 ')) + (P.kur && !f.kur ? ' \u00b7 <span class="no">' + esc(L('tidak ditemukan di kurikulum', 'not found in curriculum')) + '</span>' : '') + '</div></td><td class="r">' + esc(f.mk.sks) + '</td>' + R.cpls.map(function (c) { var x = mxCell(f, fi, c.kode); if (x[0] == null && x[1] == null) return '<td class="c small">-</td>'; return '<td class="c">' + (x[0] != null ? '<div class="small"><b>' + esc(pctTxt(x[0])) + '</b></div>' : '') + (x[1] != null ? '<span class="sc ' + (x[1] >= thr ? 'ok' : 'no') + '">' + fmt(x[1]) + '</span>' : '<span class="small">' + esc(L('belum diukur', 'not measured')) + '</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    $('#pMetode').innerHTML = pMetode();
    pSel(0); $('#pHasil').classList.remove('hide'); setTimeout(function () { gulir($('#pHasil')); }, 60);
  }
  function pMetode() { return '<b>Nilai CPL prodi seorang mahasiswa</b> = rata-rata tertimbang nilai CPL-nya dari semua mata kuliah yang mendukung CPL tersebut; bobotnya = SKS mata kuliah &times; bobot CPL di mata kuliah itu. <b>CPL prodi tercapai</b> bila rata-rata mahasiswa &ge; ' + P.res.thr + ' dan sedikitnya ' + P.res.target + '% mahasiswa mencapai batas tersebut. Mahasiswa dicocokkan antarmata kuliah melalui NIM.'; }
  function pSel(i) {
    var R = P.res, s = R.studs[i]; if (!s) return; P.sel = i;
    $$('#tblPM tr.click').forEach(function (tr) { tr.classList.toggle('sel', +tr.dataset.i === i); });
    $('#pMhsT').textContent = 'CPL: ' + (s.nama || s.nim) + ' (' + s.nmk + ' MK)';
    radar('chPM', R.cpls.map(function (c) { return c.kode; }), [Object.assign(ds(s.nama || s.nim, R.cpls.map(function (c) { return s.cpl[c.kode] == null ? null : r1(s.cpl[c.kode]); }), '#1f5e2a', 'rgba(242,183,5,.25)'), {spanGaps: true}), Object.assign(ds('Rata-rata prodi', R.rc.map(function (r) { return rv(r.avg); }), '#5f9e3f', null, [4, 3]), {spanGaps: true})]);
    $('#btnPPdfMhs').disabled = false;
  }
  /* ---------- evaluasi prodi: analisis CPL, evaluasi MK, SWOT & rencana tindak lanjut ---------- */
  function daftar(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' dan ', ' and ') + a[a.length - 1]; }
  function pendek(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '...' : s; }
  function kurBelum(kode) { if (!P.kur) return null; var ada = P.files.map(function (f) { return nkMk(f.mk.nama); }); return P.kur.mk.filter(function (m) { return m.cpl[kode] != null && !P.files.some(function (f) { return kurMk(f.mk.nama) === m; }); }).sort(function (a, b) { return (b.cpl[kode] || 0) - (a.cpl[kode] || 0); }); }
  function pSusun() {
    var R = P.res, thr = R.thr, tg = R.target, F = P.files, o = {s: [], w: [], o: [], t: []}, rtl = [];
    var avgAll = pAvg(R) || 0, MZ = R.rc.filter(function (r) { return !r.nd; }), ND = R.rc.filter(function (r) { return r.nd; });
    var ok = R.rc.filter(function (r) { return r.ok; }), no = MZ.filter(function (r) { return !r.ok; }).sort(function (a, b) { return a.avg - b.avg; });
    var srt = MZ.slice().sort(function (a, b) { return b.avg - a.avg; }), hi = srt[0] || {kode: '-', avg: null}, lo = srt[srt.length - 1] || hi;
    var mkOf = function (k) { return F.map(function (f, fi) { var m = R.mat[fi + '|' + k]; return m ? {nama: f.mk.nama, v: m.n / m.d} : null; }).filter(Boolean).sort(function (a, b) { return a.v - b.v; }); };
    // A. analisis ketercapaian CPL
    var p = [];
    p.push(L('Analisis CPL dilakukan dengan menggabungkan ' + F.length + ' laporan evaluasi CPL dan CPMK mata kuliah yang memuat ' + R.studs.length + ' mahasiswa. Nilai CPL prodi setiap mahasiswa dihitung sebagai rata-rata tertimbang dari semua mata kuliah pendukungnya (bobot = SKS x bobot CPL di mata kuliah).',
      'The CPL analysis combines ' + F.length + ' course CPL and CPMK evaluation reports covering ' + R.studs.length + ' students. Each student\'s program CPL score is the weighted average over all supporting courses (weight = credits x CPL weight in the course).'));
    if (ND.length) p.push(L('Program studi memiliki ' + R.rc.length + ' CPL. Sebanyak ' + MZ.length + ' CPL sudah diukur melalui laporan mata kuliah yang digabung, sedangkan ' + daftar(ND.map(function (r) { return r.kode; })) + ' belum diukur karena belum ada laporan mata kuliah pendukungnya.' + (P.kur ? ' Mata kuliah pendukungnya menurut kurikulum: ' + ND.map(function (r) { var kb = kurBelum(r.kode) || []; return r.kode + ' (' + (kb.length ? kb.slice(0, 4).map(function (m) { return m.nama; }).join(', ') + (kb.length > 4 ? ', dan ' + (kb.length - 4) + ' lainnya' : '') : 'tidak tercantum di matriks') + ')'; }).join('; ') + '.' : ''), 'The study program has ' + R.rc.length + ' CPL. ' + MZ.length + ' CPL are measured through the combined course reports, while ' + daftar(ND.map(function (r) { return r.kode; })) + ' are not measured yet because no supporting course report was added.'));
    p.push(L('Rata-rata ketercapaian CPL yang diukur adalah ' + fmt(avgAll) + '. Sebanyak ' + ok.length + ' dari ' + MZ.length + ' CPL yang diukur tercapai (rata-rata >= ' + thr + ' dan sedikitnya ' + tg + '% mahasiswa tuntas). Capaian tertinggi ada pada ' + hi.kode + ' (' + fmt(hi.avg) + ')' + (MZ.length > 1 ? ', sedangkan capaian terendah ada pada ' + lo.kode + ' (' + fmt(lo.avg) + ').' : '.'),
      'The average attainment of the measured CPL is ' + fmt(avgAll) + '. ' + ok.length + ' of ' + MZ.length + ' measured CPL are attained (average >= ' + thr + ' and at least ' + tg + '% of students passing). The highest attainment is ' + hi.kode + ' (' + fmt(hi.avg) + ')' + (MZ.length > 1 ? ', while the lowest is ' + lo.kode + ' (' + fmt(lo.avg) + ').' : '.')));
    var bawah = MZ.filter(function (r) { return r.ok && r.avg < avgAll; });
    if (no.length) {
      p.push(L('CPL yang belum tercapai adalah ' + daftar(no.map(function (r) { return r.kode + ' (' + fmt(r.avg) + '; ' + fmt(r.pct) + '% tuntas)'; })) + '. Hal ini menunjukkan masih adanya kelemahan yang perlu diperbaiki pada semester berikutnya, dengan rincian:',
        'The CPL not yet attained are ' + daftar(no.map(function (r) { return r.kode + ' (' + fmt(r.avg) + '; ' + fmt(r.pct) + '% passing)'; })) + '. This shows weaknesses that need improvement next semester, as follows:'));
      no.forEach(function (r) {
        var mk = mkOf(r.kode), t = '\u2022 ' + r.kode + ': ' + L('didukung oleh ' + mk.length + ' mata kuliah', 'supported by ' + mk.length + ' course(s)') + (mk.length ? ' (' + mk.map(function (m) { return m.nama + ' ' + fmt(m.v); }).join('; ') + ')' : '') + '. ';
        if (mk.length === 1) t += L('Karena hanya satu mata kuliah yang berkontribusi, perlu dievaluasi kembali mata kuliah lain yang dapat mendukung CPL ini.', 'Because only one course contributes, other courses that could support this CPL should be reviewed.');
        else if (mk.length) t += L('Capaian terendah berasal dari ' + mk[0].nama + ' (' + fmt(mk[0].v) + '), sehingga pembelajaran dan asesmen mata kuliah tersebut perlu diperkuat.', 'The lowest contribution comes from ' + mk[0].nama + ' (' + fmt(mk[0].v) + '), so its learning and assessment should be strengthened.');
        var kb = kurBelum(r.kode); if (kb && kb.length) t += L(' Menurut kurikulum, ' + r.kode + ' juga didukung oleh ' + kb.length + ' mata kuliah lain yang belum masuk evaluasi ini (mis. ' + kb.slice(0, 3).map(function (m) { return m.nama; }).join(', ') + '), sehingga nilainya dapat berubah setelah laporan mata kuliah tersebut digabung.', ' According to the curriculum, ' + r.kode + ' is also supported by ' + kb.length + ' other course(s) not yet included (e.g. ' + kb.slice(0, 3).map(function (m) { return m.nama; }).join(', ') + '), so its value may change once those reports are added.');
        p.push(t);
      });
    } else p.push(L('Seluruh CPL telah tercapai. Meskipun demikian, ' + lo.kode + ' dengan capaian terendah tetap perlu dijaga agar tidak turun pada semester berikutnya.', 'All CPL are attained. Even so, ' + lo.kode + ', the lowest, should be maintained so that it does not decline next semester.'));
    if (bawah.length) p.push(L('CPL yang sudah tercapai tetapi masih di bawah rata-rata keseluruhan adalah ' + daftar(bawah.map(function (r) { return r.kode + ' (' + fmt(r.avg) + ')'; })) + '. CPL tersebut perlu dipantau agar capaiannya tidak turun pada periode berikutnya.', 'CPL attained but still below the overall average: ' + daftar(bawah.map(function (r) { return r.kode + ' (' + fmt(r.avg) + ')'; })) + '. These CPL should be monitored so that they do not decline in the next period.'));
    var satu = MZ.filter(function (r) { return r.nmk === 1 && r.ok; });
    if (satu.length) p.push(L(daftar(satu.map(function (r) { return r.kode; })) + ' baru didukung oleh satu mata kuliah dalam data ini, sehingga sebaran CPL di kurikulum perlu dipantau. Penambahan laporan dari mata kuliah pendukung lain akan membuat capaian CPL tersebut lebih terukur.', daftar(satu.map(function (r) { return r.kode; })) + (satu.length > 1 ? ' are each' : ' is') + ' supported by only one course in this data, so the spread of CPL across the curriculum should be monitored. Adding reports from other supporting courses will make the attainment of these CPL more robust.'));
    // B. evaluasi per mata kuliah
    var mkEv = F.map(function (f, fi) {
      var cpl = R.cpls.map(function (c) { var m = R.mat[fi + '|' + c.kode]; return m ? c.kode + ' ' + fmt(m.n / m.d) : null; }).filter(Boolean), t = '';
      if (f.cpmk && f.cpmk.length) {
        var av = f.cpmk.reduce(function (a, c) { return a + c[2]; }, 0) / f.cpmk.length, nk = f.cpmk.filter(function (c) { return !c[4]; }), sr = f.cpmk.slice().sort(function (a, b) { return b[2] - a[2]; });
        t = L('Rata-rata ketercapaian CPMK pada mata kuliah ini adalah ' + fmt(av) + '. ', 'The average CPMK attainment in this course is ' + fmt(av) + '. ');
        if (!nk.length) t += L('Seluruh CPMK (' + f.cpmk.length + ') tercapai; capaian tertinggi pada ' + sr[0][0] + ' (' + fmt(sr[0][2]) + ')' + (f.cpmk.length > 1 ? ' dan terendah pada ' + sr[sr.length - 1][0] + ' (' + fmt(sr[sr.length - 1][2]) + ') yang tetap perlu dijaga.' : '.'), 'All ' + f.cpmk.length + ' CPMK are attained; the highest is ' + sr[0][0] + ' (' + fmt(sr[0][2]) + ')' + (f.cpmk.length > 1 ? ' and the lowest ' + sr[sr.length - 1][0] + ' (' + fmt(sr[sr.length - 1][2]) + '), which should be maintained.' : '.'));
        else t += L('CPMK yang belum tercapai: ' + nk.map(function (c) { return c[0] + ' (' + fmt(c[2]) + '; ' + fmt(c[3]) + '% tuntas), yaitu ' + pendek(c[1], 110); }).join('; ') + '. Diperlukan perbaikan strategi pembelajaran, latihan, dan umpan balik pada CPMK tersebut.', 'CPMK not yet attained: ' + nk.map(function (c) { return c[0] + ' (' + fmt(c[2]) + '; ' + fmt(c[3]) + '% passing), i.e. ' + pendek(c[1], 110); }).join('; ') + '. The learning strategy, practice, and feedback for these CPMK need improvement.');
      } else t = L('Data CPMK tidak tersedia karena laporan mata kuliah dibuat dengan versi lama; unduh ulang laporannya agar CPMK ikut dianalisis.', 'CPMK data is unavailable because the course report was made with an older version; re-download it so CPMK can be analysed.');
      if (cpl.length) t += L(' Kontribusi pada CPL: ', ' Contribution to CPL: ') + cpl.join(', ') + '.';
      return t;
    });
    // C. SWOT
    var mkOk = F.filter(function (f) { return f.cpmk && f.cpmk.length && f.cpmk.every(function (c) { return c[4]; }); }), mkNo = F.filter(function (f) { return f.cpmk && f.cpmk.some(function (c) { return !c[4]; }); }), lama = F.filter(function (f) { return !f.cpmk || !f.cpmk.length; });
    var belum = R.studs.filter(function (s) { return R.cpls.some(function (c) { return s.cpl[c.kode] != null && s.cpl[c.kode] < thr; }); }).length, n = R.studs.length || 1;
    var unggul = R.studs.filter(function (s) { var d = R.cpls.filter(function (c) { return s.cpl[c.kode] != null; }); return d.length && d.every(function (c) { return s.cpl[c.kode] >= 80; }); }).length;
    if (MZ.length && ok.length === MZ.length) o.s.push(L('Seluruh CPL yang diukur (' + MZ.length + ') tercapai di tingkat program studi.', 'All measured CPL (' + MZ.length + ') are attained at program level.'));
    srt.filter(function (r) { return r.ok; }).slice(0, 3).forEach(function (r) { o.s.push(L(r.kode + ' tercapai dengan rata-rata ' + fmt(r.avg) + ' dan ' + fmt(r.pct) + '% mahasiswa tuntas.', r.kode + ' is attained with an average of ' + fmt(r.avg) + ' and ' + fmt(r.pct) + '% of students passing.')); });
    if (avgAll >= thr) o.s.push(L('Rata-rata seluruh CPL ' + fmt(avgAll) + ', di atas batas tercapai (' + thr + ').', 'The average across all CPL is ' + fmt(avgAll) + ', above the threshold (' + thr + ').'));
    if (mkOk.length) o.s.push(L(mkOk.length + ' dari ' + F.length + ' mata kuliah mencapai seluruh CPMK-nya.', mkOk.length + ' of ' + F.length + ' courses attain all of their CPMK.'));
    if (!o.s.length) o.s.push(L('Capaian tertinggi ada pada ' + hi.kode + ' (' + fmt(hi.avg) + ').', 'The highest attainment is ' + hi.kode + ' (' + fmt(hi.avg) + ').'));
    no.forEach(function (r) { o.w.push(L(r.kode + ' belum tercapai: rata-rata ' + fmt(r.avg) + ', ' + fmt(r.pct) + '% mahasiswa tuntas (target ' + tg + '%).', r.kode + ' is not yet attained: average ' + fmt(r.avg) + ', ' + fmt(r.pct) + '% of students passing (target ' + tg + '%).')); });
    if (!no.length && MZ.length > 1) o.w.push(L('Capaian terendah ada pada ' + lo.kode + ' (' + fmt(lo.avg) + ').', 'The lowest attainment is ' + lo.kode + ' (' + fmt(lo.avg) + ').'));
    if (mkNo.length) o.w.push(L('Mata kuliah dengan CPMK belum tercapai: ' + mkNo.map(function (f) { return f.mk.nama; }).join(', ') + '.', 'Courses with unattained CPMK: ' + mkNo.map(function (f) { return f.mk.nama; }).join(', ') + '.'));
    var tipis = MZ.filter(function (r) { return r.nmk === 1; });
    if (ND.length) o.w.push(L(daftar(ND.map(function (r) { return r.kode; })) + ' belum diukur sehingga ketercapaian seluruh CPL prodi belum tergambar utuh.', daftar(ND.map(function (r) { return r.kode; })) + (ND.length > 1 ? ' are' : ' is') + ' not measured yet, so the full picture of program CPL attainment is incomplete.'));
    if (tipis.length) o.w.push(L(daftar(tipis.map(function (r) { return r.kode; })) + ' hanya didukung satu mata kuliah sehingga sebaran CPL belum merata.', daftar(tipis.map(function (r) { return r.kode; })) + (tipis.length > 1 ? ' are each supported by only one course, so CPL coverage is uneven.' : ' is supported by only one course, so CPL coverage is uneven.')));
    if (mkOk.length && (mkNo.length || no.length)) o.o.push(L('Praktik pembelajaran pada mata kuliah yang seluruh CPMK-nya tercapai (' + mkOk.slice(0, 3).map(function (f) { return f.mk.nama; }).join(', ') + ') dapat dibagikan ke mata kuliah lain.', 'Teaching practices in courses that attain all CPMK (' + mkOk.slice(0, 3).map(function (f) { return f.mk.nama; }).join(', ') + ') can be shared with other courses.'));
    if (unggul) o.o.push(L(unggul + ' mahasiswa mencapai seluruh CPL dengan nilai >= 80 dan dapat dilibatkan sebagai tutor sebaya.', unggul + ' students attain every CPL with scores >= 80 and can serve as peer tutors.'));
    o.o.push(L('Hasil evaluasi ini dapat menjadi dasar peninjauan kurikulum, distribusi CPL-CPMK, dan RPS pada semester berikutnya.', 'These results can inform the review of the curriculum, CPL-CPMK distribution, and RPS next semester.'));
    o.o.push(L('Menambahkan laporan mata kuliah lain akan membuat pemetaan capaian CPL prodi lebih utuh.', 'Adding reports from more courses will give a fuller picture of program CPL attainment.'));
    if (belum) o.t.push(L(belum + ' mahasiswa (' + fmt(belum / n * 100) + '%) belum mencapai batas pada sedikitnya satu CPL; bila tidak ditindaklanjuti dapat menghambat ketercapaian profil lulusan.', belum + ' students (' + fmt(belum / n * 100) + '%) are below the threshold on at least one CPL; without follow-up this may hinder the graduate profile.'));
    if (tipis.length) o.t.push(L('CPL yang bergantung pada satu mata kuliah rentan turun bila mata kuliah tersebut bermasalah.', 'CPL that depend on a single course are vulnerable if that course has problems.'));
    if (lama.length) o.t.push(L(lama.length + ' laporan mata kuliah belum memuat data CPMK sehingga analisis CPMK belum lengkap.', lama.length + ' course reports contain no CPMK data, so the CPMK analysis is incomplete.'));
    if (!o.t.length) o.t.push(L('Belum tampak ancaman berarti dari data nilai; perhatikan faktor luar seperti kehadiran, beban studi, dan kesiapan sarana.', 'No significant threat appears in the grade data; watch external factors such as attendance, study load, and facilities.'));
    // D. rencana tindak lanjut
    var sem = L('Semester berikutnya', 'Next semester'), kp = L('Koordinator Prodi / Tim Kurikulum', 'Program Coordinator / Curriculum Team'), tgt = L('Rata-rata >= ' + thr + ' dan >= ' + tg + '% mahasiswa tuntas', 'Average >= ' + thr + ' and >= ' + tg + '% of students passing');
    no.forEach(function (r) { var mk = mkOf(r.kode); rtl.push([L(r.kode + ' belum tercapai (rata-rata ' + fmt(r.avg) + '; ' + fmt(r.pct) + '% tuntas)', r.kode + ' not yet attained (average ' + fmt(r.avg) + '; ' + fmt(r.pct) + '% passing)'), (mk.length === 1 ? L('Tinjau mata kuliah lain yang dapat mendukung ' + r.kode + ' dan distribusikan ulang CPL; perkuat', 'Review other courses that could support ' + r.kode + ' and redistribute the CPL; strengthen') : L('Perkuat', 'Strengthen')) + L(' pembelajaran dan asesmen di mata kuliah pendukung' + (mk.length ? ' (terutama ' + mk[0].nama + ')' : '') + '.', ' learning and assessment in the supporting courses' + (mk.length ? ' (especially ' + mk[0].nama + ')' : '') + '.'), tgt, sem, kp + L(' dan dosen pengampu', ' and course lecturers')]); });
    mkNo.forEach(function (f) { var nk = f.cpmk.filter(function (c) { return !c[4]; }).map(function (c) { return c[0]; }); rtl.push([L(f.mk.nama + ': ' + nk.join(', ') + ' belum tercapai', f.mk.nama + ': ' + nk.join(', ') + ' not yet attained'), L('Perbaiki strategi pembelajaran, latihan, dan instrumen penilaian untuk ' + nk.join(', ') + '; perbarui RPS.', 'Improve the learning strategy, practice, and assessment instruments for ' + nk.join(', ') + '; update the RPS.'), L('Seluruh CPMK tercapai', 'All CPMK attained'), sem, L('Dosen pengampu ' + f.mk.nama, 'Lecturer(s) of ' + f.mk.nama)]); });
    if (belum) rtl.push([L(belum + ' mahasiswa belum mencapai batas pada sedikitnya satu CPL', belum + ' students below the threshold on at least one CPL'), L('Pendampingan akademik oleh dosen PA dan remedial terarah pada CPL yang belum tercapai.', 'Academic mentoring by advisors and targeted remedial work on unattained CPL.'), L('Setiap mahasiswa mencapai nilai >= ' + thr + ' pada setiap CPL', 'Every student scores >= ' + thr + ' on every CPL'), sem, L('Dosen PA / dosen pengampu', 'Academic advisors / lecturers')]);
    if (!no.length) rtl.push([L('Semua CPL tercapai', 'All CPL attained'), L('Dokumentasikan praktik baik dan pertimbangkan menaikkan target ketuntasan.', 'Document good practices and consider raising the pass target.'), L('Capaian tetap atau lebih tinggi', 'Attainment maintained or higher'), sem, kp]);
    if (ND.length) rtl.push([L(daftar(ND.map(function (r) { return r.kode; })) + ' belum diukur', daftar(ND.map(function (r) { return r.kode; })) + ' not measured'), L('Kumpulkan laporan evaluasi CPL dan CPMK dari mata kuliah pendukung CPL tersebut (lihat matriks MK-CPL kurikulum) dan gabungkan pada evaluasi berikutnya.', 'Collect CPL and CPMK evaluation reports from the courses supporting these CPL (see the curriculum course-CPL matrix) and include them in the next evaluation.'), L('Seluruh CPL prodi terukur', 'All program CPL measured'), L('Akhir semester berikutnya', 'End of next semester'), L('Koordinator Prodi / dosen pengampu', 'Program Coordinator / lecturers')]);
    rtl.push([L('Distribusi CPL dan CPMK antarmata kuliah', 'Distribution of CPL and CPMK across courses'), L('Evaluasi dan tinjau kembali distribusi CPL-CPMK pada setiap mata kuliah agar CPL tersebar merata.', 'Evaluate and review the CPL-CPMK distribution in each course so the CPL are spread evenly.'), L('Matriks CPL-MK hasil revisi', 'Revised CPL-course matrix'), L('Awal semester berikutnya', 'Start of next semester'), kp]);
    rtl.push([L('Keterlibatan mahasiswa dan mutu pembelajaran', 'Student engagement and teaching quality'), L('Gunakan metode pembelajaran aktif (diskusi, studi kasus, proyek), beri umpan balik yang jelas, dan adakan pelatihan asesmen OBE bagi dosen.', 'Use active learning (discussion, case studies, projects), give clear feedback, and hold OBE assessment training for lecturers.'), L('Pelatihan terlaksana; capaian CPL meningkat', 'Training held; CPL attainment improves'), sem, kp]);
    rtl.push([L('Pemantauan berkelanjutan', 'Continuous monitoring'), L('Lakukan monitoring dan evaluasi capaian CPL setiap semester bersama survei kepuasan pembelajaran.', 'Monitor and evaluate CPL attainment every semester together with a learning satisfaction survey.'), L('Laporan evaluasi tiap semester', 'Evaluation report each semester'), L('Setiap akhir semester', 'End of every semester'), L('Gugus Kendali Mutu / Koordinator Prodi', 'Quality Assurance Unit / Program Coordinator')]);
    // BAB I, kata pengantar, simpulan (berdasarkan data yang diunggah)
    var prodi = $('#pProdi').value || '', taP = $('#pTa').value || '', nmL = L('Program Studi ' + prodi, 'the ' + prodi + ' study program');
    var pengantar = [L('Puji syukur ke hadirat Tuhan Yang Maha Esa sehingga Laporan Evaluasi Ketercapaian CPL dan CPMK ' + nmL + (taP ? ' periode ' + taP : '') + ' dapat diselesaikan. Laporan ini disusun sebagai bagian dari pelaksanaan sistem penjaminan mutu internal program studi, khususnya tahap evaluasi ketercapaian capaian pembelajaran lulusan.', 'We are grateful that the CPL and CPMK Attainment Evaluation Report of ' + nmL + (taP ? ' for the ' + taP + ' period' : '') + ' has been completed. It is part of the internal quality assurance of the study program, specifically the evaluation of graduate learning outcome attainment.'),
      L('Laporan ini disusun dari ' + F.length + ' laporan evaluasi mata kuliah yang mencakup ' + R.studs.length + ' mahasiswa. Isinya meliputi pendahuluan, metode evaluasi, hasil pengukuran ketercapaian CPL dan CPMK, analisis dan evaluasi termasuk analisis SWOT, serta simpulan dan rencana tindak lanjut. Laporan evaluasi setiap mata kuliah dilampirkan sebagai data pendukung.', 'This report is compiled from ' + F.length + ' course evaluation reports covering ' + R.studs.length + ' students. It contains the introduction, evaluation method, measured CPL and CPMK attainment, analysis and evaluation including a SWOT analysis, and the conclusions and follow-up plan. Each course evaluation report is attached as supporting data.'),
      L('Terima kasih kami sampaikan kepada dosen pengampu yang telah menyusun laporan evaluasi mata kuliah dan kepada semua pihak yang membantu. Semoga laporan ini bermanfaat sebagai dasar perbaikan pembelajaran dan kurikulum secara berkelanjutan.', 'We thank the lecturers who prepared the course evaluation reports and everyone who helped. We hope this report serves as a basis for continuous improvement of learning and the curriculum.')];
    var lb = [L('Kurikulum ' + nmL + ' dirancang dengan pendekatan pendidikan berbasis luaran (Outcome-Based Education/OBE). Dalam pendekatan ini, keberhasilan pembelajaran diukur dari ketercapaian Capaian Pembelajaran Lulusan (CPL) yang ditetapkan dalam kurikulum dan dijabarkan menjadi Capaian Pembelajaran Mata Kuliah (CPMK) pada setiap mata kuliah, bukan hanya dari nilai akhir mata kuliah.', 'The curriculum of ' + nmL + ' follows Outcome-Based Education (OBE). In this approach, learning success is measured by the attainment of the Graduate Learning Outcomes (CPL) set in the curriculum and broken down into Course Learning Outcomes (CPMK) in every course, not only by final course grades.'),
      L('Sistem penjaminan mutu internal perguruan tinggi dijalankan melalui siklus penetapan, pelaksanaan, evaluasi, pengendalian, dan peningkatan (PPEPP) standar pendidikan tinggi. Evaluasi ketercapaian CPL dan CPMK merupakan bagian dari tahap evaluasi dan pengendalian, sehingga hasilnya perlu ditindaklanjuti dengan perbaikan pembelajaran.', 'The internal quality assurance system runs through the cycle of setting, implementing, evaluating, controlling, and improving (PPEPP) higher education standards. Evaluating CPL and CPMK attainment is part of the evaluation and control stages, so its results must lead to improvements in learning.'),
      L('Berdasarkan hal tersebut, ' + nmL + ' melakukan evaluasi ketercapaian CPL dan CPMK' + (taP ? ' pada periode ' + taP : '') + ' menggunakan ' + F.length + ' laporan evaluasi mata kuliah yang mencakup ' + R.studs.length + ' mahasiswa. Dari ' + R.rc.length + ' CPL program studi, ' + MZ.length + ' CPL dapat diukur dari data tersebut' + (ND.length ? ', sedangkan ' + ND.length + ' CPL lainnya belum memiliki laporan mata kuliah pendukung' : '') + '. Hasil evaluasi digunakan untuk mengetahui CPL yang sudah dan belum tercapai, menemukan mata kuliah dan CPMK yang perlu diperbaiki, serta menyusun rencana tindak lanjut.', 'Accordingly, ' + nmL + ' evaluated CPL and CPMK attainment' + (taP ? ' in the ' + taP + ' period' : '') + ' using ' + F.length + ' course evaluation reports covering ' + R.studs.length + ' students. Of the ' + R.rc.length + ' program CPL, ' + MZ.length + ' can be measured from these data' + (ND.length ? ', while ' + ND.length + ' have no supporting course report yet' : '') + '. The results identify which CPL are and are not attained, which courses and CPMK need improvement, and the follow-up plan.')];
    var tujuan = [L('1. Mengukur ketercapaian setiap CPL ' + nmL + (taP ? ' pada periode ' + taP : '') + '.', '1. To measure the attainment of each CPL of ' + nmL + (taP ? ' in the ' + taP + ' period' : '') + '.'),
      L('2. Mengukur ketercapaian CPMK pada setiap mata kuliah yang dievaluasi.', '2. To measure CPMK attainment in each evaluated course.'),
      L('3. Mengidentifikasi CPL, mata kuliah, dan CPMK yang belum tercapai beserta mahasiswa yang memerlukan pendampingan.', '3. To identify CPL, courses, and CPMK not yet attained and the students who need support.'),
      L('4. Menyusun analisis SWOT dan rencana tindak lanjut sebagai dasar perbaikan pembelajaran dan kurikulum.', '4. To prepare a SWOT analysis and follow-up plan as a basis for improving learning and the curriculum.')];
    var dasar = [L('1. Undang-Undang Nomor 12 Tahun 2012 tentang Pendidikan Tinggi.', '1. Law Number 12 of 2012 on Higher Education.'),
      L('2. Peraturan Presiden Nomor 8 Tahun 2012 tentang Kerangka Kualifikasi Nasional Indonesia.', '2. Presidential Regulation Number 8 of 2012 on the Indonesian National Qualifications Framework.'),
      L('3. Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 53 Tahun 2023 tentang Penjaminan Mutu Pendidikan Tinggi.', '3. Regulation of the Minister of Education, Culture, Research, and Technology Number 53 of 2023 on Higher Education Quality Assurance.'),
      L('4. Dokumen Kurikulum ' + nmL + '.', '4. The curriculum document of ' + nmL + '.'),
      L('5. Rencana Pembelajaran Semester (RPS) mata kuliah yang dievaluasi.', '5. The Semester Learning Plans (RPS) of the evaluated courses.')];
    var sp = [], k = 1;
    sp.push(k++ + '. ' + L('Dari ' + R.rc.length + ' CPL program studi, ' + MZ.length + ' CPL telah diukur. ' + (ok.length ? ok.length + ' CPL tercapai (' + daftar(ok.map(function (r) { return r.kode; })) + ')' : 'Belum ada CPL yang tercapai') + (no.length ? ' dan ' + no.length + ' CPL belum tercapai (' + daftar(no.map(function (r) { return r.kode; })) + ').' : '.'), 'Of the ' + R.rc.length + ' program CPL, ' + MZ.length + ' were measured. ' + (ok.length ? ok.length + ' CPL are attained (' + daftar(ok.map(function (r) { return r.kode; })) + ')' : 'No CPL is attained') + (no.length ? ' and ' + no.length + ' are not yet attained (' + daftar(no.map(function (r) { return r.kode; })) + ').' : '.')));
    if (MZ.length) sp.push(k++ + '. ' + L('Rata-rata capaian CPL yang diukur adalah ' + fmt(avgAll) + ', dengan capaian tertinggi pada ' + hi.kode + ' (' + fmt(hi.avg) + ')' + (MZ.length > 1 ? ' dan terendah pada ' + lo.kode + ' (' + fmt(lo.avg) + ').' : '.'), 'The average attainment of the measured CPL is ' + fmt(avgAll) + ', highest on ' + hi.kode + ' (' + fmt(hi.avg) + ')' + (MZ.length > 1 ? ' and lowest on ' + lo.kode + ' (' + fmt(lo.avg) + ').' : '.')));
    var nCp = F.filter(function (f) { return f.cpmk && f.cpmk.length; }).length;
    if (nCp) sp.push(k++ + '. ' + L(mkOk.length + ' dari ' + nCp + ' mata kuliah dengan data CPMK mencapai seluruh CPMK-nya' + (mkNo.length ? '; mata kuliah yang masih memiliki CPMK belum tercapai adalah ' + daftar(mkNo.map(function (f) { return f.mk.nama; })) + '.' : '.'), mkOk.length + ' of ' + nCp + ' courses with CPMK data attain all of their CPMK' + (mkNo.length ? '; courses with unattained CPMK are ' + daftar(mkNo.map(function (f) { return f.mk.nama; })) + '.' : '.')));
    sp.push(k++ + '. ' + (belum ? L(belum + ' dari ' + R.studs.length + ' mahasiswa (' + fmt(belum / n * 100) + '%) belum mencapai batas ' + thr + ' pada sedikitnya satu CPL dan memerlukan pendampingan.', belum + ' of ' + R.studs.length + ' students (' + fmt(belum / n * 100) + '%) score below ' + thr + ' on at least one CPL and need support.') : L('Seluruh mahasiswa mencapai batas ' + thr + ' pada setiap CPL yang diukur.', 'All students reach ' + thr + ' on every measured CPL.')));
    if (ND.length) sp.push(k++ + '. ' + L(daftar(ND.map(function (r) { return r.kode; })) + ' belum diukur karena laporan mata kuliah pendukungnya belum digabungkan, sehingga perlu dilengkapi pada evaluasi berikutnya.', daftar(ND.map(function (r) { return r.kode; })) + ' could not be measured because no supporting course report was included, so they should be covered in the next evaluation.'));
    P.ev = {cpl: p.join('\n'), mk: mkEv, s: o.s.join('\n'), w: o.w.join('\n'), o: o.o.join('\n'), t: o.t.join('\n'), rtl: rtl, pengantar: pengantar.join('\n'), lb: lb.join('\n'), tujuan: tujuan.join('\n'), dasar: dasar.join('\n'), simpulan: sp.join('\n')};
  }
  function pRenderEv() {
    var E = P.ev; if (!E) return;
    var ta = $('#pev_cpl'); ta.value = E.cpl; ta.oninput = function () { E.cpl = ta.value; };
    $('#tblPEvMk').innerHTML = '<thead><tr><th class="c">No</th><th>' + esc(L('Mata kuliah', 'Course')) + '</th><th>' + esc(L('Hasil evaluasi', 'Evaluation result')) + '</th></tr></thead><tbody>' + P.files.map(function (f, i) { return '<tr><td class="c">' + (i + 1) + '</td><td><b>' + esc(f.mk.nama) + '</b><div class="small">' + esc([f.mk.kode, f.mk.ta].filter(Boolean).join(' \u00b7 ')) + '</div></td><td><textarea class="t pevmk" data-i="' + i + '" rows="4">' + esc(E.mk[i] || '') + '</textarea></td></tr>'; }).join('') + '</tbody>';
    $$('#tblPEvMk textarea').forEach(function (t) { t.oninput = function () { E.mk[+t.dataset.i] = t.value; }; });
    ['s', 'w', 'o', 't', 'pengantar', 'lb', 'tujuan', 'dasar', 'simpulan'].forEach(function (k) { var t = $('#pev_' + k); if (!t) return; t.value = E[k] || ''; t.oninput = function () { E[k] = t.value; }; });
    $('#tblPRtl').innerHTML = '<thead><tr><th class="c">No</th>' + RTL_H().map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '<th class="noprint"></th></tr></thead><tbody>' +
      E.rtl.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td>' + r.map(function (c, j) { return '<td><textarea class="t rtl" data-i="' + i + '" data-j="' + j + '" rows="3">' + esc(c) + '</textarea></td>'; }).join('') + '<td class="noprint"><button class="btn o rtlDel" data-i="' + i + '" title="' + esc(L('Hapus baris', 'Delete row')) + '"><i class="fa fa-trash"></i></button></td></tr>'; }).join('') + '</tbody>';
    $$('#tblPRtl textarea').forEach(function (t) { t.oninput = function () { E.rtl[+t.dataset.i][+t.dataset.j] = t.value; }; });
    $$('#tblPRtl .rtlDel').forEach(function (b) { b.onclick = function () { E.rtl.splice(+b.dataset.i, 1); pRenderEv(); }; });
  }
  // grafik kecil CPMK satu mata kuliah (kanvas tersembunyi)
  function cpmkImg(f, thr, w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + w + 'px;height:' + h + 'px'; box.appendChild(cv); document.body.appendChild(box);
    var lab = f.cpmk.map(function (c) { return c[0]; }), val = f.cpmk.map(function (c) { return c[2]; }), ch;
    if (lab.length >= 3) ch = new Chart(cv, {type: 'radar', data: {labels: lab, datasets: [{label: 'CPMK', data: val, borderColor: '#2f7a3a', backgroundColor: 'rgba(47,122,58,.2)', pointBackgroundColor: '#2f7a3a', borderWidth: 3, pointRadius: 4}, {label: 'thr', data: new Array(lab.length).fill(thr), borderColor: '#f2b705', borderDash: [8, 5], borderWidth: 2.5, pointRadius: 0, fill: false}]}, options: {responsive: false, animation: false, devicePixelRatio: 1, scales: {r: {min: 0, max: 100, ticks: {stepSize: 20, display: false}, grid: {color: '#dcebd5'}, angleLines: {color: '#dcebd5'}, pointLabels: {font: {size: 20, weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {display: false}}}});
    else ch = new Chart(cv, {type: 'bar', data: {labels: lab, datasets: [{data: val, backgroundColor: val.map(function (v) { return v >= thr ? '#2f7a3a' : '#d9534f'; }), borderRadius: 5, maxBarThickness: 70}, {type: 'line', data: new Array(lab.length).fill(thr), borderColor: '#f2b705', borderDash: [8, 5], borderWidth: 2.5, pointRadius: 0, fill: false, _thr: 1}]}, options: {responsive: false, animation: false, devicePixelRatio: 1, scales: {y: {min: 0, max: 100, ticks: {stepSize: 20, font: {size: 16}}}, x: {ticks: {font: {size: 20, weight: '600'}, color: '#1f5e2a'}}}, plugins: {legend: {display: false}}}});
    var url = jpg(cv); ch.destroy(); box.remove(); return url;
  }
  function tocAdd(doc, t, lvl) { if (doc.__toc) doc.__toc.push({t: t, l: lvl || 0, p: doc.internal.getCurrentPageInfo().pageNumber}); }
  var BABR = ['I', 'II', 'III', 'IV', 'V'];
  // ukuran halaman laporan prodi: margin normal 2,54 cm (kecuali sampul)
  var MG = 25.4, XR = 210 - MG, XW = 210 - 2 * MG, YB = 297 - MG, FS = 12, LH = 5.6;
  // tulis satu paragraf rata kiri-kanan; ind = alinea baris pertama, hang = indentasi seluruh baris (butir daftar)
  function tulisRata(doc, par, x, w, y, lh, ind, hang, br) {
    var kata = String(par).split(/\s+/).filter(Boolean), baris = [], cur = [], awal = true;
    kata.forEach(function (wd) { var lim = w - hang - (awal ? ind : 0); if (cur.length && doc.getTextWidth(cur.concat([wd]).join(' ')) > lim) { baris.push({w: cur, f: awal}); cur = [wd]; awal = false; } else cur.push(wd); });
    if (cur.length) baris.push({w: cur, f: awal, akhir: true});
    baris.forEach(function (ln) {
      if (br) y = br(y);
      var x0 = x + hang + (ln.f ? ind : 0), lebar = w - hang - (ln.f ? ind : 0);
      if (ln.akhir || ln.w.length === 1) doc.text(ln.w.join(' '), x0, y);
      else { var tw = ln.w.reduce(function (a, s) { return a + doc.getTextWidth(s); }, 0), gap = (lebar - tw) / (ln.w.length - 1), xx = x0; ln.w.forEach(function (s) { doc.text(s, xx, y); xx += doc.getTextWidth(s) + gap; }); }
      y += lh;
    });
    return y;
  }
  // pecah teks menjadi paragraf/butir; paragraf satu kalimat digabung dengan paragraf di dekatnya (minimal 2 kalimat per paragraf)
  function susunParagraf(txt) {
    var kal = function (t) { return (t.match(/[.!?](?=\s+["'(]?[A-Z0-9]|\s*$)/g) || []).length; };
    var P0 = String(txt || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (t) { var bul = /^[\u2022\-]\s*/.test(t), num = /^(\d+)[.)]\s+/.exec(t); return {t: t.replace(/^[\u2022\-]\s*/, '').replace(/^\d+[.)]\s+/, ''), bul: bul, num: num ? num[1] : null}; });
    var out = [];
    P0.forEach(function (p, i) {
      if (p.bul || p.num || kal(p.t) >= 2) { out.push(p); return; }
      var prev = out[out.length - 1];
      if (prev && !prev.bul && !prev.num) { prev.t += ' ' + p.t; return; }
      var nx = P0[i + 1]; if (nx && !nx.bul && !nx.num) { nx.t = p.t + ' ' + nx.t; return; }
      out.push(p);
    });
    return out;
  }
  function tulisNarasi(doc, txt, y, br) {
    susunParagraf(txt).forEach(function (p) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(FS); doc.setTextColor(36, 59, 39);
      if (p.bul || p.num) { y = br ? br(y) : y; doc.text(p.num ? p.num + '.' : '\u2022', MG + (p.num ? 0 : 1.5), y); y = tulisRata(doc, p.t, MG, XW, y, LH, 0, 7, br); }
      else y = tulisRata(doc, p.t, MG, XW, y, LH, 12.5, 0, br);
      y += 1.6;
    });
    return y;
  }
  // alat tulis laporan berbab (potret)
  function penulis(doc) {
    var o = {};
    var huruf = function () { doc.setFont('helvetica', 'normal'); doc.setFontSize(FS); doc.setTextColor(36, 59, 39); };
    o.br = function (y, perlu) { if (y + (perlu || 0) > YB) { doc.addPage(); huruf(); return MG + 4; } return y; };
    o.bab = function (no, judul) {
      doc.addPage(); doc.setFont('helvetica', 'bold'); doc.setTextColor(31, 94, 42); doc.setFontSize(14); doc.text('BAB ' + BABR[no - 1], 105, MG + 4, {align: 'center'});
      doc.text(judul.toUpperCase(), 105, MG + 11, {align: 'center'}); doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.9); doc.line(85, MG + 15, 125, MG + 15);
      tocAdd(doc, 'BAB ' + BABR[no - 1] + '  ' + judul.toUpperCase()); huruf(); return MG + 27;
    };
    o.h2 = function (no, t, y, perlu) {
      y = o.br(y, (perlu || 22)); doc.setFont('helvetica', 'bold'); doc.setFontSize(FS); doc.setTextColor(31, 94, 42); doc.text(no + '  ' + t, MG, y);
      tocAdd(doc, no + '  ' + t, 1); huruf(); return y + 7;
    };
    o.para = function (txt, y) { huruf(); return tulisNarasi(doc, txt, y, function (yy) { return o.br(yy, 0.5); }); };
    o.cat = function (t, y) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(92, 115, 95); y = tulisRata(doc, t, MG, XW, y, 3.9, 0, 0); huruf(); return y + 2; };
    o.judulGambar = function (t, y) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(36, 59, 39); doc.text(t, 105, y, {align: 'center'}); huruf(); };
    return o;
  }
  function kataPengantar(doc, E) {
    var v = function (id) { return ($('#' + id).value || '').trim(); }, y = MG + 5;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(31, 94, 42); doc.text(L('KATA PENGANTAR', 'FOREWORD'), 105, y, {align: 'center'});
    doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.9); doc.line(85, y + 3, 125, y + 3); y += 16;
    y = tulisNarasi(doc, E.pengantar, y);
    y += 8; doc.setFont('helvetica', 'normal'); doc.setFontSize(FS); var xs = XR - 66;
    doc.text((v('sgKota') || 'Samarinda') + ', ' + tglId($('#sgTgl').value), xs, y); doc.text(L('Koordinator Program Studi', 'Study Program Coordinator'), xs, y + 6);
    doc.setFont('helvetica', 'bold'); doc.text(v('sgKoor') || '......................................', xs, y + 30);
  }
  // alamat & laman di sampul belakang: dari isian; bila kosong, otomatis menurut fakultas
  function alamatLaman(fak) {
    var keg = /keguruan/i.test(fak || 'keguruan'), a = ($('#pAlamat') && $('#pAlamat').value || '').trim(), w = ($('#pWeb') && $('#pWeb').value || '').trim();
    return {alamat: a || (keg ? 'Jalan Muara Pahu, Kampus Gunung Kelua, Samarinda, Kalimantan Timur 75123' : 'Kampus Gunung Kelua, Samarinda, Kalimantan Timur'), web: w || (keg ? 'www.fkip.unmul.ac.id' : 'www.unmul.ac.id')};
  }
  function sampulBelakang(doc, prodi, fak) {
    var tua = [17, 64, 34], AL = alamatLaman(fak);
    doc.setFillColor(tua[0], tua[1], tua[2]); doc.rect(0, 0, 210, 297, 'F'); doc.setFillColor(242, 183, 5); doc.rect(0, 287, 210, 2, 'F'); doc.rect(0, 8, 210, 1.2, 'F');
    doc.setFillColor(255, 255, 255); doc.circle(105, 112, 21, 'F'); if (LOGO) doc.addImage(LOGO, 'PNG', 89, 96, 32, 32);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(255, 255, 255); doc.text('UNIVERSITAS MULAWARMAN', 105, 148, {align: 'center'});
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(222, 240, 226); doc.text(doc.splitTextToSize(String(fak || 'Fakultas Keguruan dan Ilmu Pendidikan').toUpperCase(), 170), 105, 156, {align: 'center'});
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(242, 183, 5); var pl = doc.splitTextToSize((L('PROGRAM STUDI ', '') + String(prodi || '').toUpperCase() + L('', ' STUDY PROGRAM')).trim(), 170); doc.text(pl, 105, 166, {align: 'center'});
    var yy = 166 + pl.length * 6 + 6; doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.6); doc.line(80, yy, 130, yy);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(222, 240, 226);
    var al = doc.splitTextToSize(AL.alamat, 160); doc.text(al, 105, yy + 8, {align: 'center', lineHeightFactor: 1.5});
    var yw = yy + 8 + al.length * 5.3 + 1; doc.setTextColor(255, 255, 255); doc.textWithLink(AL.web, 105 - doc.getTextWidth(AL.web) / 2, yw, {url: /^https?:/i.test(AL.web) ? AL.web : 'https://' + AL.web});
  }
  $('#btnPEvUlang').onclick = function () { if (!P.res) return; pSusun(); pRenderEv(); };
  $('#btnPRtlAdd').onclick = function () { if (!P.ev) return; P.ev.rtl.push(['', '', '', '', '']); pRenderEv(); };
  drop('#dropKur', '#fileKur', bacaKur);
  if ($('#dropKur2')) drop('#dropKur2', '#fileKur2', bacaKur);
  window.addEventListener('storage', function (ev) { if (ev.key === KUR_LS) { kurSegarkan(); kurInfo(); } });
  try { var kk = localStorage.getItem(KUR_LS); if (kk) { P.kur = JSON.parse(kk); kurInfo(); } } catch (e) {}
  var SG_LS = 'obe_pengesahan_v1', TTD = null;
  try { var sg0 = JSON.parse(localStorage.getItem(SG_LS) || '{}'); $$('.ttd').forEach(function (el) { if (sg0[el.id] != null) el.value = sg0[el.id]; }); } catch (e) {}
  $$('.ttd').forEach(function (el) { el.addEventListener('input', function () { var o = {}; $$('.ttd').forEach(function (x) { o[x.id] = x.value; }); try { localStorage.setItem(SG_LS, JSON.stringify(o)); } catch (e) {} }); });
  (function () { var d = new Date(); $('#sgTgl').value = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
  $('#sgTtd').onchange = function () { var f = this.files[0]; TTD = null; if (!f) return; var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { TTD = {url: fr.result, r: im.height / im.width, t: /png/i.test(f.type) ? 'PNG' : 'JPEG'}; }; im.src = fr.result; }; fr.readAsDataURL(f); };
  function tglId(v) { var BL = ENL ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(); return ENL ? BL[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : d.getDate() + ' ' + BL[d.getMonth()] + ' ' + d.getFullYear(); }
  function pengesahan(doc) {
    var R = P.res, prodi = $('#pProdi').value, fak = $('#pFak').value || 'Fakultas Keguruan dan Ilmu Pendidikan', ta = $('#pTa').value, v = function (id) { return ($('#' + id).value || '').trim(); };
    var y = MG + 5; doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(31, 94, 42); doc.text(L('LEMBAR PENGESAHAN', 'APPROVAL PAGE'), 105, y, {align: 'center'});
    doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.9); doc.line(82, y + 3, 128, y + 3); y += 14;
    doc.autoTable({startY: y, theme: 'plain', margin: {left: MG, right: MG}, styles: {fontSize: 11, cellPadding: 1.5, textColor: [36, 59, 39], valign: 'top'}, columnStyles: {0: {cellWidth: 48, fontStyle: 'bold'}, 1: {cellWidth: 5}},
      body: [[L('Judul laporan', 'Report title'), ':', L('Laporan Evaluasi Ketercapaian CPL dan CPMK Program Studi', 'Study Program CPL and CPMK Attainment Evaluation Report')], [L('Program studi', 'Study program'), ':', prodi || '-'], [L('Fakultas', 'Faculty'), ':', fak], [L('Perguruan tinggi', 'University'), ':', 'Universitas Mulawarman'], [L('Periode evaluasi', 'Evaluation period'), ':', ta || '-'],
        [L('Cakupan data', 'Data coverage'), ':', L(P.files.length + ' mata kuliah, ' + R.studs.length + ' mahasiswa, ' + R.rc.filter(function (r) { return !r.nd; }).length + ' dari ' + R.rc.length + ' CPL diukur', P.files.length + ' courses, ' + R.studs.length + ' students, ' + R.rc.filter(function (r) { return !r.nd; }).length + ' of ' + R.rc.length + ' CPL measured')],
        [L('Kriteria ketercapaian', 'Attainment criteria'), ':', L('Rata-rata >= ' + R.thr + ' dan >= ' + R.target + '% mahasiswa tuntas', 'Average >= ' + R.thr + ' and >= ' + R.target + '% of students passing')]]});
    y = doc.lastAutoTable.finalY + 10; doc.setFont('helvetica', 'normal'); doc.setFontSize(FS); doc.setTextColor(36, 59, 39);
    y = tulisNarasi(doc, L('Laporan ini disusun berdasarkan hasil evaluasi ketercapaian CPL dan CPMK mata kuliah pada periode tersebut. Laporan telah diperiksa dan disahkan sebagai dasar perbaikan pembelajaran berkelanjutan (continuous quality improvement) di Program Studi ' + (prodi || '') + '.', 'This report is based on the evaluation of course CPL and CPMK attainment in the stated period. It has been reviewed and approved as the basis for continuous quality improvement of learning in the ' + (prodi || '') + ' study program.'), y) + 12;
    var titik = '................................', xl = MG, xr = XR - 66, top = y;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text((v('sgKota') || 'Samarinda') + ', ' + tglId($('#sgTgl').value), xr, top);
    var blok = function (x, y0, l1, l2, nama, nip, ttd) {
      doc.setFont('helvetica', 'normal'); doc.text(l1, x, y0); var l2s = doc.splitTextToSize(l2, 64); doc.text(l2s, x, y0 + 5.5); var ys = y0 + 5.5 * l2s.length + 3;
      if (ttd) { var w = 40, h = Math.min(22, w * ttd.r); doc.addImage(ttd.url, ttd.t, x, ys, h / ttd.r, h); }
      var yn = ys + 26; doc.setFont('helvetica', 'bold'); var nm = nama || titik; var nl = doc.splitTextToSize(nm, 66); doc.text(nl, x, yn); if (nama) { doc.setLineWidth(0.3); doc.setDrawColor(36, 59, 39); doc.line(x, yn + 1 + (nl.length - 1) * 5, x + doc.getTextWidth(nl[nl.length - 1]), yn + 1 + (nl.length - 1) * 5); }
      doc.setFont('helvetica', 'normal'); doc.text('NIP. ' + (nip || '........................'), x, yn + 5.5 * nl.length);
    };
    blok(xl, top + 8, L('Mengetahui,', 'Acknowledged by,'), (v('sgJab') || L('Wakil Dekan Bidang Akademik', 'Vice Dean for Academic Affairs')) + ',', v('sgNama'), v('sgNip'), null);
    blok(xr, top + 8, L('Koordinator Program Studi', 'Study Program Coordinator'), (prodi || '') + ',', v('sgKoor'), v('sgKoorNip'), TTD);
  }
  $('#btnPHitung').onclick = function () { if (!P.files.length) return; pCompute(); pSusun(); pRender(); pRenderEv(); };
  $$('#pTabs button').forEach(function (b) { b.onclick = function () { $$('#pTabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); ['pk', 'pm', 'px', 'pe'].forEach(function (t) { $('#' + t).classList.toggle('hide', t !== b.dataset.t); }); if (b.dataset.t === 'pm') pSel(P.sel < 0 ? 0 : P.sel); }; });
  function pName(ext, extra) { return ((window.OBE_LANG === 'en' ? 'PLO_Attainment_Program_' : 'Capaian_CPL_Prodi_') + ($('#pProdi').value || 'Prodi') + '_' + ($('#pTa').value || '') + (extra ? '_' + extra : '')).replace(/[^\w\-]+/g, '_').replace(/_+/g, '_') + '.' + ext; }
  if ($('#btnPXlsx')) $('#btnPXlsx').onclick = function () {
    var R = P.res, wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['CPL', 'Deskripsi', 'Jumlah MK', 'Rata-rata', 'Mhs tercapai', 'Jumlah mhs', '% tuntas', 'Status']].concat(R.rc.map(function (r) { return [r.kode, r.desk, r.nmk, r.nd ? '' : r1(r.avg), r.pass, r.n, r.nd ? '' : r1(r.pct), stTxt(r)]; }))), 'Rekap CPL Prodi');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['No', 'NIM', 'Nama', 'Jumlah MK'].concat(R.cpls.map(function (c) { return c.kode; }))].concat(R.studs.map(function (s, i) { return [i + 1, s.nim, s.nama, s.nmk].concat(R.cpls.map(function (c) { return s.cpl[c.kode] == null ? '' : r1(s.cpl[c.kode]); })); }))), 'Per Mahasiswa');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Mata kuliah', 'Kode', 'SKS', 'Kelas/periode'].concat(R.cpls.map(function (c) { return c.kode; }))].concat(P.files.map(function (f, fi) { return [f.mk.nama, f.mk.kode, f.mk.sks, f.mk.ta].concat(R.cpls.map(function (c) { var m = R.mat[fi + '|' + c.kode]; return m ? r1(m.n / m.d) : ''; })); }))), 'Matriks MK-CPL');
    XLSX.writeFile(wb, pName('xlsx'));
  };
  $('#btnPPdf').onclick = function () {
    var R = P.res, E = P.ev, thr = R.thr, doc = pdfDoc('p', MG), btn = this, F = P.files, prodi = $('#pProdi').value, fak = $('#pFak').value, ta = $('#pTa').value;
    if (!E) { pSusun(); E = P.ev; }
    var lamp = F.filter(function (f) { return f.buf && f.np; }), tanpa = F.filter(function (f) { return !(f.buf && f.np); });
    var MZ = R.rc.filter(function (r) { return !r.nd; }), w = penulis(doc), y, X = MG, W = XW;
    doc.__toc = []; doc.__lnk = [];
    // ---- bagian awal
    sampul(doc, prodi, fak, ta);
    doc.addPage(); tocAdd(doc, L('LEMBAR PENGESAHAN', 'APPROVAL PAGE')); pengesahan(doc);
    doc.addPage(); tocAdd(doc, L('KATA PENGANTAR', 'FOREWORD')); kataPengantar(doc, E);
    var tocP = doc.getNumberOfPages() + 1; // daftar isi disisipkan di sini setelah isi selesai
    // ---- BAB I PENDAHULUAN
    y = w.bab(1, L('Pendahuluan', 'Introduction'));
    y = w.h2('1.1', L('Latar Belakang', 'Background'), y); y = w.para(E.lb, y);
    y = w.h2('1.2', L('Tujuan', 'Objectives'), y + 2); y = w.para(E.tujuan, y);
    y = w.h2('1.3', L('Ruang Lingkup', 'Scope'), y + 2, 40);
    y = w.para(L('Evaluasi ini mencakup ' + F.length + ' mata kuliah dengan ' + R.studs.length + ' mahasiswa' + (ta ? ' pada periode ' + ta : '') + '. Program studi memiliki ' + R.rc.length + ' CPL dan ' + MZ.length + ' CPL di antaranya dapat diukur dari laporan mata kuliah yang digabungkan. Mata kuliah yang dievaluasi tercantum pada tabel berikut.', 'This evaluation covers ' + F.length + ' courses with ' + R.studs.length + ' students' + (ta ? ' in the ' + ta + ' period' : '') + '. The study program has ' + R.rc.length + ' CPL, and ' + MZ.length + ' of them can be measured from the combined course reports. The evaluated courses are listed in the following table.'), y);
    doc.autoTable({startY: y, head: [['No', L('Mata kuliah', 'Course'), L('Kode', 'Code'), 'SKS', L('Smt', 'Sem'), L('Kelas/periode', 'Class/period'), L('Mhs', 'Students'), L('CPL didukung', 'CPL supported')]], body: F.map(function (f, fi) { return [fi + 1, f.mk.nama, f.mk.kode || '-', f.mk.sks || '-', f.mk.semester || '-', f.mk.ta || '-', Object.keys((f.rows || []).reduce(function (o, r) { o[r.nim] = 1; return o; }, {})).length, R.cpls.filter(function (c) { return R.mat[fi + '|' + c.kode]; }).map(function (c) { return c.kode; }).join(', ') || '-']; }), rowPageBreak: 'avoid', headStyles: head, styles: {fontSize: 8.5, cellPadding: 1.4, valign: 'top'}, columnStyles: {0: {cellWidth: 8, halign: 'center'}, 1: {cellWidth: 34}, 2: {cellWidth: 26}, 3: {halign: 'center', cellWidth: 9}, 4: {halign: 'center', cellWidth: 9}, 6: {halign: 'center', cellWidth: 11}}});
    y = doc.lastAutoTable.finalY + 8;
    y = w.h2('1.4', L('Dasar Acuan', 'References'), y); y = w.para(E.dasar, y);
    // ---- BAB II METODE
    y = w.bab(2, L('Metode Evaluasi', 'Evaluation Method'));
    y = w.h2('2.1', L('Sumber Data', 'Data Sources'), y);
    y = w.para(L('Data evaluasi berasal dari ' + F.length + ' laporan evaluasi CPL dan CPMK mata kuliah yang disusun dosen pengampu dengan Kalkulator Capaian CPL & CPMK. Setiap laporan memuat nilai komponen penilaian, nilai CPMK, dan nilai CPL setiap mahasiswa beserta bobot CPL pada mata kuliah tersebut sesuai RPS. Laporan-laporan tersebut dilampirkan utuh pada bagian Lampiran.', 'The data come from ' + F.length + ' course CPL and CPMK evaluation reports prepared by the lecturers with the CPL & CPMK Attainment Calculator. Each report contains the assessment component scores, CPMK scores, and CPL scores of every student together with the CPL weights of the course according to its RPS. The reports are attached in full in the Appendices.') +
      (P.kur ? '\n' + L('Daftar CPL program studi dan pemetaan mata kuliah terhadap CPL mengacu pada dokumen kurikulum "' + (P.kur.nama || '') + '". Dokumen tersebut memuat ' + (P.kur.cpl || []).length + ' CPL dan ' + (P.kur.mk || []).length + ' mata kuliah pada matriks MK-CPL.', 'The list of program CPL and the course-CPL mapping follow the curriculum document "' + (P.kur.nama || '') + '". It lists ' + (P.kur.cpl || []).length + ' CPL and ' + (P.kur.mk || []).length + ' courses in the course-CPL matrix.') : '\n' + L('Dokumen kurikulum tidak diunggah pada evaluasi ini. Oleh karena itu, daftar CPL diambil dari CPL yang tercantum pada laporan mata kuliah.', 'No curriculum document was uploaded for this evaluation. Therefore, the CPL list is taken from the CPL listed in the course reports.')), y);
    y = w.h2('2.2', L('Pengukuran Ketercapaian', 'Measuring Attainment'), y + 2);
    y = w.para(L('1. Nilai CPMK mahasiswa adalah rata-rata tertimbang nilai komponen penilaian yang mengukur CPMK tersebut sesuai bobot di RPS.\n2. Nilai CPL mahasiswa pada sebuah mata kuliah adalah rata-rata nilai CPMK pendukungnya yang ditimbang dengan bobot CPMK.\n3. Nilai CPL prodi seorang mahasiswa adalah rata-rata tertimbang nilai CPL-nya dari semua mata kuliah yang mendukung CPL tersebut, dengan bobot SKS mata kuliah dikali bobot CPL di mata kuliah itu.\n4. Data mahasiswa antarmata kuliah dicocokkan melalui NIM. Semua nilai dinyatakan dalam skala 0-100.',
      '1. A student\'s CPMK score is the weighted average of the assessment components that measure that CPMK, using the RPS weights.\n2. A student\'s CPL score in a course is the average of the supporting CPMK scores weighted by CPMK weight.\n3. A student\'s program CPL score is the weighted average of their CPL scores across all courses supporting that CPL, weighted by course credits times the CPL weight in that course.\n4. Students are matched across courses by student ID. All scores use a 0-100 scale.'), y);
    y = w.h2('2.3', L('Kriteria Ketercapaian', 'Attainment Criteria'), y + 2, 45);
    doc.autoTable({startY: y, head: [[L('Tingkat', 'Level'), L('Kriteria tercapai', 'Attainment criterion')]], body: [[L('Mahasiswa', 'Student'), L('Nilai CPL >= ' + thr, 'CPL score >= ' + thr)], [L('CPMK pada mata kuliah', 'CPMK in a course'), L('Sesuai kriteria pada laporan mata kuliah (rata-rata kelas dan persentase mahasiswa tuntas)', 'As set in the course report (class average and percentage of students passing)')], [L('CPL program studi', 'Program CPL'), L('Rata-rata mahasiswa >= ' + thr + ' dan sedikitnya ' + R.target + '% mahasiswa mencapai nilai >= ' + thr, 'Student average >= ' + thr + ' and at least ' + R.target + '% of students scoring >= ' + thr)], [L('CPL belum diukur', 'CPL not measured'), L('Tidak ada laporan mata kuliah pendukung CPL tersebut dalam evaluasi ini', 'No supporting course report is included in this evaluation')]], headStyles: head, styles: {fontSize: 9.5, cellPadding: 1.8}, columnStyles: {0: {cellWidth: 46, fontStyle: 'bold'}}});
    y = doc.lastAutoTable.finalY + 8;
    y = w.h2('2.4', L('Tahapan Evaluasi', 'Evaluation Stages'), y);
    y = w.para(L('1. Dosen pengampu menyusun laporan evaluasi CPL dan CPMK mata kuliah dari nilai mahasiswa dan RPS.\n2. Program studi mengumpulkan dan menggabungkan laporan mata kuliah' + (P.kur ? ' serta dokumen kurikulum' : '') + '.\n3. Ketercapaian setiap CPL dihitung di tingkat mahasiswa dan program studi.\n4. Hasil dianalisis per CPL dan per mata kuliah, kemudian disusun analisis SWOT.\n5. Program studi menyusun simpulan dan rencana tindak lanjut, lalu laporan disahkan.',
      '1. Lecturers prepare the course CPL and CPMK evaluation reports from student scores and the RPS.\n2. The study program collects and combines the course reports' + (P.kur ? ' and the curriculum document' : '') + '.\n3. Attainment of each CPL is computed at student and program level.\n4. Results are analysed per CPL and per course, followed by a SWOT analysis.\n5. The study program draws conclusions and a follow-up plan, and the report is approved.'), y);
    // ---- BAB III HASIL
    y = w.bab(3, L('Hasil Evaluasi', 'Results'));
    y = w.h2('3.1', L('Ringkasan Capaian CPL Program Studi', 'Summary of Program CPL Attainment'), y);
    doc.autoTable({startY: y, head: [[L('MK digabung', 'Courses'), L('Mahasiswa', 'Students'), L('CPL diukur', 'CPL measured'), L('CPL tercapai', 'CPL attained'), L('Batas tercapai', 'Threshold'), L('Target tuntas', 'Pass target')]], body: [[F.length, R.studs.length, MZ.length + '/' + R.rc.length, R.rc.filter(function (r) { return r.ok; }).length + '/' + R.rc.length, '>= ' + thr, '>= ' + R.target + '%']], headStyles: head, styles: {fontSize: 9.5, halign: 'center'}});
    var y2 = doc.lastAutoTable.finalY + 8;
    w.judulGambar(L('Gambar 1. Rata-rata capaian CPL', 'Figure 1. Average CPL attainment'), y2);
    var hc = addChart(doc, 'chP', 105, y2 + 2, XW, 86); y2 += hc + 9;
    w.judulGambar(L('Gambar 2. Persentase mahasiswa tuntas per CPL', 'Figure 2. Percentage of students passing per CPL'), y2);
    var hc2 = addChart(doc, 'chPPct', 105, y2 + 2, XW, Math.min(86, YB - (R.rc.some(function (r) { return r.nd; }) ? 18 : 4) - y2));
    if (R.rc.some(function (r) { return r.nd; })) w.cat(L('CPL tanpa titik pada grafik belum diukur karena belum ada laporan mata kuliah pendukungnya: ', 'CPL without a point in the charts are not measured yet because no supporting course report was added: ') + R.rc.filter(function (r) { return r.nd; }).map(function (r) { return r.kode; }).join(', ') + '.', y2 + hc2 + 6);
    doc.addPage(); y = w.h2('3.2', L('Capaian Setiap CPL Program Studi', 'Attainment of Each Program CPL'), MG + 4);
    var kp = P.kur && P.kur.persen;
    doc.autoTable({startY: y, head: [['CPL', L('Deskripsi', 'Description')].concat(kp ? [L('Bobot kuri-kulum', 'Curric. weight')] : [], [P.kur ? L('MK diukur/ kurikulum', 'Courses meas./curric.') : L('Jml MK', 'Courses'), L('Rata-rata', 'Average'), L('Mhs >= ', 'Stud. >= ') + thr, L('% tuntas', '% passing'), 'Status'])], body: R.rc.map(function (r) { return [r.kode, r.desk].concat(kp ? [pctTxt(kp[r.kode]) || '-'] : [], [mjml(r), r.nd ? '-' : fmt(r.avg), r.nd ? '-' : r.pass + '/' + r.n, r.nd ? '-' : fmt(r.pct) + '%', stTxt(r)]); }), headStyles: head, styles: {fontSize: 7.5, cellPadding: 1.2, valign: 'top'}, columnStyles: kp ? {0: {cellWidth: 14, fontStyle: 'bold'}, 1: {cellWidth: 52}, 2: {halign: 'center', cellWidth: 14}, 3: {halign: 'center', cellWidth: 15}, 4: {halign: 'right', cellWidth: 14}, 5: {halign: 'center', cellWidth: 14}, 6: {halign: 'right', cellWidth: 14}, 7: {halign: 'center'}} : {0: {cellWidth: 14, fontStyle: 'bold'}, 1: {cellWidth: 62}, 2: {halign: 'center', cellWidth: 13}, 3: {halign: 'right', cellWidth: 15}, 4: {halign: 'center', cellWidth: 15}, 5: {halign: 'right', cellWidth: 15}, 6: {halign: 'center'}}, didParseCell: function (d) { stCol(kp ? 7 : 6)(d); if (d.section === 'body' && R.rc[d.row.index].nd && d.column.index !== (kp ? 7 : 6)) d.cell.styles.textColor = [130, 140, 132]; }});
    y = doc.lastAutoTable.finalY + 9;
    y = w.h2('3.3', L('Matriks Mata Kuliah dan CPL', 'Course and CPL Matrix'), y, 45);
    var ncol = R.cpls.length, cwC = Math.min(13.5, (W - 9 - 34) / Math.max(1, ncol)), wMk = W - 9 - ncol * cwC;
    var csM = {0: {halign: 'left', cellWidth: wMk}, 1: {cellWidth: 9}}; R.cpls.forEach(function (c, i) { csM[i + 2] = {cellWidth: cwC}; });
    doc.autoTable({startY: y, head: [[L('Mata kuliah', 'Course'), 'SKS'].concat(R.cpls.map(function (c) { return c.kode; }))], body: F.map(function (f, fi) { return [f.mk.nama + (f.mk.ta ? ' (' + f.mk.ta + ')' : '') + (P.kur && !f.kur ? L(' *tidak ada di kurikulum', ' *not in curriculum') : ''), f.mk.sks].concat(R.cpls.map(function (c) { var x = mxCell(f, fi, c.kode); if (x[0] == null && x[1] == null) return ''; return [x[0] != null ? pctTxt(x[0]) : '', x[1] != null ? fmt(x[1]) : '-'].join('\n'); })); }), headStyles: Object.assign({}, head, {halign: 'center', fontSize: 6.5}), styles: {fontSize: 7, cellPadding: 0.9, halign: 'center', valign: 'middle'}, columnStyles: csM,
      didParseCell: function (d) { if (d.section === 'body' && d.column.index >= 2 && d.cell.raw) { var v = parseFloat(String(d.cell.raw).split('\n')[1].replace(',', '.')); d.cell.styles.fillColor = isNaN(v) ? [248, 248, 244] : v >= thr ? [238, 246, 234] : [251, 233, 229]; } }});
    y = w.cat((P.kur ? L('Baris atas: persentase kaitan mata kuliah dengan CPL menurut dokumen kurikulum (' + (P.kur.nama || '') + '). ', 'Top line: course-CPL linkage percentage from the curriculum document (' + (P.kur.nama || '') + '). ') : L('Baris atas: bobot CPL di mata kuliah menurut RPS. ', 'Top line: CPL weight in the course according to the RPS. ')) + L('Baris bawah: rata-rata kelas pada CPL tersebut; "-" berarti belum diukur.', 'Bottom line: class average on that CPL; "-" means not measured.'), doc.lastAutoTable.finalY + 4.5) + 6;
    y = w.h2('3.4', L('Ketercapaian CPMK per Mata Kuliah', 'CPMK Attainment per Course'), y, 40);
    var adaLama = false;
    doc.autoTable({startY: y, head: [['No', L('Mata kuliah', 'Course'), L('Rata-rata kelas tiap CPMK', 'Class average per CPMK'), L('Rata-rata', 'Average'), L('CPMK tercapai', 'CPMK attained'), L('CPMK terendah', 'Lowest CPMK')]],
      body: F.map(function (f, i) {
        var nm = f.mk.nama + (f.mk.ta ? ' (' + f.mk.ta + ')' : '');
        if (!f.cpmk || !f.cpmk.length) { adaLama = true; return [i + 1, nm, L('tidak ada data CPMK (laporan versi lama) *', 'no CPMK data (older report) *'), '-', '-', '-']; }
        var av = f.cpmk.reduce(function (a, c) { return a + c[2]; }, 0) / f.cpmk.length, lo = f.cpmk.slice().sort(function (a, b) { return a[2] - b[2]; })[0];
        return [i + 1, nm, f.cpmk.map(function (c) { return c[0] + ': ' + fmt(c[2]); }).join('; '), fmt(av), f.cpmk.filter(function (c) { return c[4]; }).length + '/' + f.cpmk.length, lo[0] + ' (' + fmt(lo[2]) + ')'];
      }), rowPageBreak: 'avoid', headStyles: head, styles: {fontSize: 8, cellPadding: 1.4, valign: 'top'}, columnStyles: {0: {cellWidth: 8, halign: 'center'}, 1: {cellWidth: 36}, 3: {halign: 'center', cellWidth: 16}, 4: {halign: 'center', cellWidth: 17}, 5: {cellWidth: 25}}});
    if (adaLama) w.cat(L('* Unduh ulang laporan PDF mata kuliah tersebut dari menu CPL Mata Kuliah agar data CPMK ikut terbaca.', '* Re-download that course PDF report from the Course CPL menu so its CPMK data can be read.'), doc.lastAutoTable.finalY + 5);
    doc.__orient = 'l'; doc.addPage('a4', 'l'); doc.setFont('helvetica', 'bold'); doc.setFontSize(FS); doc.setTextColor(31, 94, 42); doc.text('3.5  ' + L('Nilai CPL per Mahasiswa (%)', 'CPL Scores per Student (%)'), MG, MG + 4); tocAdd(doc, '3.5  ' + L('Nilai CPL per Mahasiswa', 'CPL Scores per Student'), 1);
    doc.autoTable({startY: MG + 9, head: [['No', 'NIM', L('Nama', 'Name'), 'MK'].concat(R.cpls.map(function (c) { return c.kode; }))], body: R.studs.map(function (s, i) { return [i + 1, s.nim, s.nama, s.nmk].concat(R.cpls.map(function (c) { return s.cpl[c.kode] == null ? '-' : fmt(s.cpl[c.kode]); })); }), headStyles: head, styles: {fontSize: 7.5, cellPadding: 1.1, halign: 'center'}, columnStyles: {2: {halign: 'left', cellWidth: 52}, 1: {cellWidth: 25}}, didParseCell: function (d) { if (d.section === 'body' && d.column.index >= 4) { var v = parseFloat(String(d.cell.raw).replace(',', '.')); if (!isNaN(v)) d.cell.styles.fillColor = v >= thr ? [238, 246, 234] : [251, 233, 229]; } }});
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(92, 115, 95); doc.text(doc.splitTextToSize(plain(pMetode()), 297 - 2 * MG), MG, doc.lastAutoTable.finalY + 6);
    doc.__orient = 'p';
    // ---- BAB IV ANALISIS DAN EVALUASI
    y = w.bab(4, L('Analisis dan Evaluasi', 'Analysis and Evaluation'));
    y = w.h2('4.1', L('Analisis Ketercapaian CPL', 'CPL Attainment Analysis'), y);
    var cw = 72, ch0 = 56; addChart(doc, 'chP', X + cw / 2, y - 2, cw, ch0);
    doc.autoTable({startY: y, margin: {left: X + cw + 4, right: MG}, head: [['CPL', L('Jml MK', 'Courses'), L('Rata-rata', 'Average'), L('% tuntas', '% passing'), 'Status']], body: R.rc.map(function (r) { return [r.kode, mjml(r), r.nd ? '-' : fmt(r.avg), r.nd ? '-' : fmt(r.pct) + '%', stTxt(r)]; }), headStyles: head, styles: {fontSize: 7.5, cellPadding: 1.1, halign: 'center'}, didParseCell: stCol(4)});
    y = Math.max(doc.lastAutoTable.finalY, y + ch0) + 7;
    y = w.para(E.cpl, y);
    y = w.h2('4.2', L('Evaluasi Ketercapaian CPMK per Mata Kuliah', 'CPMK Attainment per Course'), y + 2, 60);
    y = w.para(L('Evaluasi mata kuliah dilakukan untuk menganalisis ketercapaian CPMK setiap mata kuliah. Hasilnya menjadi dasar penyusunan rencana perbaikan dan peningkatan kualitas mata kuliah. Garis putus-putus kuning pada grafik menunjukkan batas tercapai (' + thr + ').', 'The course evaluation analyses the CPMK attainment of each course. The results form the basis for improving each course. The yellow dashed line in the charts marks the attainment threshold (' + thr + ').'), y);
    var imgs = F.map(function (f) { return f.cpmk && f.cpmk.length ? cpmkImg(f, thr, 520, 420) : null; });
    doc.autoTable({startY: y, head: [['No', L('Mata kuliah', 'Course'), L('Ketercapaian CPMK', 'CPMK attainment'), L('Hasil evaluasi', 'Evaluation result')]], body: F.map(function (f, i) { return [i + 1, f.mk.nama + (f.mk.kode ? '\n' + f.mk.kode : '') + (f.mk.ta ? '\n' + f.mk.ta : '') + (f.cpmk && f.cpmk.length ? '\n\n' + f.cpmk.map(function (c) { return c[0] + ': ' + fmt(c[2]); }).join('\n') : ''), imgs[i] ? '' : '-', E.mk[i] || '-']; }), rowPageBreak: 'avoid', headStyles: head, styles: {fontSize: 8, cellPadding: 1.8, valign: 'top'}, columnStyles: {0: {cellWidth: 8, halign: 'center'}, 1: {cellWidth: 32}, 2: {cellWidth: 42, minCellHeight: 37, halign: 'center'}, 3: {cellWidth: W - 82}},
      didDrawCell: function (d) { if (d.section === 'body' && d.column.index === 2 && imgs[d.row.index]) { doc.addImage(imgs[d.row.index], 'JPEG', d.cell.x + 2, d.cell.y + 2, 38, 31); } }});
    y = doc.lastAutoTable.finalY + 9;
    y = w.h2('4.3', L('Analisis SWOT', 'SWOT Analysis'), y, 60);
    var bul = function (t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '\u2022 ' + x.replace(/^[\u2022\-]\s*/, ''); }).join('\n') || '-'; };
    var cs = {0: {cellWidth: W / 2}, 1: {cellWidth: W / 2}}, st = {fontSize: 8.5, cellPadding: 2, valign: 'top'};
    doc.autoTable({startY: y - 2, head: [[L('Kekuatan (Strengths)', 'Strengths'), L('Kelemahan (Weaknesses)', 'Weaknesses')]], body: [[bul(E.s), bul(E.w)]], headStyles: head, styles: st, columnStyles: cs});
    doc.autoTable({startY: doc.lastAutoTable.finalY + 3, head: [[L('Peluang (Opportunities)', 'Opportunities'), L('Ancaman (Threats)', 'Threats')]], body: [[bul(E.o), bul(E.t)]], headStyles: {fillColor: [242, 183, 5], textColor: [43, 32, 0], fontStyle: 'bold'}, styles: st, columnStyles: cs});
    // ---- BAB V PENUTUP
    y = w.bab(5, L('Penutup', 'Closing'));
    y = w.h2('5.1', L('Simpulan', 'Conclusions'), y); y = w.para(E.simpulan, y);
    y = w.h2('5.2', L('Rencana Tindak Lanjut', 'Follow-up Plan'), y + 2, 40);
    doc.autoTable({startY: y, head: [['No'].concat(RTL_H())], body: E.rtl.map(function (r, i) { return [i + 1].concat(r.map(function (c) { return c || '-'; })); }), rowPageBreak: 'avoid', headStyles: head, styles: {fontSize: 7.5, cellPadding: 1.4, valign: 'top'}, columnStyles: {0: {cellWidth: 7, halign: 'center'}, 1: {cellWidth: 31}, 2: {cellWidth: 50}, 3: {cellWidth: 27}, 4: {cellWidth: 20}, 5: {cellWidth: W - 135}}});
    y = doc.lastAutoTable.finalY + 9;
    y = w.para(L('Rencana tindak lanjut tersebut akan dipantau pelaksanaannya oleh program studi. Hasilnya dievaluasi kembali pada periode berikutnya sebagai bagian dari siklus penjaminan mutu program studi.', 'The study program will monitor the implementation of this follow-up plan. Its results will be evaluated again in the next period as part of the program\'s quality assurance cycle.'), y);
    // ---- jumlah halaman daftar isi (disimulasikan dulu agar nomor halaman pasti)
    var lv = doc.__toc.map(function (x) { return x.l; }).concat([0], F.length ? [0].concat(lamp.map(function () { return 1; })) : []), nToc = 1, sy = MG + 21;
    lv.forEach(function (l) { if (sy > YB) { nToc++; sy = MG + 4; } if (!l && sy > MG + 21) sy += 1.5; sy += l ? 7 : 8; });
    doc.__orient = 'p';
    for (var ti = 0; ti < nToc; ti++) doc.insertPage(tocP);
    doc.__toc.forEach(function (x) { if (x.p >= tocP) x.p += nToc; });
    doc.__toc.push({t: L('DAFTAR ISI', 'TABLE OF CONTENTS'), l: 0, p: tocP});
    // ---- LAMPIRAN: halaman pembatas + daftar lampiran (dapat diklik)
    var mulai = [], nBody;
    if (F.length) {
      var baris = lamp.map(function (f, i) { return {a: L('Lampiran ', 'Appendix ') + (i + 1), b: L('Laporan Evaluasi CPL dan CPMK Mata Kuliah ', 'Course CPL and CPMK Evaluation Report: ') + f.mk.nama + (f.mk.kode ? ' (' + f.mk.kode + ')' : '') + (f.mk.ta ? ', ' + f.mk.ta : ''), i: i}; }).concat(tanpa.map(function (f) { return {a: '-', b: f.mk.nama + L(' (file Excel lama, tidak dapat dilampirkan; unggah laporan PDF-nya agar ikut terlampir)', ' (old Excel file, cannot be attached; upload its PDF report instead)')}; }));
      var xA = X, xB = X + 27, wB = W - 27 - 16;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      var nDiv = 1, sy2 = MG + 62; baris.forEach(function (b) { var h = doc.splitTextToSize(b.b, wB).length * 5.2 + 4; if (sy2 + h > YB) { nDiv++; sy2 = MG + 4; } sy2 += h; });
      for (var di = 0; di < nDiv; di++) doc.addPage('a4', 'p');
      var divP = doc.getNumberOfPages() - nDiv + 1, hal = doc.getNumberOfPages() + 1;
      lamp.forEach(function (f) { mulai.push(hal); hal += f.np; });
      doc.__toc.push({t: L('LAMPIRAN', 'APPENDICES'), l: 0, p: divP});
      lamp.forEach(function (f, i) { doc.__toc.push({t: L('Lampiran ', 'Appendix ') + (i + 1) + '  ' + f.mk.nama + (f.mk.ta ? ' (' + f.mk.ta + ')' : ''), l: 1, p: mulai[i]}); });
      doc.setPage(divP); var yy = MG + 30;
      doc.setFillColor(31, 94, 42); doc.rect(0, 0, 210, 6, 'F'); doc.setFillColor(242, 183, 5); doc.rect(0, 6, 210, 1.5, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(28); doc.setTextColor(31, 94, 42); doc.text(L('LAMPIRAN', 'APPENDICES'), 105, yy, {align: 'center'});
      doc.setDrawColor(242, 183, 5); doc.setLineWidth(1); doc.line(80, yy + 5, 130, yy + 5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(FS); doc.setTextColor(70, 85, 72); doc.text(L('Daftar Lampiran', 'List of Appendices'), 105, yy + 15, {align: 'center'});
      yy = MG + 62; var pgD = divP;
      baris.forEach(function (b) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(11); var tl = doc.splitTextToSize(b.b, wB), h = tl.length * 5.2 + 4;
        if (yy + h > YB) { pgD++; doc.setPage(pgD); yy = MG + 4; }
        doc.setFont('helvetica', 'bold'); doc.setTextColor(31, 94, 42); doc.text(b.a, xA, yy);
        doc.setFont('helvetica', 'normal'); doc.setTextColor(b.i != null ? 31 : 36, b.i != null ? 94 : 59, b.i != null ? 42 : 39); doc.text(tl, xB, yy, {lineHeightFactor: 1.35});
        if (b.i != null) { doc.setTextColor(36, 59, 39); doc.text(L('hal. ', 'p. ') + mulai[b.i], XR, yy, {align: 'right'}); doc.__lnk.push({pg: pgD, x: xA, y: yy - 4.2, w: XR - xA, h: tl.length * 5.2 + 1.5, tgt: mulai[b.i]}); }
        yy += h;
      });
    }
    nBody = doc.getNumberOfPages();
    // ---- DAFTAR ISI
    var toc = doc.__toc.slice().sort(function (a, b) { return a.p - b.p || a.l - b.l; }), pg = tocP, ty = 0, buka = function () { doc.setPage(pg); ty = MG + 4; if (pg === tocP) { doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(31, 94, 42); doc.text(L('DAFTAR ISI', 'TABLE OF CONTENTS'), 105, ty + 1, {align: 'center'}); doc.setDrawColor(242, 183, 5); doc.setLineWidth(0.9); doc.line(85, ty + 4, 125, ty + 4); ty += 17; } };
    buka();
    toc.forEach(function (e) {
      if (ty > YB) { pg++; buka(); }
      if (!e.l && ty > MG + 21) ty += 1.5;
      var x = e.l ? X + 8 : X, maxW = XR - 12 - x; doc.setFont('helvetica', e.l ? 'normal' : 'bold'); doc.setFontSize(e.l ? 11 : 11.5); doc.setTextColor(e.l ? 36 : 31, e.l ? 59 : 94, e.l ? 39 : 42);
      var t = e.t; if (doc.getTextWidth(t) > maxW) { while (doc.getTextWidth(t + '...') > maxW && t.length > 10) t = t.slice(0, -1); t = t.replace(/\s+$/, '') + '...'; }
      doc.text(t, x, ty); var tw = doc.getTextWidth(t), pw = doc.getTextWidth(String(e.p));
      doc.setTextColor(150, 160, 152); var dots = ''; while (doc.getTextWidth(dots + ' .') < XR - pw - 3 - (x + tw + 2)) dots += ' .'; doc.text(dots, x + tw + 1, ty);
      doc.setTextColor(36, 59, 39); doc.text(String(e.p), XR, ty, {align: 'right'});
      if (e.p <= nBody) doc.link(x, ty - 4.2, XR - x, 5.8, {pageNumber: e.p}); else doc.__lnk.push({pg: pg, x: x, y: ty - 4.2, w: XR - x, h: 5.8, tgt: e.p});
      ty += e.l ? 7 : 8;
    });
    // ---- sampul belakang
    doc.addPage('a4', 'p'); sampulBelakang(doc, prodi, fak); doc.__belakang = doc.getNumberOfPages();
    var total = doc.getNumberOfPages() + lamp.reduce(function (a, f) { return a + f.np; }, 0);
    stamp(doc, total);
    if (!lamp.length) { unduh(doc.output('arraybuffer'), pName('pdf')); return; }
    var lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + esc(L('Menggabungkan lampiran ...', 'Merging appendices ...'));
    var utama = doc.output('arraybuffer'), LNK = doc.__lnk;
    (window.PDFLib ? Promise.resolve() : loadJs('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js')).then(function () {
      var PL = window.PDFLib, out, font, at = nBody;
      return PL.PDFDocument.load(utama).then(function (o) { out = o; return out.embedFont(PL.StandardFonts.TimesRomanBold); }).then(function (fnt) {
        font = fnt; var chain = Promise.resolve();
        lamp.forEach(function (f, i) { chain = chain.then(function () { return PL.PDFDocument.load(f.buf.slice(0), {ignoreEncryption: true}).then(function (src) { return out.copyPages(src, src.getPageIndices()); }).then(function (pgs) {
          pgs.forEach(function (pp, k) { out.insertPage(at++, pp); var sz = pp.getSize(), t = L('Lampiran ', 'Appendix ') + (i + 1) + '  |  ' + L('hal. ', 'p. ') + (mulai[i] + k) + '/' + total; pp.drawText(t, {x: sz.width - 14 - font.widthOfTextAtSize(t, 7.5), y: sz.height - 11, size: 7.5, font: font, color: PL.rgb(0.12, 0.37, 0.16)}); });
        }); }); });
        return chain;
      }).then(function () {
        // tautan daftar lampiran & daftar isi ke halaman lampiran
        var pages = out.getPages(), k = 72 / 25.4;
        LNK.forEach(function (l) {
          var pg0 = pages[l.pg - 1], tg = pages[l.tgt - 1]; if (!pg0 || !tg) return; var Hp = pg0.getHeight();
          var ref = out.context.register(out.context.obj({Type: 'Annot', Subtype: 'Link', Rect: [l.x * k, Hp - (l.y + l.h) * k, (l.x + l.w) * k, Hp - l.y * k], Border: [0, 0, 0], Dest: [tg.ref, 'Fit']}));
          var A = pg0.node.lookup(PL.PDFName.of('Annots')); if (A) A.push(ref); else pg0.node.set(PL.PDFName.of('Annots'), out.context.obj([ref]));
        });
        out.setTitle(L('Laporan Evaluasi Ketercapaian CPL dan CPMK Program Studi ', 'Program CPL and CPMK Attainment Evaluation Report ') + prodi); return out.save();
      });
    }).then(function (bytes) { unduh(bytes, pName('pdf')); }).catch(function (e) { alertBox((e && e.message) || String(e)); doc.save(pName('pdf')); }).then(function () { btn.disabled = false; btn.innerHTML = lbl; });
  };
  function unduh(bytes, name) { if (window.__obeSimpan) return window.__obeSimpan(bytes, name); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  $('#btnPPdfMhs').onclick = function () {
    var R = P.res, s = R.studs[P.sel]; if (!s) return; var thr = R.thr, doc = pdfDoc();
    var y = kop(doc, $('#pProdi').value, $('#pFak').value, 'CAPAIAN CPL PROGRAM STUDI - MAHASISWA', $('#pTa').value);
    var dn = R.cpls.filter(function (c) { return s.cpl[c.kode] != null; });
    doc.autoTable({startY: y, theme: 'grid', margin: {left: 12, right: 160}, styles: {fontSize: 9.5}, columnStyles: {0: {fontStyle: 'bold', cellWidth: 34, fillColor: [238, 246, 234]}}, body: [['NIM', s.nim], ['Nama', s.nama], ['Mata kuliah dinilai', String(s.nmk)], ['CPL tercapai', dn.filter(function (c) { return s.cpl[c.kode] >= thr; }).length + ' dari ' + dn.length]]});
    var cw = 90; doc.setFontSize(9.5); doc.setFont('helvetica', 'bold'); doc.text('CPL mahasiswa vs rata-rata prodi', 220, y + 2, {align: 'center'}); doc.setFont('helvetica', 'normal'); addChart(doc, 'chPM', 220, y + 4, 110, cw);
    doc.autoTable({startY: doc.lastAutoTable.finalY + 6, margin: {left: 12, right: 165}, head: [['CPL', 'Nilai', 'Rata prodi', 'Status']], body: R.cpls.map(function (c, i) { var v = s.cpl[c.kode]; return [c.kode, v == null ? '-' : fmt(v), R.rc[i].nd ? '-' : fmt(R.rc[i].avg), v == null ? '-' : v >= thr ? 'Tercapai' : 'Belum']; }), headStyles: head, styles: {fontSize: 8.5, halign: 'center'}, didParseCell: stCol(3)});
    stamp(doc); doc.save(pName('pdf', s.nim || s.nama));
  };
  // pintu uji (hanya bila URL memuat ?uji): dipakai untuk menguji pembacaan banyak RPS sekaligus
  if (/[?&]uji\b/.test(location.search)) window.__OBE = {docxRows: docxRows, pdfRows: pdfRows, parseRps: parseRps, pdfWeekR: pdfWeekR, pdfWeek: pdfWeek};
})();
