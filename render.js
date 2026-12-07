/* Pemuat data halaman Publikasi / Penelitian / PkM / HKI - website Prodi Pendidikan IPA FKIP Unmul.
   Dipasang di isi halaman CMS: <div id="ipa-auto"> (berisi tabel cadangan) + skrip ini.
   Sebelum skrip, halaman menetapkan window.IPA_KIND ('pub'|'pen'|'pkm'|'hki') dan window.IPA_LANG ('ID'|'EN').
   Hanya teks ASCII di file ini (CMS mengubah karakter non-cp1252 jadi "?"). */
(function () {
  if (location.hostname.indexOf('pendidikan-ipa') < 0) return;
  var BOX = document.getElementById('ipa-auto');
  if (!BOX || window.__ipaAutoDone) return;
  window.__ipaAutoDone = 1;
  var KIND = window.IPA_KIND || 'pub', EN = window.IPA_LANG === 'EN';
  var URL = 'https://doraturista.github.io/website-ipa-data/data/data.json';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? esc(u) : ''; }
  function rp(n) { return n ? (EN ? 'IDR ' : 'Rp ') + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }
  function juta(n) { return EN ? 'IDR ' + (n / 1e6).toFixed(1) + ' million' : 'Rp ' + (n / 1e6).toFixed(1).replace('.', ',') + ' juta'; }
  function T(id, en) { return EN ? en : id; }
  function tags(d, D) { return (d || []).map(function (k) { return D[k] ? '<span class="tg">' + esc(D[k].singkat) + '</span>' : ''; }).join(''); }
  function stat(arr) { return '<div class="st">' + arr.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>'; }
  function table(heads, rows) {
    var h = '<div class="tw"><table><thead><tr>' + heads.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r, i) { h += '<tr><td class="n">' + (i + 1) + '</td>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  var LBL_EN = {scopus: 'Reputable International Journal', sinta: 'SINTA-Accredited National Journal', intl: 'International Journal/Proceedings', pros: 'Proceedings', nas: 'National Journal'};
  function label(p) {
    var t = p.label || '';
    if (EN) {
      if (p.kat === 'scopus') t = p.scopus_q ? 'Reputable International Journal (Scopus ' + p.scopus_q + ')' : 'Scopus-indexed';
      else if (p.kat === 'sinta') t = 'SINTA ' + String(p.sinta).slice(1) + ' Accredited National Journal';
      else t = LBL_EN[p.kat] || t;
    }
    return '<span class="kb k-' + esc(p.kat) + '">' + esc(t) + '</span>';
  }
  function pubRow(p, D) {
    var u = safeUrl(p.url), t = esc(p.judul);
    var title = u ? '<a class="tl" href="' + u + '" target="_blank" rel="noopener">' + t + ' <i class="fa fa-external-link"></i></a>' : '<span class="tl">' + t + '</span>';
    return ['<div>' + label(p) + '</div><div class="tt">' + title + '</div>' +
      (p.penulis ? '<div class="mt">' + esc(p.penulis) + '</div>' : '') +
      '<div class="mt"><i class="fa fa-book"></i> ' + esc(p.venue) + (p.doi ? ' &middot; DOI: ' + esc(p.doi) : '') + '</div>' + cit(p) + '<div>' + tags(p.dosen, D) + '</div>'];
  }
  function cit(p) {
    var gs = p.sitasi_gs, sc = p.sitasi_scopus, parts = [];
    if (gs != null) parts.push('<b>' + gs + '</b> ' + T('kali', 'times') + ' (Google Scholar)');
    if (sc != null) parts.push('<b>' + sc + '</b> ' + T('kali', 'times') + ' (Scopus)');
    return parts.length ? '<div class="ct"><i class="fa fa-quote-right"></i> ' + T('Dikutip ', 'Cited ') + parts.join(' &middot; ') + '</div>' : '';
  }
  function grantRow(x, D) {
    var mem = (x.anggota || []).join(', ');
    return ['<div class="tt">' + esc(x.judul) + '</div><div class="mt"><i class="fa fa-user"></i> ' + T('Ketua', 'Leader') + ': <b>' + esc(x.ketua) + '</b>' +
      (mem ? ' &middot; ' + T('Anggota', 'Members') + ': ' + esc(mem) : '') + '</div>' +
      (x.mitra ? '<div class="mt"><i class="fa fa-handshake-o"></i> ' + T('Mitra', 'Partner') + ': ' + esc(x.mitra) + '</div>' : '') +
      '<span class="tg">' + esc(x.skema) + '</span>' + (x.dana ? '<span class="tg y">' + rp(x.dana) + '</span>' : '') +
      (safeUrl(x.bima_url) ? '<a class="kb k-bima" href="' + safeUrl(x.bima_url) + '" target="_blank" rel="noopener" title="' + T('Lihat di BIMA Kemdiktisaintek', 'View on BIMA') + '"><i class="fa fa-external-link"></i> BIMA</a>' : '') +
      '<span class="kb ' + (/internal/i.test(x.sumber || '') ? 'k-nas' : 'k-sinta') + '">' + esc(/internal/i.test(x.sumber || '') ? T('Hibah Internal', 'Internal Grant') : T('Hibah Eksternal', 'External Grant')) + '</span>' +
      (x.sk ? '<div class="mt"><i class="fa fa-file-text-o"></i> ' + (safeUrl(x.sk_url) ? '<a class="sk" href="' + safeUrl(x.sk_url) + '" target="_blank" rel="noopener">' + esc(x.sk) + ' <i class="fa fa-external-link"></i></a>' : esc(x.sk)) + '</div>' : '') +
      '<div>' + tags(x.dosen, D) + '</div>'];
  }
  function byYear(list, years, fn) {
    var h = '';
    years.forEach(function (y) {
      var L = list.filter(function (x) { return x.tahun === y; });
      if (!L.length) return;
      h += (years.length > 1 ? '<h4 class="yr">' + T('Tahun ', 'Year ') + y + ' <small>(' + L.length + ')</small></h4>' : '') + fn(L);
    });
    return h;
  }
  var ABD = /pengabdian|abdi|desamu|bubungan|madaniya|transformasi|community service|masyarakat madani|abdinus/i;

  function render(J) {
    var D = J.dosen, Y = J.tahun, yl = Y.slice().sort().join(' & '), h = '', src = '';
    var upd = T('Diperbarui otomatis tiap bulan; pembaruan terakhir ', 'Updated automatically every month; last update ') + esc(J.diperbarui) + '.';
    if (KIND === 'pub') {
      var P = J.publikasi, c = function (k) { return P.filter(function (p) { return p.kat === k; }).length; };
      h += '<div class="hd"><h2>' + T('Publikasi Ilmiah ', 'Scientific Publications ') + yl + '</h2><p>' + T('Artikel ilmiah dosen Program Studi Pendidikan IPA. Klik judul untuk membuka teks lengkap (full text).', 'Articles by lecturers of the Science Education Study Program. Click a title to open the full text.') + '</p></div>';
      var KS = [['', P.length, T('total artikel', 'all articles')], ['scopus', c('scopus'), T('Internasional bereputasi (Scopus)', 'Scopus-indexed')], ['intl', c('intl'), T('Internasional lainnya', 'Other international')], ['sinta', c('sinta'), T('Nasional terakreditasi SINTA', 'SINTA-accredited')], ['nas', c('nas') + c('pros'), T('Nasional / prosiding', 'National / proceedings')]];
      h += '<div class="st sk">' + KS.map(function (x) { return '<button type="button" class="' + (x[0] ? '' : 'on') + '" data-kat="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div>';
      h += '<h3>' + T('Publikasi per Dosen', 'Publications by Lecturer') + '</h3><div class="fd"><button type="button" class="on" data-k="">' + T('Semua', 'All') + '</button>' +
        Object.keys(D).filter(function (k) { return P.some(function (p) { return (p.dosen || []).indexOf(k) >= 0; }); }).map(function (k) { return '<button type="button" data-k="' + esc(k) + '">' + esc(D[k].singkat) + '</button>'; }).join('') + '</div>';
      h += '<h3 id="ipa-pl-h">' + T('Daftar Publikasi', 'List of Publications') + '</h3><div id="ipa-pl"></div>';
      var KN = {scopus: KS[1][2], intl: KS[2][2], sinta: KS[3][2], nas: KS[4][2]};
      window.__ipaF = {k: '', kat: ''};
      window.__ipaPubList = function () {
        var k = window.__ipaF.k, kat = window.__ipaF.kat;
        var L0 = P.filter(function (p) {
          return (!k || (p.dosen || []).indexOf(k) >= 0) && (!kat || p.kat === kat || (kat === 'nas' && p.kat === 'pros'));
        });
        document.getElementById('ipa-pl-h').innerHTML = T('Daftar Publikasi', 'List of Publications') + (kat ? ' &middot; ' + KN[kat] : '') + (k ? ' &middot; ' + esc(D[k].nama) : '') + ' <small>(' + L0.length + ')</small>';
        if (!L0.length) { document.getElementById('ipa-pl').innerHTML = '<p class="mt">' + T('Belum ada artikel pada pilihan ini.', 'No articles for this selection.') + '</p>'; return; }
        document.getElementById('ipa-pl').innerHTML = byYear(L0, Y, function (L) { return table(['No', T('Kategori, Judul (tautan full text), Penulis, Jurnal & Dosen Prodi', 'Category, Title (full-text link), Authors, Journal & Lecturer')], L.map(function (p) { return pubRow(p, D); })); });
      };
      src = T('Sumber: Google Scholar & Scopus (melalui SINTA), DOI dari Crossref, akreditasi jurnal dari SINTA. Artikel tulisan bersama dicantumkan satu kali. ', 'Sources: Google Scholar & Scopus (via SINTA), DOI from Crossref, journal accreditation from SINTA. Co-authored articles are listed once. ') + upd;
    } else if (KIND === 'pen' || KIND === 'pkm') {
      var G = KIND === 'pen' ? J.penelitian : J.pkm, tot = G.reduce(function (a, x) { return a + (x.dana || 0); }, 0);
      var ext = G.filter(function (x) { return !/internal/i.test(x.sumber || ''); }).length;
      h += '<div class="hd"><h2>' + (KIND === 'pen' ? T('Penelitian ', 'Research ') : T('Pengabdian kepada Masyarakat ', 'Community Service ')) + yl + '</h2><p>' +
        (KIND === 'pen' ? T('Penelitian berhibah dosen Program Studi Pendidikan IPA (hibah eksternal dan internal)', 'Funded research of the Science Education Study Program lecturers (external and internal grants)')
          : T('Kegiatan pengabdian kepada masyarakat dosen Program Studi Pendidikan IPA', 'Community service of the Science Education Study Program lecturers')) + '</p></div>';
      var S = [[G.length, KIND === 'pen' ? T('judul penelitian', 'projects') : T('hibah PkM', 'programs')], [ext, T('hibah eksternal', 'external')], [G.length - ext, T('hibah internal', 'internal')]];
      if (tot) S.push([juta(tot), T('total dana tercatat', 'recorded funding')]);
      h += stat(S) + '<h3>' + (KIND === 'pen' ? T('Daftar Penelitian', 'List of Research') : T('Daftar Hibah Pengabdian', 'Community Service Grants')) + '</h3>' +
        byYear(G, Y, function (L) { return table(['No', T('Judul, Tim, Skema & Dana', 'Title, Team, Scheme & Funding')], L.map(function (x) { return grantRow(x, D); })); });
      if (KIND === 'pkm') {
        var A = J.publikasi.filter(function (p) { return ABD.test(p.venue || ''); });
        h += '<h3>' + T('Artikel Hasil Pengabdian', 'Community Service Articles') + '</h3>' + byYear(A, Y, function (L) { return table(['No', T('Kategori, Judul (tautan full text), Penulis, Jurnal & Dosen Prodi', 'Category, Title (full-text link), Authors, Journal & Lecturer')], L.map(function (p) { return pubRow(p, D); })); });
      }
      src = T('Sumber: SINTA (hibah eksternal), SK Rektor Unmul No. ' + (KIND === 'pen' ? '1693' : '1694') + '/DST/UN17/HK.02.03/2026 (hibah internal FKIP)' + (KIND === 'pkm' ? ', dan perjanjian kerja sama mitra industri' : '') + '. ', 'Sources: SINTA (external grants), Rector Decree No. ' + (KIND === 'pen' ? '1693' : '1694') + '/DST/UN17/HK.02.03/2026 (FKIP internal grants)' + (KIND === 'pkm' ? ', and industry partnership agreements' : '') + '. ') + upd;
    } else {
      var H = J.hki;
      h += '<div class="hd"><h2>' + T('Hak Kekayaan Intelektual ', 'Intellectual Property ') + yl + '</h2><p>' + T('Kekayaan intelektual yang tercatat atas nama dosen Program Studi Pendidikan IPA', 'Intellectual property registered by lecturers of the Science Education Study Program') + '</p></div>';
      h += stat([[H.length, T('ciptaan', 'works')], [Object.keys(D).filter(function (k) { return H.some(function (x) { return (x.dosen || []).indexOf(k) >= 0; }); }).length, T('dosen', 'lecturers')]]);
      h += '<h3>' + T('Daftar HKI', 'List of Intellectual Property') + '</h3>' + byYear(H, Y, function (L) {
        return table(['No', T('Judul Ciptaan', 'Title'), T('Jenis & Status', 'Type & Status'), T('Dosen', 'Lecturer'), T('No. Pencatatan', 'Registration No.')],
          L.map(function (x) { return ['<div class="tt">' + esc(x.judul) + '</div>', esc(x.jenis) + (x.status ? '<div class="mt">' + esc(x.status) + '</div>' : ''), tags(x.dosen, D), '<span class="tg">' + esc(x.nomor) + '</span>']; }));
      });
      src = T('Sumber: profil SINTA masing-masing dosen. ', 'Source: SINTA profile of each lecturer. ') + upd;
    }
    BOX.innerHTML = '<div class="d26">' + h + '<div class="src"><i class="fa fa-info-circle"></i> ' + src + '</div></div>';
    if (KIND === 'pub') {
      window.__ipaPubList();
      BOX.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.fd button, .sk button') : null;
        if (!b) return;
        var grp = b.parentNode;
        [].forEach.call(grp.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
        if (b.hasAttribute('data-kat')) window.__ipaF.kat = b.getAttribute('data-kat'); else window.__ipaF.k = b.getAttribute('data-k');
        window.__ipaPubList();
        if (grp.classList.contains('sk')) { var hh = document.getElementById('ipa-pl-h'); if (hh && hh.scrollIntoView) hh.scrollIntoView({behavior: 'smooth', block: 'start'}); }
      });
    }
  }
  fetch(URL + '?v=' + Math.floor(Date.now() / 3.6e6), {cache: 'no-cache'}).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(render).catch(function () { /* tetap tampilkan tabel cadangan */ });
})();
