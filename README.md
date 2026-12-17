# EXPORTARA

Exportara adalah ruang kerja ekspor dua peran (UMKM ↔ Buyer) untuk delapan sektor produk fisik UMKM: UMKM menyiapkan produk dan dokumennya, lalu mengirim penawaran ke buyer di dalam aplikasi — tanpa marketplace, keranjang, atau checkout. Beranda dan halaman Tentang tersedia dalam bahasa Indonesia dan Inggris; ruang kerja UMKM berbahasa Indonesia, sedangkan portal buyer berbahasa Inggris.

Aplikasi ini dibangun dengan Next.js, TypeScript, dan Tailwind CSS (monorepo npm workspaces: `apps/web` untuk aplikasi, `packages/matching` untuk mesin pencocokan yang deterministik).

> README ini adalah pintu masuk singkat: ringkasan, cara menjalankan secara lokal, dan indeks dokumentasi. Penjelasan lengkap produk, alur pengguna, teknis, setup, dan roadmap sekarang ada di folder [`docs/`](docs/) — lihat [Dokumentasi](#dokumentasi) di bawah.

## Quick start

Jalankan semua perintah berikut dari **root repo** — folder yang berisi `package.json` dan `package-lock.json` (bukan dari dalam `docs/`).

**Prasyarat:** Git, Node.js 24 atau lebih baru beserta npm, dan koneksi internet untuk mengunduh dependensi. SQLite dipakai otomatis; PostgreSQL dan Ollama bersifat opsional.

```bash
git clone https://github.com/LunaeKim99/Exportara.git
cd Exportara
npm ci
npm run dev
```

Lalu buka alamat yang ditampilkan di terminal, biasanya http://127.0.0.1:3000. Tekan `Ctrl+C` untuk menghentikan server.

**Masuk demo (tanpa mendaftar):**

1. Di beranda pilih **Masuk**, lalu **Demo UMKM** (untuk sektor lain, pilih foto sektornya dulu lalu Demo UMKM).
2. Isi **Kesiapan & FOB**, buka **Pasar**, lalu di **Pembeli** pilih akun demo buyer dan **Ajukan penawaran**.
3. Di header pilih **Demo Buyer**, buka **Incoming proposals**, pilih **Sample requested**, tulis catatan, lalu kirim respons.
4. Kembali melalui Demo UMKM dan buka **Penawaran** untuk melihat status dan catatan buyer berubah.

Pasangan akun demo terpisah per browser dan per sektor, sehingga demo dapat diulang tanpa mencampur data akun terdaftar.

Perintah proyek lainnya — selalu dari root repo:

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm test` | Menjalankan tes paket `matching` |
| `npm run build` | Membuat build produksi |
| `npm start` | Menjalankan hasil build secara lokal |

Detail lengkap, variabel lingkungan (salin `.env.example` ke `.env` bila perlu), dan pilihan database ada di [Setup & Deployment](docs/setup-and-deployment.md).

## Fitur unggulan

Enam modul yang saling terhubung, dengan skor yang selalu deterministik dan dapat dijelaskan per komponen:

- **Asisten ekspor (chatbot)** — panel kontekstual per layar; menjawab dari korpus dan data aplikasi, dan menjawab "di luar panduan" bila tidak ada sumber.
- **Kesiapan & FOB** — kuesioner adaptif per sektor dengan skor dan daftar kekurangan, serta mini-kalkulator FOB USD/unit.
- **Intelijen pasar** — lima tujuan ekspor teratas per kode HS dari data tersimpan, selalu dengan sumber dan tanggal verifikasi.
- **Pencocokan B2B (B2B automatching)** — peringkat 0–100 dari lima komponen (HS, deskripsi TF-IDF, kapasitas vs MOQ, sertifikasi, harga FOB) untuk kedua arah UMKM↔Buyer.
- **Pusat dokumen** — spec sheet dan draf proforma invoice berbahasa Inggris; dokumen yang dilihat buyer adalah snapshot saat penawaran dikirim.
- **Penawaran closed-loop & portal buyer** — pengiriman dan balasan status di dalam aplikasi (termasuk **Konsultasi** chat dan kartu **Setujui Deal** + ulasan buyer), tanpa keranjang, checkout, atau pembayaran.

Fitur pendukung: galeri ekspor publik dan panduan sebagai konten/korpus pengetahuan. Mode gelap dan bilah sisi workspace yang dapat diciutkan juga sudah tersedia.

Prinsip yang menentukan keputusan desain (ringkas):

- **Explain every score** — setiap skor tampil dengan rincian komponen, bobot, dan kekurangannya.
- **Closed-loop, non-marketplace** — status penawaran hidup di dalam aplikasi, bukan tautan keluar.
- **Honest data** — data pasar selalu menampilkan sumber + tanggal; data simulasi diberi label.
- **Rules first, AI second** — `packages/matching` tidak memanggil AI; skor selalu deterministik.
- **Context before generation** — asisten hanya menjawab dari konteks server dan korpus terkurasi.
- **Snapshot on send** — dokumen yang dilihat buyer adalah salinan saat penawaran dikirim.

Penjelasan dan konsekuensi teknisnya ada di [§1.3 Prinsip yang menentukan keputusan desain](docs/product-overview.md#13-prinsip-yang-menentukan-keputusan-desain).

## Alur inti dalam 30 detik

Tidak ada langkah yang melempar pengguna ke situs lain — dari beranda sampai balasan buyer semuanya di dalam aplikasi:

1. **UMKM** masuk/demo, lalu mengisi profil, cek kesiapan, dan hitung FOB ([alur UMKM](docs/user-guide.md#42-alur-umkm-7-langkah)).
2. UMKM melihat **intelijen pasar** untuk memilih negara tujuan berdasarkan kode HS.
3. UMKM membuka **pencocokan buyer**, memeriksa rincian skor lima komponen, lalu menyiapkan dokumen.
4. UMKM mengirim **penawaran** dengan snapshot dokumen; buyer menerimanya di portalnya.
5. **Buyer** (atau Demo Buyer) membuka **Incoming proposals**, memilih status — misalnya **Sample requested** — dan menulis catatan.
6. Status dan catatan itu langsung terlihat di dashboard UMKM, dan alur dapat dilanjutkan dengan chat **Konsultasi** atau penawaran revisi baru.

Peta alur besar (diagram), matriks izin, peta rute, dan transaksi status penawaran ada di [§4 Alur aplikasi](docs/user-guide.md#41-peta-alur-besar) dalam Panduan Pengguna; alur buyer lima langkah ada di [§4.3](docs/user-guide.md#43-alur-buyer-5-langkah).

## Untuk siapa

| Segmen | Kebutuhan utama |
|---|---|
| Pemilik UMKM produk fisik (8 sektor) | Mengisi profil, cek kesiapan, hitung FOB, melihat rekomendasi buyer, mengirim penawaran + spec sheet |
| UMKM pemula ekspor & pendamping | Mengetahui kekurangan sertifikasi/MOQ per pembeli, memantau status penawaran |
| Buyer / importir luar negeri | Mengisi buyer brief, melihat pemasok yang cocok, membalas penawaran masuk |

Rinciannya ada di [§1.2 Target pengguna](docs/product-overview.md#12-target-pengguna).

## Dokumentasi

Isi README lama (16 bagian bernomor) kini tersebar di dokumen-dokumen berikut. Nomor bagian lama tetap dipertahankan sebagai judul di dalam dokumen tujuan, sehingga rujukan seperti "§5.1" atau "§14" tetap dapat ditelusur (lihat kolom "Bagian lama").

| Dokumen | Isi | Bagian lama |
|---|---|---|
| [Gambaran Produk](docs/product-overview.md) | Keputusan final modul, target pengguna, prinsip desain, status implementasi saat ini, dan peta fitur/prioritas | §1–§3 |
| [Panduan Pengguna](docs/user-guide.md) | Alur aplikasi per peran, peta rute, alur asisten, state machine penawaran, spesifikasi fitur dari sisi pengguna (kesiapan, FOB, pasar, dokumen, penawaran & chat, kesepakatan deal, ulasan, mode gelap, bilah sisi), dan arah UI/UX | §4, §5 (kecuali §5.1, §5.5), §8 |
| [Dokumentasi Teknis](docs/technical.md) | Spesifikasi asisten dan mesin pencocokan, rancangan & migrasi data, struktur monorepo, kontrak `/api/workspace`, `/api/chat`, dan `/api/assistant`, keamanan dan i18n | §5.1, §5.5, §6, §7 |
| [Setup & Deployment](docs/setup-and-deployment.md) | Risiko deployment, menjalankan proyek secara lokal (instalasi, perintah, mencoba kedua peran), penyimpanan SQLite/PostgreSQL, sumber & batas fitur, dan struktur folder | §12, §14–§16 |
| [Demo & Roadmap](docs/demo-and-roadmap.md) | Kepatuhan lomba dan bobot kriteria, prioritas kerja tim (P0–P2), saran pengembangan fitur, dan skenario video demo 3–4 menit | §9–§11, §13 |
| [Panduan Desain V6](docs/design/README.md) | Identitas, tipografi, palet, navigasi, dan tata letak beranda & halaman Tentang (dokumen yang sudah ada sebelumnya, tidak berubah) | — |

## Struktur proyek (ringkas)

| Lokasi | Isi |
|---|---|
| `apps/web` | Aplikasi Next.js (App Router): beranda, login, dashboard UMKM, portal buyer, rute API, gaya |
| `packages/matching` | Mesin deterministik murni: kesiapan, FOB, TF-IDF, skor lima komponen, evaluasi & tes |
| `data/seed` | Data seed: sektor, korpus panduan, data pasar, CSV buyer terkurasi |
| `docs` | Dokumentasi di atas; subfolder `docs/design` berisi panduan desain landing page |

Rincian struktur, aturan dependensi antar-paket, dan tabel lokasi lengkap ada di [Dokumentasi Teknis](docs/technical.md#71-struktur-monorepo) dan [§16 Struktur](docs/setup-and-deployment.md#struktur).

## Status dan batasan

- **Status implementasi sekilas:** alur inti, penawaran closed-loop, konsultasi chat, kesepakatan deal, ulasan buyer, portal buyer, dan intelijen pasar sudah berjalan; pencocokan, pusat dokumen, asisten ekspor, dan model data masih sebagian (misalnya belum ada `match_runs`). Tabel baseline lengkapnya ada di [§2 Kondisi implementasi saat ini](docs/product-overview.md#2-kondisi-implementasi-saat-ini).
- **Penyimpanan & data seed:** default SQLite lokal (`%LOCALAPPDATA%\EXPORTARA\workspace.sqlite` di Windows, tabel dibuat otomatis); untuk PostgreSQL salin `.env.example` dan isi `DATABASE_URL` pada `apps/web/.env.local`. Data pasar berasal dari `data/seed/markets/exports.json` (UN Comtrade 2024, dengan URL kueri + tanggal per HS); penjelasannya ada di [§16 Penyimpanan, sumber, dan batas fitur](docs/setup-and-deployment.md#16-penyimpanan-sumber-dan-batas-fitur).
- Versi ini disiapkan untuk **pengembangan dan demo lokal**. Secara default data disimpan di SQLite lokal (`%LOCALAPPDATA%\EXPORTARA\workspace.sqlite` di Windows); untuk demo publik gunakan PostgreSQL lewat `DATABASE_URL` — lihat [Setup & Deployment](docs/setup-and-deployment.md).
- **Bukan marketplace:** tidak ada keranjang, checkout, pembayaran, iklan, atau promosi berbayar. Interaksi buyer–UMKM berjalan lewat chat **Konsultasi**, kesepakatan deal, dan penawaran closed-loop di dalam aplikasi.
- **Bukan penasihat hukum/pajak/bea cukai** dan **bukan scraper:** materi adalah panduan persiapan; data buyer berasal dari pendaftaran mandiri atau CSV terkurasi, dan data simulasi diberi label jelas. AI tidak pernah menentukan skor.
- Satu akun UMKM memiliki satu profil produk aktif; verifikasi email, pemulihan kata sandi, dan pengoperasian sebagai layanan publik belum termasuk.
- **Lisensi:** belum dinyatakan dalam dokumentasi proyek sebelumnya (belum ditentukan) — jangan mengasumsikan lisensi tertentu sampai dinyatakan lain.
