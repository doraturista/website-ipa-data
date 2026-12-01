# Data Website Prodi Pendidikan IPA FKIP Unmul

Data publikasi, penelitian, pengabdian kepada masyarakat (PkM), dan HKI dosen Prodi S1 Pendidikan IPA
untuk halaman di https://pendidikan-ipa.fkip.unmul.ac.id. Diperbarui otomatis **tiap tanggal 1** oleh GitHub Actions.

## Sumber data
- **Publikasi**: tab Google Scholar di profil SINTA tiap dosen, dilengkapi kuartil dari tab Scopus SINTA,
  DOI (tautan full text) dari Crossref, dan peringkat akreditasi jurnal (SINTA 1-6) dari pencarian jurnal SINTA.
- **Penelitian, PkM, HKI**: profil SINTA tiap dosen.
- **Hibah internal** (tidak ada di SINTA): diisi manual di `data/internal.json`.
- Tahun yang ditampilkan: tahun berjalan + tahun lalu, paling awal `tahun_minimal` di `dosen.json`.

## Cara mengubah
| Ingin... | Ubah file |
|---|---|
| Menambah/mengganti dosen | `dosen.json` (ID SINTA & Scholar) |
| Menambah hibah internal dari SK baru | `data/internal.json` |
| Membetulkan judul yang salah di SINTA | `data/koreksi.json` |
| Memperbarui sekarang juga | tab **Actions** > *Update data bulanan* > **Run workflow** |

File `data/data.json` adalah hasil akhir yang dibaca website. Jika suatu sumber gagal diambil,
data lama dipertahankan dan dicatat di kolom `catatan`.
