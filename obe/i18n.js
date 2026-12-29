/* Terjemahan bahasa Inggris untuk Kalkulator Capaian CPL & CPMK.
   Aktif bila URL memuat ?lang=en (dipakai di halaman EN website prodi).
   Menerjemahkan teks halaman, label grafik, dan laporan PDF; data pengguna (RPS, nilai) tidak diubah. */
(function () {
  var EN = /[?&]lang=en\b/i.test(location.search);
  window.OBE_LANG = EN ? 'en' : 'id';
  window.OBE_T = function (s) { return s; };
  if (!EN) return;
  document.documentElement.lang = 'en';

  var KAT = {Kuis: 'Quiz', UTS: 'Midterm', UAS: 'Final exam', Proyek: 'Project', Tugas: 'Assignment', Praktikum: 'Practicum', Afektif: 'Affective'};
  var KRE = '(Kuis|UTS|UAS|Proyek|Tugas|Praktikum|Afektif)';
  var kt = function (w) { return KAT[w] || w; };
  var katList = function (s) { return s.replace(new RegExp('\\b' + KRE + '\\b', 'g'), function (m) { return kt(m); }); };
  var BULAN = {Januari: 'January', Februari: 'February', Maret: 'March', April: 'April', Mei: 'May', Juni: 'June', Juli: 'July', Agustus: 'August', September: 'September', Oktober: 'October', November: 'November', Desember: 'December'};

  /* teks utuh (satu simpul teks / satu sel / satu label) */
  var D = {
    'Kalkulator Capaian CPL & CPMK': 'CPL & CPMK Attainment Calculator',
    'Kalkulator Capaian CPL & CPMK - Prodi Pendidikan IPA FKIP Unmul': 'CPL & CPMK Attainment Calculator - Science Education Study Program, FKIP Unmul',
    'Program Studi Pendidikan IPA · FKIP Universitas Mulawarman': 'Science Education Study Program · FKIP Universitas Mulawarman',
    'Website Prodi': 'Program Website',
    'CPL Mata Kuliah': 'Course CPL',
    'RPS + nilai satu kelas': 'RPS + grades of one class',
    'CPL Prodi': 'Program CPL',
    'gabungan banyak mata kuliah': 'combining many courses',
    'Unggah RPS': 'Upload RPS',
    'Periksa CPL, CPMK & bobot': 'Check CPL, CPMK & weights',
    'Unggah nilai': 'Upload grades',
    'Hasil capaian': 'Attainment results',
    '1. Unggah RPS mata kuliah': '1. Upload the course RPS',
    'Sistem membaca identitas mata kuliah, CPL, CPMK, Sub-CPMK, dan bobot penilaian per minggu dari RPS berformat': 'The system reads the course identity, CPL, CPMK, Sub-CPMK, and weekly assessment weights from an RPS (semester lesson plan) in',
    'Word (.docx) maupun PDF': 'Word (.docx) or PDF format',
    '. Periksa kembali hasil bacaannya sebelum melanjutkan.': '. Please review the results before continuing.',
    'Pilih atau seret file RPS ke sini': 'Choose or drag the RPS file here',
    '.docx atau .pdf': '.docx or .pdf',
    'Isi manual tanpa RPS': 'Fill in manually without an RPS',
    'Coba dengan data contoh': 'Try with sample data',
    'Lanjutkan mata kuliah terakhir': 'Continue the last course',
    'Semua file diproses di browser Anda sendiri. RPS dan nilai mahasiswa': 'All files are processed in your own browser. The RPS and student grades are',
    'tidak dikirim ke server mana pun': 'not sent to any server',
    '2. Periksa hasil bacaan RPS': '2. Check what was read from the RPS',
    'Periksa dan lengkapi bila perlu. Semua kolom bisa diubah.': 'Check and complete if needed. All fields can be edited.',
    'Identitas mata kuliah': 'Course identity',
    'terbaca dari RPS': 'read from RPS',
    'Kolom bertanda hijau diisi otomatis dari RPS. Klik kolom untuk mengubahnya; kolom kosong silakan diisi manual.': 'Fields marked green were filled in automatically from the RPS. Click a field to change it; please fill in empty fields manually.',
    'Mata kuliah': 'Course',
    'mata kuliah': 'courses',
    'Kode': 'Code',
    'Program studi': 'Study program',
    'Fakultas': 'Faculty',
    'SKS': 'Credits',
    'Smt': 'Sem.',
    'tidak tercantum di RPS - isi manual': 'not stated in the RPS - fill in manually',
    'Tahun akademik / kelas': 'Academic year / class',
    'mis. 2026/2027 Ganjil - Kelas A': 'e.g. 2026/2027 Odd - Class A',
    'Dosen pengampu': 'Lecturer',
    'Dosen': 'Lecturer',
    'CPL yang dibebankan pada mata kuliah': 'CPL assigned to the course',
    'Deskripsi CPL': 'CPL description',
    'Deskripsi CPMK': 'CPMK description',
    'Deskripsi': 'Description',
    'Hapus': 'Delete',
    'Tambah CPL': 'Add CPL',
    'CPMK dan pemetaan ke CPL': 'CPMK and mapping to CPL',
    'Centang CPL yang didukung setiap CPMK. Pemetaan awal ditebak dari isi RPS; periksa kembali.': 'Tick the CPL supported by each CPMK. The initial mapping is guessed from the RPS; please check it.',
    'Tambah CPMK': 'Add CPMK',
    'Komponen penilaian dari RPS': 'Assessment components from the RPS',
    'Bobot penilaian (%) per minggu/komponen dan CPMK yang diukurnya. Bobot setiap CPMK dihitung dari tabel ini.': "Assessment weight (%) per week/component and the CPMK it measures. Each CPMK's weight is calculated from this table.",
    'Tambah komponen': 'Add component',
    'Batas tercapai (nilai minimal, 0-100)': 'Achievement threshold (minimum score, 0-100)',
    'Target ketuntasan kelas (% mahasiswa)': 'Class mastery target (% of students)',
    'Lanjut ke unggah nilai': 'Continue to upload grades',
    'Unduh format nilai (Excel)': 'Download grade form (Excel)',
    '3. Unggah nilai mahasiswa': '3. Upload student grades',
    'File Excel/CSV berisi kolom': 'An Excel/CSV file with the columns',
    'Nama': 'Name',
    ', dan nilai setiap komponen (skala 0-100). Paling mudah memakai': ', and a score for each component (0-100 scale). The easiest way is to use the',
    'format nilai': 'grade form',
    'dari langkah 2, karena kolomnya otomatis cocok dengan RPS. Kolom lain (mis. Tugas, UTS, UAS) tetap bisa dipakai lalu dipetakan di bawah.': 'from step 2, because its columns match the RPS automatically. Other columns (e.g. Tugas, UTS, UAS) can still be used and mapped below.',
    'Pilih atau seret file nilai ke sini': 'Choose or drag the grade file here',
    '.xlsx, .xls, atau .csv': '.xlsx, .xls, or .csv',
    'Skema penilaian AIS': 'AIS assessment scheme',
    'Pilih skema yang diaktifkan untuk kelas ini di AIS Unmul. Bobot kolom Kuis, UTS, UAS, Proyek, Tugas, Praktikum, dan Afektif akan mengikuti skema.': "Choose the scheme enabled for this class in Unmul's AIS. The weights of the Quiz (Kuis), Midterm (UTS), Final exam (UAS), Project (Proyek), Assignment (Tugas), Practicum (Praktikum), and Affective (Afektif) columns follow the scheme.",
    'Pemetaan kolom nilai ke CPMK': 'Mapping grade columns to CPMK',
    'Atur bobot (%) dan CPMK yang diukur setiap kolom. Kolom yang cocok dengan RPS sudah terisi otomatis.': 'Set the weight (%) and the CPMK measured by each column. Columns that match the RPS are filled in automatically.',
    'Skala nilai maksimum': 'Maximum score scale',
    'Hitung capaian': 'Calculate attainment',
    '4. Hasil capaian': '4. Attainment results',
    'Unduh laporan PDF': 'Download PDF report',
    'Keseluruhan kelas': 'Whole class',
    'Per mahasiswa': 'Per student',
    'Bobot & metode': 'Weights & method',
    'Evaluasi & tindak lanjut': 'Evaluation & follow-up',
    'Draf evaluasi prodi disusun otomatis dari gabungan laporan mata kuliah. Silakan sunting sesuai kondisi prodi (satu poin per baris); isinya ikut tercetak di laporan PDF.': 'The program evaluation draft is generated automatically from the combined course reports. Edit it to fit your program (one point per line); it is printed in the PDF report.',
    'A. Analisis ketercapaian CPL': 'A. CPL attainment analysis',
    'Dokumen kurikulum prodi (opsional)': 'Study program curriculum document (optional)',
    'Bila diunggah, laporan memuat semua CPL prodi beserta persentase kaitan mata kuliah dengan CPL menurut kurikulum. Bila tidak, laporan hanya memuat CPL yang didukung mata kuliah. Kurikulum yang sama dipakai juga di menu CPL Prodi.': 'If uploaded, the report lists all program CPLs with the course-CPL percentages from the curriculum. If not, the report lists only the CPLs the course supports. The same curriculum is also used in the Program CPL menu.',
    'File Word (.docx) atau PDF kurikulum, termasuk PDF hasil pindai: untuk menampilkan semua CPL prodi dan persentase kaitan mata kuliah dengan CPL. Diproses di browser, tidak dikirim ke server.': 'Curriculum Word (.docx) or PDF file, including scanned PDFs: to show all program CPL and the course-CPL linkage percentages. Processed in the browser, never sent to a server.',
    'Lembar pengesahan': 'Approval page',
    'Dicetak setelah sampul laporan PDF. Kolom yang dikosongkan dicetak sebagai garis titik-titik untuk diisi tangan.': 'Printed after the cover of the PDF report. Empty fields are printed as dotted lines to be filled in by hand.',
    'Koordinator Program Studi (nama & gelar)': 'Study Program Coordinator (name & title)',
    'NIP koordinator': 'Coordinator NIP',
    'Tanda tangan koordinator (gambar, opsional)': 'Coordinator signature (image, optional)',
    'Mengetahui: jabatan': 'Acknowledged by: position',
    'Mengetahui: nama & gelar': 'Acknowledged by: name & title',
    'Mengetahui: NIP': 'Acknowledged by: NIP',
    'Tempat pengesahan': 'Place of approval',
    'Tanggal pengesahan': 'Date of approval',
    'MK diukur / kurikulum': 'Courses measured / curriculum',
    'Bobot kurikulum': 'Curriculum weight',
    'CPL diukur': 'CPL measured',
    'rata-rata CPL diukur': 'average of measured CPL',
    'Belum diukur': 'Not measured',
    'B. Evaluasi ketercapaian CPMK per mata kuliah': 'B. Evaluation of CPMK attainment per course',
    'C. Analisis SWOT': 'C. SWOT analysis',
    'D. Rencana tindak lanjut': 'D. Follow-up plan',
    'Draf disusun otomatis dari hasil capaian. Silakan sunting sesuai kondisi kelas (satu poin per baris); isinya ikut tercetak di laporan PDF.': 'The draft is generated automatically from the attainment results. Edit it to fit your class (one point per line); it is printed in the PDF report.',
    'Susun ulang otomatis': 'Regenerate automatically',
    'Kata pengantar': 'Foreword',
    'Alamat (sampul belakang)': 'Address (back cover)',
    'Laman web (sampul belakang)': 'Website (back cover)',
    'Kosongkan: otomatis alamat fakultas': 'Leave blank: faculty address is used',
    'BAB I Pendahuluan: 1.1 Latar belakang': 'Chapter I Introduction: 1.1 Background',
    '1.2 Tujuan': '1.2 Objectives',
    '1.4 Dasar acuan': '1.4 References',
    '1.3 Ruang lingkup, BAB II Metode evaluasi, dan BAB III Hasil evaluasi disusun otomatis dari data dan rumus perhitungan.': '1.3 Scope, Chapter II Evaluation method, and Chapter III Results are generated automatically from the data and formulas.',
    'BAB IV Analisis dan evaluasi: 4.1 Analisis ketercapaian CPL': 'Chapter IV Analysis and evaluation: 4.1 CPL attainment analysis',
    '4.2 Evaluasi ketercapaian CPMK per mata kuliah': '4.2 CPMK attainment per course',
    '4.3 Analisis SWOT': '4.3 SWOT analysis',
    'BAB V Penutup: 5.1 Simpulan': 'Chapter V Closing: 5.1 Conclusions',
    '5.2 Rencana tindak lanjut': '5.2 Follow-up plan',
    'Analisis SWOT': 'SWOT analysis',
    'Kekuatan (Strengths)': 'Strengths',
    'Kelemahan (Weaknesses)': 'Weaknesses',
    'Peluang (Opportunities)': 'Opportunities',
    'Ancaman (Threats)': 'Threats',
    'Rencana tindak lanjut': 'Follow-up plan',
    'Tambah baris': 'Add row',
    'Capaian CPL (rata-rata kelas)': 'CPL attainment (class average)',
    'Capaian CPMK (rata-rata kelas)': 'CPMK attainment (class average)',
    'Capaian CPL': 'CPL attainment',
    'Capaian CPMK': 'CPMK attainment',
    'Klik baris mahasiswa untuk melihat jaring laba-laba dan diagram batangnya dibandingkan rata-rata kelas.': "Click a student's row to see their radar and bar charts compared with the class average.",
    'PDF mahasiswa terpilih': 'PDF for selected student',
    'PDF semua mahasiswa': 'PDF for all students',
    'CPL mahasiswa': 'Student CPL',
    'CPMK mahasiswa': 'Student CPMK',
    'Batang hijau = tercapai, merah = belum tercapai; batang hijau muda = rata-rata kelas.': 'Green bar = achieved, red = not achieved; light green bar = class average.',
    'Nilai capaian per mahasiswa (%)': 'Attainment scores per student (%)',
    'Bobot CPMK dan CPL': 'CPMK and CPL weights',
    'Metode perhitungan': 'Calculation method',
    'Capaian CPL Program Studi': 'Study Program CPL Attainment',
    'Unggah file': 'Upload the',
    'laporan PDF kelas': 'class PDF reports',
    'hasil menu': 'produced by the',
    '(tombol "Unduh laporan PDF") dari beberapa mata kuliah sekaligus. Sistem menggabungkan nilai CPL setiap mahasiswa (dicocokkan lewat NIM) dari semua mata kuliah, ditimbang dengan SKS dan bobot CPL di tiap mata kuliah.': "menu (\"Download PDF report\" button) for several courses at once. The system combines each student's CPL scores (matched by NIM) from all courses, weighted by credits and by the CPL weight in each course.",
    'Pilih atau seret beberapa file laporan mata kuliah': 'Choose or drag several course report files',
    'PDF laporan kelas dari menu CPL Mata Kuliah (boleh banyak sekaligus)': 'Class report PDFs from the Course CPL menu (several at once is fine)',
    'Mata kuliah yang digabungkan': 'Courses combined',
    'Angkatan / periode': 'Cohort / period',
    'mis. Angkatan 2025, Ganjil 2026/2027': 'e.g. Cohort 2025, Odd 2026/2027',
    'Batas tercapai': 'Achievement threshold',
    'Target ketuntasan (% mhs)': 'Mastery target (% students)',
    'Hitung capaian CPL prodi': 'Calculate program CPL attainment',
    'Kosongkan daftar': 'Clear list',
    'Hasil capaian CPL prodi': 'Program CPL attainment results',
    'Keseluruhan': 'Overall',
    'Matriks MK × CPL': 'Course × CPL matrix',
    'Capaian CPL prodi (rata-rata)': 'Program CPL attainment (average)',
    'Persentase mahasiswa tuntas per CPL': 'Percentage of students mastering each CPL',
    'Capaian setiap CPL': 'Attainment of each CPL',
    'Klik baris mahasiswa untuk melihat jaring laba-labanya.': "Click a student's row to see their radar chart.",
    'Nilai CPL per mahasiswa (%)': 'CPL scores per student (%)',
    'Rata-rata kelas tiap mata kuliah pada setiap CPL (%)': 'Class average of each course on each CPL (%)',
    'Program Studi Pendidikan IPA FKIP Universitas Mulawarman · Alat bantu pengukuran capaian pembelajaran berbasis OBE. Data diproses sepenuhnya di browser pengguna.': "Science Education Study Program, FKIP Universitas Mulawarman · A tool for measuring OBE-based learning outcome attainment. Data is processed entirely in the user's browser.",
    /* tabel & pesan dinamis */
    'Belum ada CPL terbaca dari RPS. Klik Tambah CPL lalu ketik kode dan deskripsi sesuai kurikulum prodi.': "No CPL were read from the RPS. Click Add CPL, then type the code and description from the program's curriculum.",
    'Belum ada CPMK terbaca. Klik "Tambah CPMK".': 'No CPMK were read. Click "Add CPMK".',
    'Minggu/ID': 'Week/ID',
    'Bentuk penilaian': 'Assessment type',
    'Bobot (%)': 'Weight (%)',
    'Bobot penilaian per minggu tidak terbaca dari RPS. Tambahkan komponen (mis. Tugas, UTS, UAS) secara manual, atau atur bobot langsung pada langkah unggah nilai.': 'Weekly assessment weights could not be read from the RPS. Add components (e.g. Assignment, Midterm, Final exam) manually, or set the weights directly in the grade upload step.',
    'Total bobot:': 'Total weight:',
    'Kolom nilai': 'Grade column',
    'Sumber pemetaan': 'Mapping source',
    'tidak dinilai': 'not graded',
    'atur manual': 'set manually',
    'judul kolom': 'column header',
    'Total bobot kolom yang dipetakan:': 'Total weight of mapped columns:',
    'Tanpa skema AIS (bobot dari RPS)': 'No AIS scheme (weights from the RPS)',
    'Catatan:': 'Note:',
    'Catatan': 'Note',
    'Kriteria': 'Criteria',
    'mahasiswa': 'students',
    'Mahasiswa': 'Students',
    'rata-rata nilai akhir': 'average final score',
    'CPMK tercapai': 'CPMK achieved',
    'CPL tercapai': 'CPL achieved',
    'rata-rata semua CPL': 'average of all CPL',
    'Bobot': 'Weight',
    'Rata-rata': 'Average',
    'Rata': 'Avg.',
    '% tuntas': '% mastery',
    'Tercapai': 'Achieved',
    'Belum tercapai': 'Not achieved',
    'Belum': 'Not yet',
    'Nilai akhir': 'Final score',
    'NA': 'Final',
    'Nilai': 'Score',
    'Jenis': 'Type',
    'Rata kelas': 'Class avg.',
    'Rata prodi': 'Program avg.',
    'nilai kosong dihitung 0': 'empty scores are counted as 0',
    'Bobot terhadap MK': 'Weight in course',
    'CPL yang didukung': 'Supported CPL',
    'Kolom nilai pengukur': 'Measuring grade columns',
    'dan': 'and',
    'Data contoh dimuat (12 mahasiswa fiktif). Klik "Hitung capaian".': 'Sample data loaded (12 fictitious students). Click "Calculate attainment".',
    'Tambahkan minimal satu CPMK.': 'Add at least one CPMK.',
    'Data contoh': 'Sample data',
    'Menjelaskan konsep dasar materi mata kuliah dan keterkaitannya dengan disiplin lain.': 'Explain the basic concepts of the course material and their links to other disciplines.',
    'Merancang, melaksanakan, dan melaporkan praktikum secara terstruktur.': 'Design, carry out, and report practical work in a structured way.',
    'Mengomunikasikan hasil kajian secara lisan dan tulisan.': 'Communicate study results orally and in writing.',
    'Kelas / periode': 'Class / period',
    'Mhs': 'Students',
    'Jumlah MK': 'No. of courses',
    'Jml MK': 'Courses',
    'MK': 'Courses',
    'Rata-rata mahasiswa': 'Student average',
    '% mahasiswa tuntas': '% of students with mastery',
    'Rata-rata prodi': 'Program average',
    'Rata-rata kelas': 'Class average',
    /* PDF */
    'KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI': 'MINISTRY OF HIGHER EDUCATION, SCIENCE, AND TECHNOLOGY',
    'FAKULTAS KEGURUAN DAN ILMU PENDIDIKAN': 'FACULTY OF TEACHER TRAINING AND EDUCATION',
    'PROGRAM STUDI PENDIDIKAN IPA': 'SCIENCE EDUCATION STUDY PROGRAM',
    'LAPORAN EVALUASI CPL DAN CPMK MATA KULIAH': 'COURSE CPL AND CPMK EVALUATION REPORT',
    'CAPAIAN CPL DAN CPMK MAHASISWA': 'STUDENT CPL AND CPMK ATTAINMENT',
    'LAPORAN CAPAIAN CPL PROGRAM STUDI': 'STUDY PROGRAM CPL ATTAINMENT REPORT',
    'LAPORAN EVALUASI CPL DAN CPMK PROGRAM STUDI': 'STUDY PROGRAM CPL AND CPMK EVALUATION REPORT',
    'CAPAIAN CPL PROGRAM STUDI - MAHASISWA': 'STUDY PROGRAM CPL ATTAINMENT - STUDENT',
    'SKS / Semester': 'Credits / Semester',
    'Skema penilaian': 'Assessment scheme',
    'Bobot dari RPS': 'Weights from the RPS',
    'Rata-rata NA': 'Average final score',
    'Jaring laba-laba CPL (rata-rata kelas)': 'CPL radar chart (class average)',
    'Jaring laba-laba CPMK (rata-rata kelas)': 'CPMK radar chart (class average)',
    'CPL (mahasiswa vs rata-rata kelas)': 'CPL (student vs class average)',
    'CPMK (mahasiswa vs rata-rata kelas)': 'CPMK (student vs class average)',
    'Diagram batang CPL dan CPMK': 'CPL and CPMK bar chart',
    'Mata kuliah digabung': 'Courses combined',
    'Target ketuntasan': 'Mastery target',
    'Rata-rata capaian CPL': 'Average CPL attainment',
    'Capaian setiap CPL Program Studi': 'Attainment of each study program CPL',
    'Mata kuliah dinilai': 'Courses assessed',
    'CPL mahasiswa vs rata-rata prodi': 'Student CPL vs program average',
    'Nilai CPL per Mahasiswa (%)': 'CPL scores per student (%)',
    'Laporan capaian CPL & CPMK': 'CPL & CPMK attainment report'
  };
  var DN = {}; Object.keys(D).forEach(function (k) { DN[k.replace(/\s+/g, ' ')] = D[k]; });

  /* potongan kalimat (bisa muncul di tengah teks) dan pola dengan angka */
  var P = [
    [/^Membaca (.*) \.\.\.$/, 'Reading $1 ...'],
    ['Contoh Mata Kuliah IPA', 'Sample Science Course'],
    ['Data contoh', 'Sample data'],
    ['(contoh)', '(sample)'],
    [/Terbaca: mata kuliah\s*$/, 'Read: course '],
    ['Terbaca:', 'Read:'],
    [/(\d+) komponen penilaian/g, '$1 assessment components'],
    ['(Dari PDF: periksa lebih teliti.)', '(From PDF: please check carefully.)'],
    ['Beberapa bagian tidak terbaca; lengkapi di langkah 2.', 'Some parts could not be read; complete them in step 2.'],
    ['Gagal membaca file:', 'Failed to read the file:'],
    ['Coba simpan ulang RPS sebagai .docx, atau isi manual.', 'Try saving the RPS again as .docx, or fill it in manually.'],
    ['Gagal membaca nilai:', 'Failed to read the grades:'],
    ['Baris judul kolom (NIM / Nama) tidak ditemukan.', 'Header row (NIM / Name) not found.'],
    [/(\d+) mahasiswa dan (\d+) kolom nilai terbaca \(lembar "/, '$1 students and $2 grade columns read (sheet "'],
    [/"\); (\d+) kolom langsung cocok dengan RPS\./, '"); $1 columns matched the RPS directly.'],
    [/Perhatian: file nilai untuk mata kuliah "(.*)", sedangkan RPS untuk "(.*)"\./, 'Warning: the grade file is for the course "$1", while the RPS is for "$2".'],
    ['Semua nilai masih 0 (format kosong).', 'All scores are still 0 (empty form).'],
    ['Penilaian RPS yang belum masuk kolom mana pun: mg', 'RPS assessments not in any column: wk'],
    ['; bobotnya akan dinormalkan atau atur manual.', '; their weights will be normalized, or set them manually.'],
    [/(\d+) komponen belum dipetakan ke CPMK/, '$1 component(s) not yet mapped to a CPMK'],
    [/(\d+) kolom punya bobot tanpa CPMK atau sebaliknya \(tidak dihitung\)/, '$1 column(s) have a weight without a CPMK or vice versa (not counted)'],
    ['bobot akan dinormalkan otomatis', 'weights will be normalized automatically'],
    ['Belum ada kolom nilai yang memiliki bobot dan dipetakan ke CPMK.', 'No grade column has a weight and is mapped to a CPMK yet.'],
    ['Komponen yang dinilai di file:', 'Components graded in the file:'],
    ['nilai belum lengkap (komponen lain masih kosong). Skema yang memuat komponen ini:', 'grades are incomplete (other components are still empty). Schemes containing these components:'],
    [/; dipilih\s*$/, '; selected '],
    ['(paling mirip RPS).', '(closest to the RPS).'],
    ['Pastikan skema sesuai yang dipilih di AIS.', 'Make sure the scheme matches the one selected in AIS.'],
    [/→ terbaca\s*$/, '→ detected '],
    ['(pola yang sama dengan Skema', '(same pattern as Scheme'],
    ['; dipilih yang paling mirip RPS, ganti bila perlu)', '; the one closest to the RPS was selected, change it if needed)'],
    [/Komponen yang terisi \((.*?)\) tidak cocok dengan skema AIS mana pun\./, function (m, a) { return 'The filled components (' + katList(a) + ') do not match any AIS scheme.'; }],
    ['Disarankan dari RPS:', 'Suggested from the RPS:'],
    ['Semua kolom nilai masih kosong/0, jadi skema belum bisa dibaca dari file. Sebaran bobot di RPS:', 'All grade columns are still empty/0, so the scheme cannot be detected from the file. Weight distribution in the RPS:'],
    [/→ paling mirip\s*$/, '→ closest to '],
    [/^Skema (\d+): (.*?)(\s*\(disarankan\))?$/, function (m, n, l, s) { return 'Scheme ' + n + ': ' + katList(l) + (s ? '  (suggested)' : ''); }],
    [/^((Kuis|UTS|UAS|Proyek|Tugas|Praktikum|Afektif), )+(Kuis|UTS|UAS|Proyek|Tugas|Praktikum|Afektif)$/, function (m) { return katList(m); }],
    [new RegExp('\\b' + KRE + ' (\\d+(?:[.,]\\d+)?%)', 'g'), function (m, k, v) { return kt(k) + ' ' + v; }],
    [/Skema AIS (\d+)/g, 'AIS scheme $1'],
    [/\bSkema (\d+)/g, 'Scheme $1'],
    ['(pilih CPMK)', '(choose CPMK)'],
    [/^RPS minggu (\S+)$/, 'RPS week $1'],
    [/^RPS: (\d+) penilaian (\w+) \(mg ([^)]*)\)$/, function (m, n, k, w) { var c = {kuis: 'quiz', uts: 'midterm', uas: 'final exam', proyek: 'project', tugas: 'assignment', praktikum: 'practicum', afektif: 'affective'}[k] || k; return 'RPS: ' + n + ' ' + c + ' assessment' + (+n > 1 ? 's' : '') + ' (wk ' + w + ')'; }],
    [/Batas tercapai: nilai ≥ ([\d.,]+) · target ketuntasan kelas ≥ ([\d.,]+)% mahasiswa/, 'Achievement threshold: score ≥ $1 · class mastery target ≥ $2% of students'],
    [/^komponen (.*) masih kosong untuk semua mahasiswa dan dihitung 0\.?$/i, 'components $1 are still empty for all students and are counted as 0.'],
    [/^Komponen (.*) masih kosong untuk semua mahasiswa dan dihitung 0$/, 'Components $1 are still empty for all students and are counted as 0'],
    [/(\d+) SKS\b/g, '$1 credits'],
    [/^Mhs (≥|>=) ([\d.,]+)$/, 'Students $1 $2'],
    [/^rata-rata < ([\d.,]+)$/, 'average < $1'],
    [/^tuntas ([\d.,]+)% < target ([\d.,]+)%$/, 'mastery $1% < target $2%'],
    [/^\((\d+) kosong\)$/, '($1 empty)'],
    ['Diagram batang CPL & CPMK', 'CPL & CPMK bar chart'],
    [/\((\d+) MK\)$/, '($1 courses)'],
    /* metode perhitungan (tampilan & PDF) */
    ['Nilai CPMK mahasiswa', 'Student CPMK score'],
    ['= rata-rata tertimbang nilai komponen yang mengukur CPMK itu (bobot komponen dibagi rata bila satu komponen mengukur beberapa CPMK).', "= weighted average of the components that measure that CPMK (a component's weight is split equally when it measures several CPMK)."],
    ['Bobot CPMK', 'CPMK weight'],
    ['= jumlah bobot komponen yang mengukurnya.', '= sum of the weights of the components that measure it.'],
    ['Nilai CPL prodi seorang mahasiswa', "A student's program CPL score"],
    ['Nilai CPL mahasiswa', 'Student CPL score'],
    ['= rata-rata nilai CPMK pendukungnya, ditimbang dengan bobot CPMK.', '= average of its supporting CPMK scores, weighted by CPMK weight.'],
    ['Tercapai per mahasiswa', 'Achieved per student'],
    ['Tercapai di tingkat kelas', 'Achieved at class level'],
    [/bila nilai (≥|>=) ([\d.,]+)\./, 'when the score $1 $2.'],
    [/bila rata-rata kelas (≥|>=) ([\d.,]+)/, 'when the class average $1 $2'],
    [/bila rata-rata mahasiswa (≥|>=) ([\d.,]+)/, 'when the student average $1 $2'],
    ['dan sedikitnya', 'and at least'],
    ['sedikitnya', 'at least'],
    [/([\d.,]+)% mahasiswa mencapai batas tersebut\./, '$1% of students reach that threshold.'],
    ['Nilai kosong dihitung 0; nilai dikonversi ke skala 0-100 dari skala maksimum', 'Empty scores are counted as 0; scores are converted to a 0-100 scale from a maximum scale of'],
    ['= rata-rata tertimbang nilai CPL-nya dari semua mata kuliah yang mendukung CPL tersebut; bobotnya = SKS mata kuliah', '= weighted average of their CPL scores from all courses that support that CPL; weight = course credits'],
    ['bobot CPL di mata kuliah itu.', 'the CPL weight in that course.'],
    ['CPL prodi tercapai', 'Program CPL achieved'],
    ['Mahasiswa dicocokkan antarmata kuliah melalui NIM.', 'Students are matched across courses by NIM.'],
    /* prodi */
    [': bukan PDF laporan kelas dari menu CPL Mata Kuliah (unduh ulang laporan PDF kelas dari kalkulator ini).', ': not a class report PDF from the Course CPL menu (download the class PDF report again from this calculator).'],
    [': bukan laporan dari menu CPL Mata Kuliah (lembar "DataCPL" tidak ada).', ': not a report from the Course CPL menu (no "DataCPL" sheet).'],
    [': data CPL kosong.', ': CPL data is empty.'],
    [': lembar DataCPL kosong.', ': the DataCPL sheet is empty.'],
    [/^(\d+) laporan mata kuliah ditambahkan\./, '$1 course report(s) added.'],
    [/(\d+) mata kuliah digabung · batas tercapai ≥ ([\d.,]+) · target ketuntasan ≥ ([\d.,]+)%/, '$1 courses combined · achievement threshold ≥ $2 · mastery target ≥ $3%'],
    ['Program Studi Pendidikan IPA', 'Science Education Study Program'],
    [/^>= ([\d.,]+)% mahasiswa$/, '>= $1% of students'],
    /* PDF */
    [/^PROGRAM STUDI (.+)$/, '$1 STUDY PROGRAM'],
    ['|  Laman:', '|  Website:'],
    [/^Capaian CPL dan CPMK - /, 'CPL and CPMK attainment - '],
    [/^Capaian per Mahasiswa \(%\) - /, 'Attainment per student (%) - '],
    [/^Diagram Batang CPL dan CPMK per Mahasiswa - /, 'CPL and CPMK bar charts per student - '],
    [/^Capaian CPL & CPMK /, 'CPL & CPMK attainment '],
    [/^Mhs >= ([\d.,]+)$/, 'Students >= $1'],
    [/\|  NA ([^|]*)\|  CPL tercapai /, '|  Final $1|  CPL achieved '],
    [/^(\d+) dari (\d+)$/, '$1 of $2'],
    [/^Tercapai bila nilai >= ([\d.,]+); kelas tercapai bila rata-rata >= ([\d.,]+) dan >= ([\d.,]+)% mahasiswa tuntas$/, 'Achieved when the score >= $1; the class achieves it when the average >= $2 and >= $3% of students reach mastery'],
    [/^Dibuat (\d+) (\S+) (\d{4}) dengan Kalkulator Capaian CPL & CPMK - Prodi Pendidikan IPA FKIP Unmul/, function (m, d, b, y) { return 'Generated on ' + (BULAN[b] || b) + ' ' + d + ', ' + y + ' with the CPL & CPMK Attainment Calculator - Science Education Study Program, FKIP Unmul'; }],
    ['(Fasilitas > Kalkulator Capaian CPL & CPMK)', '(Facilities > CPL & CPMK Attainment Calculator)'],
    [/^Hal\. (\d+)\/(\d+)$/, 'Page $1/$2']
  ].map(function (p) { return [typeof p[0] === 'string' ? new RegExp(p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : p[0], p[1]]; });

  // istilah baku bahasa Inggris: CPL = PLO (Program Learning Outcome), CPMK = CLO (Course Learning Outcome)
  var TERM = function (s) { return s.replace(/\bSub[\s\-\u2013]*CPMK\b/g, 'Sub-CLO').replace(/\bCPMK\b/g, 'CLO').replace(/\bCPL\b/g, 'PLO'); };
  function tr(s) {
    if (typeof s !== 'string' || !/[A-Za-z]/.test(s)) return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2].replace(/\s+/g, ' ');
    if (Object.prototype.hasOwnProperty.call(DN, core)) return m[1] + TERM(DN[core]) + m[3];
    var o = m[2];
    for (var i = 0; i < P.length; i++) { P[i][0].lastIndex = 0; if (P[i][0].test(o)) { P[i][0].lastIndex = 0; o = o.replace(P[i][0], P[i][1]); } }
    o = TERM(o);
    return o === m[2] ? s : m[1] + o + m[3];
  }
  window.OBE_T = tr;
  var trAny = function (v) { return Array.isArray(v) ? v.map(trAny) : tr(v); };

  /* ---- halaman ---- */
  var SKIP = {SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1};
  function trNode(n) {
    if (n.nodeType === 3) { var p = n.parentNode; if (p && !SKIP[p.nodeName]) { var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; } return; }
    if (n.nodeType !== 1 || SKIP[n.nodeName] && n.nodeName !== 'INPUT') return;
    ['placeholder', 'title'].forEach(function (a) { var v = n.getAttribute && n.getAttribute(a); if (v) { var t = tr(v); if (t !== v) n.setAttribute(a, t); } });
    if (n.nodeName === 'INPUT') return;
    for (var c = n.firstChild; c; c = c.nextSibling) trNode(c);
  }
  function start() {
    document.title = tr(document.title);
    trNode(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') trNode(m.target);
        else if (m.type === 'attributes') trNode(m.target);
        else m.addedNodes.forEach(trNode);
      });
    }).observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title']});
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  /* ---- grafik (Chart.js) ---- */
  if (window.Chart) {
    var C0 = window.Chart;
    window.Chart = class extends C0 {
      constructor(el, cfg) {
        try { if (Array.isArray(cfg.data.labels)) cfg.data.labels = cfg.data.labels.map(function (l) { return Array.isArray(l) ? l.map(tr) : tr(l); }); } catch (e) {}
        try { (cfg.data.datasets || []).forEach(function (d) { if (typeof d.label === 'string') d.label = d.label === 'Mahasiswa' ? 'Student' : d.label.replace(/^Batas tercapai/, 'Threshold').replace(/^Target \(/, 'Target ('), d.label = tr(d.label); }); } catch (e) {}
        super(el, cfg);
      }
    };
  }

  /* ---- PDF (jsPDF) ---- */
  window.OBE_PDF = function (doc) {
    ['text', 'getTextWidth', 'splitTextToSize'].forEach(function (f) { var o = doc[f]; if (o) doc[f] = function () { var a = [].slice.call(arguments); a[0] = trAny(a[0]); return o.apply(doc, a); }; });
    var tl = doc.textWithLink; if (tl) doc.textWithLink = function () { var a = [].slice.call(arguments); a[0] = tr(a[0]); return tl.apply(doc, a); };
    var sp = doc.setProperties; if (sp) doc.setProperties = function (p) { p = Object.assign({}, p); if (p.title) p.title = tr(p.title); if (p.subject) p.subject = tr(p.subject); return sp.call(doc, p); };
    var at = doc.autoTable; if (at) doc.autoTable = function (o) {
      o = Object.assign({}, o);
      var rows = function (r) { return (r || []).map(function (row) { return Array.isArray(row) ? row.map(function (c) { return typeof c === 'string' ? tr(c) : c; }) : row; }); };
      if (o.head) o.head = rows(o.head); if (o.body) o.body = rows(o.body);
      return at.call(doc, o);
    };
    return doc;
  };
})();
