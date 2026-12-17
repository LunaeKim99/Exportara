# Setup, Penyimpanan, dan Deployment

Dokumen ini berisi cara menjalankan proyek dari root repo, mencoba kedua peran, penyimpanan data, sumber data, struktur proyek, dan batas fitur (§14–§16), didahului risiko dan mitigasi (§12) yang relevan untuk deployment.

> Jalankan semua perintah shell di dokumen ini dari **root repo** — folder yang berisi `package.json` dan `package-lock.json` — kecuali langkah `git clone` di §14 yang membuat folder itu.

> Catatan path: path berkas di dokumen ini ditulis relatif terhadap root repo (folder yang berisi `package.json`), kecuali tautan Markdown antar-dokumen.

---

## 12. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| SQLite lokal tidak cocok untuk hosting serverless | Data hilang saat deploy | Gunakan PostgreSQL (`DATABASE_URL`) untuk versi demo publik; uji sebelum submit |
| Filter sektor membuat pencocokan terasa sempit | Skor 0 tidak pernah muncul, precision@3 lemah | Hapus filter, tampilkan alasan, ukur precision@3 sebelum/sesudah |
| TF-IDF sensitif bahasa | Skor deskripsi rendah palsu | Sarankan deskripsi Inggris di kedua sisi; tampilkan keterangan |
| Dataset buyer simulasi disalahartikan sebagai nyata | Kredibilitas | Label "Simulasi/Referensi" di setiap kartu; jelaskan di video |
| Asisten mengarang jawaban | Kredibilitas dan risiko hukum | Retrieval-only, sitasi wajib, `out_of_scope`, tanpa tarif tanpa sumber |
| Ringkasan pasar disalahartikan sebagai nasihat | Pengguna mengambil keputusan salah | Label "ringkasan otomatis", sumber + tanggal, disclaimer |
| Satu profil per akun | Demo terasa terbatas | Dokumentasikan; tampilkan pilihan sektor dengan jelas |
| Ketergantungan AI saat demo | Gagal jaringan | Semua fitur inti deterministik; AI di balik flag |
| Waktu 18 hari | Fitur setengah jadi | Feature freeze 14 Des; matikan lewat flag, jangan hapus alur inti |
| Penawaran ganda/status bentrok | Data tidak konsisten | UUID idempoten, cek versi profil, transisi status di server |

---

## 14. Menjalankan proyek secara lokal

### Persyaratan

- Git
- Node.js 24 atau lebih baru beserta npm. Versi 24.x disarankan.
- Koneksi internet untuk mengunduh dependensi.

SQLite digunakan secara otomatis. PostgreSQL dan Ollama bersifat opsional.

### Instalasi

Untuk menyiapkan salinan baru, jalankan di Git Bash atau terminal:

```bash
git clone https://github.com/LunaeKim99/Exportara.git
cd Exportara
node -v
```

Jika proyek sudah tersedia di komputer, buka folder yang berisi `package.json` dan `package-lock.json`, lalu periksa versi Node.js dengan `node -v`.

Setelah memastikan versi Node.js sesuai, jalankan:

```bash
npm ci
npm run dev
```

Buka alamat yang ditampilkan di terminal, biasanya http://127.0.0.1:3000. Tekan `Ctrl+C` untuk menghentikan server.

Jalankan kembali `npm ci` setelah menarik perubahan yang memperbarui `package-lock.json`.

### Perintah proyek

Jalankan semua perintah dari folder utama repositori.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm test` | Menjalankan tes paket `matching` |
| `npm run build` | Membuat build produksi |
| `npm start` | Menjalankan hasil build secara lokal |

## 15. Mencoba kedua peran

1. Di beranda pilih Masuk lalu Demo UMKM. Untuk mencoba sektor lain, pilih foto sektornya lalu Demo UMKM.
2. Isi Kesiapan & FOB. Pada Pembeli, pilih akun demo Sakura Imports, lalu Ajukan penawaran. Harga, jumlah dan spesifikasi yang dikirim disimpan sebagai salinan saat pengajuan.
3. Di header pilih Demo Buyer. Buka Incoming proposals, pilih Sample requested, tulis catatan, lalu Send response.
4. Kembali melalui Demo UMKM dan buka Penawaran. Buka dokumen untuk melihat spec sheet atau draf proforma invoice. Untuk mengunduh PDF, gunakan Cetak / Simpan PDF dan pilih tujuan Simpan sebagai PDF.

Sesi demo berpasangan per browser dan sektor, terpisah dari akun terdaftar. Demo buyer dapat dibuka langsung melalui halaman masuk. Satu akun memiliki satu profil produk atau brief aktif. Gunakan dua profil browser jika ingin masuk sebagai dua akun sekaligus. Saat revisi, kirim penawaran baru. Histori sebelumnya tetap tersedia sampai akun terkait dihapus.

---

## 16. Penyimpanan, sumber, dan batas fitur

### Penyimpanan

Secara default SQLite menyimpan data di `%LOCALAPPDATA%\EXPORTARA\workspace.sqlite` pada Windows atau `~/EXPORTARA/workspace.sqlite` di Linux. Tabel dibuat otomatis. Menyalin proyek tidak menyalin akun atau pesan. Hentikan server sebelum mencadangkan direktori data.

Untuk PostgreSQL, buat `apps/web/.env.local` (contoh variabel ada di `.env.example`) berisi `DATABASE_URL` dengan koneksi PostgreSQL khusus aplikasi, lalu jalankan ulang server. Akses pembuatan tabel diperlukan saat inisialisasi. Kedua backend memakai skema yang sama. Mengganti koneksi tidak memigrasikan data. Tujuh tabel menyimpan akun dan profil, sesi, penawaran, ruang dan pesan konsultasi, kesepakatan deal, serta ulasan buyer. Spesifikasi dan profil disimpan sebagai JSON. `npm run dev` mendengarkan pada 127.0.0.1, sedangkan `npm start` (produksi) mengikat 0.0.0.0 dan menghormati variabel `PORT` agar dapat diakses dari luar mesin.

### Sumber dan batas fitur

- `data/seed/markets/exports.json` berisi lima tujuan ekspor terbesar untuk delapan kode HS dari UN Comtrade 2024. URL kueri dan tanggal pemeriksaan tercantum per kode. Angka adalah nilai ekspor tahunan Indonesia dalam USD. Data tarif dan persyaratan hukum tiap negara belum disertakan.
- Demo menampilkan 32 profil referensi sintetis, empat per sektor. Data nyata berasal dari pendaftaran mandiri atau CSV kurasi. Tidak ada klaim kemitraan. Hanya akun penerima yang dapat membalas penawaran.
- `data/seed/umkm-directory.json` berisi katalog rujukan publik dari gayengexpo.id (tanpa kontak, alamat, atau foto), diambil 2026-12-01 dan diperiksa 2026-12-11. Entri bukan akun terdaftar dan belum dihubungkan ke aplikasi: profilnya tidak memuat kode HS, harga, kapasitas, atau satuan yang dibutuhkan mesin pencocokan, sehingga menampilkannya sebagai pembeli/pemasok akan menyesatkan. Berkas disimpan untuk alur klaim profil mendatang; jangan menghapusnya tanpa memindahkan data kurasi. Dasar izin pemakaian ulang data situs sumber belum didokumentasikan.
- Isi `data/seed/buyers/profiles.csv` dengan profil bersumber yang boleh digunakan. Gunakan ID sektor dari `data/seed/sectors.json`, kode HS enam digit, satuan kg/pcs/m/L, jumlah minimum bulat, rentang FOB dalam USD, tautan HTTPS, dan tanggal YYYY-MM-DD. Pisahkan sertifikat dengan titik koma. Bila berkas hanya berisi header (belum ada data), aplikasi menampilkan data simulasi yang diberi label jelas sebagai simulasi, bukan data pembeli nyata. Data referensi hanya untuk perbandingan internal.
- Skor kesiapan menghitung proporsi langkah yang dicentang sendiri. Daftar ini merupakan panduan persiapan. Skor pencocokan memakai bobot HS 30, deskripsi 20, kapasitas 20, sertifikasi 20 dan harga 10. Perbandingan satuan berbeda memberi nol poin harga dan kapasitas. Deskripsi menggunakan TF-IDF, sehingga disarankan memakai bahasa Inggris pada kedua sisi.
- Draf pesan dan dokumen menggunakan templat. Panduan lokal mengambil jawaban dari `data/seed/corpus/guide.json`. Opsional, isi `OLLAMA_MODEL` dengan nama model yang sudah dipasang pada Ollama lokal untuk memilih topik ketika lebih dari satu topik cocok. Model tidak menentukan skor. Jawaban yang ditampilkan tetap berasal dari panduan. Target pengembangan: konteks profil + sitasi sumber; lihat [§5.1](technical.md#51-asisten-ekspor-chatbot) dan [§7.3](technical.md#73-kontrak-apiassistant).
- Konsultasi menyimpan ruang dan pesan di database; UI memperbarui tiap ±3 detik dengan polling (tanpa websocket/SSE). Kontak referensi tanpa akun dibalas oleh simulasi berlabel "Simulasi"; kontak dengan akun dibalas manusia. Tidak ada keranjang, checkout, atau pembayaran.
- `npm test` mencakup 10 skenario pencocokan sintetis. Rata-rata precision@3 pada data kecil ini 0,500 dengan satu atau dua kandidat relevan per skenario. Pengukuran ini hanya untuk uji internal.

### Struktur

| Lokasi | Isi |
|---|---|
| `apps/web/src/app` | Beranda, login, rute dashboard dan buyer, API workspace dan panduan |
| `apps/web/src/components` | Formulir, hasil pencocokan, penawaran, dokumen, pasar |
| `apps/web/src/server` | Koneksi database, profil demo dan pembaca CSV |
| `apps/web/src/styles` | Palet biru dan kuning, tata letak responsif, animasi dan cetak |
| `apps/web/public/images` | 13 ilustrasi WebP dan simbol SVG |
| `packages/matching` | Rumus kesiapan, harga, skor lima komponen, evaluasi dan tes |
| `data/seed` | Sektor, panduan, data pasar dan CSV pembeli |
| `docs/design` | Panduan desain landing page V6 |

Versi ini disiapkan untuk pengembangan dan demo lokal. Verifikasi akun dan sertifikasi, pemulihan kata sandi, serta pengoperasian sebagai layanan publik belum termasuk.
