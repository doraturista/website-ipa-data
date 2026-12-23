/* Skrip global situs Prodi Pendidikan IPA (pendidikan-ipa.fkip.unmul.ac.id).
   Dimuat oleh kode seragam G (ipa-global-js) di setiap halaman CMS.
   Ubah perilaku menu di sini tanpa perlu mengedit halaman CMS satu per satu. */
(function () {
  if (location.hostname.indexOf('pendidikan-ipa') < 0) return;

  // Pindahkan item menu (berdasarkan slug halaman) ke menu induk bawaan tema.
  // to: teks menu induk (ID / EN).
  var PINDAH = [
    { slug: 'Zona.Integritas', to: ['Informasi', 'Information'] }
  ];

  function induk(nama) {
    var a = document.querySelectorAll('li.dropdown > a.dropdown-toggle');
    for (var i = 0; i < a.length; i++) {
      var t = a[i].textContent.replace(/\s+/g, ' ').trim();
      if (nama.indexOf(t) >= 0) return a[i].parentNode.querySelector('ul.dropdown-menu');
    }
    return null;
  }

  function jalankan() {
    PINDAH.forEach(function (p) {
      var ul = induk(p.to);
      if (!ul) return;
      var link = document.querySelector('a.dropdown-item[href*="content=' + p.slug + '"]');
      if (!link) return;
      var li = link.closest('li');
      if (li && li.parentNode !== ul) ul.appendChild(li);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jalankan);
  else jalankan();
})();
