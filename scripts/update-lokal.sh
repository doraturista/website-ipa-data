#!/bin/bash
# Perbarui data website Prodi Pendidikan IPA dari laptop (SINTA tidak memblokir jaringan lokal),
# lalu unggah ke GitHub Pages. Jalankan: bash scripts/update-lokal.sh
set -e
cd "$(dirname "$0")/.."
git pull -q --rebase
python3 scripts/fetch.py
python3 scripts/gabung.py
git add data/
git diff --cached --quiet && { echo "Tidak ada perubahan data."; exit 0; }
git commit -q -m "Update data $(date +%Y-%m-%d) (lokal)"
git push -q
echo "Selesai: data terbaru sudah diunggah."
