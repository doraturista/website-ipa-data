/* Skrip global situs Prodi Pendidikan IPA (pendidikan-ipa.fkip.unmul.ac.id).
   Dimuat oleh kode seragam G (ipa-global-js) di setiap halaman CMS.
   Ubah perilaku menu di sini tanpa perlu mengedit halaman CMS satu per satu. */
(function () {
  if (location.hostname.indexOf('pendidikan-ipa') < 0) return;

  // Pindahkan item menu (berdasarkan slug halaman) ke menu induk bawaan tema.
  // slug: slug ID dan EN (slug EN mengikuti judul bahasa Inggris). to: teks menu induk (ID / EN).
  // atas: true = taruh paling atas di menu tujuan
  var PINDAH = [
    { slug: ['Zona.Integritas', 'Integrity.Zone'], to: ['Informasi', 'Information'], atas: true }
  ];

  function induk(nama) {
    var a = document.querySelectorAll('li.dropdown > a.dropdown-toggle');
    for (var i = 0; i < a.length; i++) {
      var t = a[i].textContent.replace(/\s+/g, ' ').trim();
      if (nama.indexOf(t) >= 0) return a[i].parentNode.querySelector('ul.dropdown-menu');
    }
    return null;
  }

  // Sembunyikan item menu tertentu (Berita Dan Kegiatan cukup di Informasi, bukan di Layanan)
  // (Agenda dihilangkan dari menu Informasi: isinya digabung ke Berita dan Kegiatan)
  var SEMBUNYI = ['content=Berita.Dan.Kegiatan', 'content=News.And.Activities', 'Berita.dan.Kegiatan&k=agenda', '/page/list/agenda'];

  // Ganti label menu (versi EN): tautan berita di Information -> "News And Activities"
  var LABEL = [{ href: 'Berita.dan.Kegiatan&k=berita', dari: 'News', jadi: 'News And Activities' }];

  function jalankan() {
    document.querySelectorAll('#mainNav ul.dropdown-menu a').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      LABEL.forEach(function (L) {
        if (h.slice(-L.href.length) !== L.href) return;
        [].forEach.call(a.childNodes, function (t) { if (t.nodeType === 3 && t.nodeValue.trim() === L.dari) t.nodeValue = t.nodeValue.replace(L.dari, L.jadi); });
      });
    });
    // tampilkan lagi Pengumuman/Berita/Agenda di Informasi (tautan hasil skrip G)
    document.querySelectorAll('#mainNav ul.dropdown-menu a[href*="Berita.dan.Kegiatan&k="]').forEach(function (a) {
      a.style.setProperty('display', 'block', 'important');
    });
    document.querySelectorAll('#mainNav ul.dropdown-menu a').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      SEMBUNYI.forEach(function (x) {
        if (h.slice(-x.length) === x || (x.indexOf('agenda') >= 0 && h.indexOf(x) >= 0)) { var li = a.closest('li'); if (li) li.style.setProperty('display', 'none', 'important'); }
      });
    });
    PINDAH.forEach(function (p) {
      var ul = induk(p.to);
      if (!ul) return;
      var link = null; [].concat(p.slug).forEach(function (s) { link = link || document.querySelector('#mainNav a.dropdown-item[href$="content=' + s + '"]'); });
      if (!link) return;
      var li = link.closest('li');
      if (!li) return;
      if (p.atas) { if (ul.firstElementChild !== li) ul.insertBefore(li, ul.firstElementChild); }
      else if (li.parentNode !== ul) ul.appendChild(li);
    });
  }

  // Versi EN: logo Zona Integritas di banner beranda diganti versi bahasa Inggris
  function isEN() {
    if (document.documentElement.lang === 'en') return true;
    var nav = document.getElementById('mainNav');
    return !!nav && /\bInformation\b/i.test(nav.textContent) && !/\bInformasi\b/i.test(nav.textContent);
  }
  var nZi = 0, tZi = setInterval(function () {
    var a = document.getElementById('ipaZiBadge'), img = a && a.querySelector('img');
    if (img && isEN()) {
      img.src = 'https://doraturista.github.io/website-ipa-data/img/LogoZI-EN.png?v=4';
      img.alt = 'Integrity Zone - Clean Service, Towards WBK/WBBM';
      a.title = 'Integrity Zone';
    }
    if (img || ++nZi > 80) clearInterval(tZi);
  }, 250);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jalankan);
  else jalankan();

  // Kalkulator (iframe): sesuaikan tinggi lalu gulir halaman ke bagian yang diminta (mis. Hasil setelah "Hitung capaian")
  window.addEventListener('message', function (e) {
    var d = e.data; if (!d || typeof d.ipaKalkScroll !== 'number' || !/github\.io$/.test((e.origin || '').replace(/^https?:\/\//, ''))) return;
    var f = document.querySelector('#ipa-kalk iframe'); if (!f) return;
    if (d.ipaKalkH) f.style.height = (d.ipaKalkH + 20) + 'px';
    // menu tema (.header-body) menempel di atas saat halaman digulir: beri jarak setinggi menu
    var nav = document.querySelector('.header-body') || document.querySelector('#mainNav'), off = (nav ? nav.offsetHeight : 0) + 12;
    window.scrollTo({top: Math.max(0, f.getBoundingClientRect().top + window.pageYOffset + d.ipaKalkScroll - off), behavior: 'smooth'});
  });
})();
