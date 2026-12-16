# Gambaran Produk (Product Overview)

Exportara adalah ruang kerja ekspor dua peran (UMKM ↔ Buyer) untuk delapan sektor produk fisik UMKM. Enam modul saling terhubung: **asisten ekspor (chatbot)**, **kesiapan & FOB**, **intelijen pasar (market intelligence)**, **pencocokan B2B (B2B automatching)**, **pusat dokumen**, dan **penawaran closed-loop** dengan portal buyer.

Aplikasi ini dibangun dengan Next.js, TypeScript, dan Tailwind CSS. Beranda dan halaman Tentang tersedia dalam bahasa Indonesia dan Inggris. Ruang kerja UMKM menggunakan bahasa Indonesia, sedangkan portal pembeli menggunakan bahasa Inggris.

> Dokumen-dokumen di folder `docs/` ini adalah **acuan produk dan alur kerja** untuk tim yang mengembangkan aplikasi/dashboard utama. Dokumen ini menjelaskan apa yang dibangun dan bagaimana alurnya; cara menjalankan proyek, sumber data, dan batasannya ada di [Setup & Deployment](setup-and-deployment.md) dan [Demo & Roadmap](demo-and-roadmap.md).

> Catatan path: path berkas di dokumen ini ditulis relatif terhadap root repo (folder yang berisi `package.json`), kecuali tautan Markdown antar-dokumen.

---

## 1. Ringkasan produk

### 1.1 Keputusan final

| Modul | Pengguna utama | Keluaran | Peran dalam alur |
|---|---|---|---|
| **Asisten ekspor (chatbot)** | UMKM & buyer | Jawaban bersumber + langkah berikutnya | Menjelaskan, bukan menggantikan navigasi |
| **Kesiapan & FOB** | UMKM | Skor kesiapan, daftar kekurangan, FOB USD/unit | Menentukan apakah produk siap dan berapa harga dasarnya |
| **Intelijen pasar (market intelligence)** | UMKM | HS, lima tujuan teratas, nilai ekspor, sumber + tanggal | Membantu memilih negara tujuan |
| **Pencocokan B2B (B2B automatching)** | UMKM & buyer | Peringkat 0–100 dengan rincian lima komponen | Menemukan pasangan dagang yang relevan |
| **Pusat dokumen** | UMKM | Spec sheet, draf proforma invoice, snapshot penawaran | Menyiapkan dokumen sebelum mengirim |
| **Penawaran & portal buyer** | UMKM & buyer | Status penawaran dan balasan buyer | Menutup alur sampai ada respons |

Fitur pendukung: **galeri ekspor** sebagai konten publik dan **panduan** sebagai korpus pengetahuan. Keduanya tidak boleh mengganggu alur inti.

Yang **tidak** dibangun:

- **Bukan marketplace.** Tidak ada keranjang, checkout, pembayaran, iklan, atau promosi berbayar.
- **Bukan penasihat hukum/pajak/bea cukai.** Semua materi adalah panduan persiapan, bukan jaminan kepatuhan.
- **Bukan scraper.** Data buyer berasal dari pendaftaran mandiri atau CSV terkurasi; tidak ada klaim kemitraan resmi tanpa izin.
- **Bukan chatbot umum.** Asisten hanya menjawab dari korpus, profil, dan data yang tersedia di aplikasi.
- **Bukan AI penentu skor.** Skor selalu deterministik; AI tidak mengubah peringkat, status, atau keputusan pengguna.

### 1.2 Target pengguna

| Segmen | Kebutuhan utama |
|---|---|
| Pemilik UMKM produk fisik (8 sektor) | Mengisi profil, cek kesiapan, hitung FOB, melihat rekomendasi buyer, mengirim penawaran + spec sheet |
| UMKM pemula ekspor & pendamping | Mengetahui kekurangan sertifikasi/MOQ per pembeli, memantau status penawaran |
| Buyer / importir luar negeri | Mengisi buyer brief, melihat pemasok yang cocok, membalas penawaran masuk |

### 1.3 Prinsip yang menentukan keputusan desain

| Prinsip | Konsekuensi teknis |
|---|---|
| **Explain every score** | Setiap skor wajib punya rincian per komponen, bobot, dan daftar kekurangan. Jangan tampilkan angka tanpa alasan. |
| **Closed-loop, non-marketplace** | Status penawaran hidup di dalam tabel `offers`/`proposals`, bukan tautan keluar. |
| **Honest data** | Setiap data pasar menampilkan sumber + tanggal verifikasi. Data simulasi diberi label "Simulasi/Referensi". |
| **Rules first, AI second** | `packages/matching` tidak boleh memanggil AI. AI tidak pernah mengubah skor. |
| **Context before generation** | Asisten hanya menjawab dari konteks server dan korpus terkurasi. Jika tidak ada dasar, jawab "di luar panduan". |
| **Snapshot on send** | Dokumen dan data yang dilihat buyer adalah salinan saat penawaran dikirim, bukan profil terkini. |

---

## 2. Kondisi implementasi saat ini

Tabel ini adalah **baseline** yang harus diketahui tim dashboard sebelum menambah fitur. Legenda: ✅ sudah jalan, 🟡 sebagian, ⬜ belum ada.

| Area | Status | Yang sudah ada | Kesenjangan terhadap konsep final |
|---|---|---|---|
| Login 2 peran + Demo 1-klik | ✅ | Pilih peran UMKM/Buyer, toggle ID\|EN, register/login email+password, Demo UMKM & Demo Buyer per sektor | Belum ada verifikasi email, lupa kata sandi, rate limit login |
| Profil produk 8 sektor | ✅ | Satu profil aktif per akun: sektor, HS 6 digit, satuan kg/pcs/m/L, kapasitas, rentang harga FOB, sertifikasi, pelabuhan, deskripsi | Satu akun = satu produk; belum multi-produk/katalog |
| Cek kesiapan adaptif | ✅ | 6 pertanyaan universal + 2–3 pertanyaan khusus sektor, skor proporsi, daftar kekurangan | Belum ada skor per aspek, prioritas perbaikan, atau simpan riwayat skor |
| Mini-kalkulator FOB | ✅ | Form: HPP, kemasan, biaya kirim, jumlah, margin, kurs → FOB USD/unit | Belum ada simulasi CIF/ongkir internasional, kurs live, atau perbandingan skenario |
| Pencocokan 5 komponen | 🟡 | Rumus & bobot sesuai konsep, TF-IDF, rincian poin, sertifikat kurang, perbandingan baris, kandidat lintas sektor dengan badge sektor berbeda | Belum ada riwayat `match_runs`; dataset referensi masih simulasi |
| Penawaran closed-loop | ✅ | Kirim penawaran + snapshot spesifikasi, status, catatan buyer, polling 10 detik | Belum ada notifikasi/email, thread negosiasi, lampiran file nyata |
| Konsultasi (chat) | ✅ | Ruang chat buyer ↔ UMKM, polling 3 detik, penanda belum dibaca, balasan simulasi berlabel untuk kontak referensi tanpa akun | Belum ada notifikasi/email, lampiran, atau websocket |
| Pusat dokumen | 🟡 | Spec sheet & draf proforma invoice berbahasa Inggris, cetak → Simpan PDF | Belum ada PDF server-side, nomor dokumen, arsip dokumen, atau checklist kelengkapan |
| Portal buyer | ✅ | Buyer brief, rekomendasi pemasok, incoming proposals, samples, akun | Belum ada brief tersimpan ganda, filter lanjutan, atau riwayat pencarian |
| Intelijen pasar | ✅ | 8 kode HS × 5 tujuan terbesar, nilai ekspor 2024, sumber & tanggal | Belum ada ringkasan otomatis, tarif, atau syarat per negara |
| Asisten ekspor (chatbot) | 🟡 | Korpus terkurasi, jawaban "di luar panduan", rate limit, Ollama opsional untuk memilih topik | Belum memakai konteks profil, belum ada kutipan sumber per jawaban, belum ada log `ai_requests` |
| Galeri ekspor | ✅ | 9 aktivitas ekspor ID/EN sebagai konten publik | Tidak ada di dokumen konsep; pertahankan sebagai pendukung narasi, bukan fitur inti |
| Model data | 🟡 | 7 tabel: `accounts`, `sessions`, `offers`, `chat_rooms`, `chat_messages`, `deals`, `reviews`; profil & snapshot disimpan sebagai JSON | Target konsep 14 tabel; `readiness_scores`, `match_runs`, `eval_runs`, `market_requirements`, `tariff_data`, `generated_documents` belum ada |

### 2.1 Keputusan arsitektur yang perlu dikonfirmasi tim

1. **Filter sektor pada pencocokan sudah dihapus.** Sebelumnya kandidat difilter `x.profile.sector === p.sector`, sehingga skor 0 karena HS berbeda tidak pernah tampil. Sekarang seluruh dataset diperingkatkan dan kandidat lintas sektor diberi badge "sektor berbeda"; skor dan alasan komponen yang menyaring. Precision@3 perlu diukur ulang setelah perubahan ini.
2. **Asisten tidak boleh menjadi chatbot umum.** Ia harus menerima konteks dari server (profil, skor, HS, buyer terpilih) dan mengembalikan sumber. Jika tidak ada sumber, jawab "di luar panduan".
3. **Data pasar tidak boleh ditambah tanpa sumber.** Ringkasan otomatis hanya boleh memparafrasekan angka yang sudah tersimpan. Tarif dan syarat negara baru ditampilkan setelah `tariff_data`/`market_requirements` diisi dari sumber resmi.
4. **Dokumen bukan jaminan kepatuhan.** Checklist dokumen, jika ditambahkan, adalah panduan persiapan. Jangan menulis "lolos bea cukai" atau "dijamin diterima".

---

## 3. Peta fitur dan prioritas

Prioritas mengikuti kebutuhan demo: **A wajib demo**, **B penting untuk diferensiasi**, **C opsional/pendukung**.

| # | Modul | Prioritas | Ringkasan perilaku | Kriteria diterima |
|---|---|---|---|---|
| 1 | Login 2 peran + Demo | A | Tanpa SSO, tanpa admin UI. Demo membuat pasangan akun UMKM & Buyer per browser per sektor | Dua peran tidak bisa saling melihat data di luar lingkupnya; demo bisa diulang tanpa data ganda |
| 2 | Kesiapan & FOB | A | Kuesioner adaptif, skor, kekurangan berurutan, kalkulator FOB | Skor berubah saat centang berubah; FOB menolak input tidak valid |
| 3 | Pencocokan B2B | A | Peringkat 0–100, rincian 5 komponen, kekurangan, alasan | Setiap angka total = jumlah poin komponen; satuan berbeda → poin kapasitas & harga 0 dan diberi keterangan |
| 4 | Pusat dokumen & kirim penawaran | A | Spec sheet + PI bahasa Inggris, snapshot saat kirim | Dokumen yang dilihat buyer identik dengan saat dikirim |
| 5 | Portal buyer & respon | B | Brief, rekomendasi pemasok, incoming proposals, balasan status | Buyer hanya bisa membalas penawaran miliknya; status langsung terlihat UMKM |
| 6 | Intelijen pasar | B | Data tersimpan + sumber + tanggal + ringkasan otomatis | Tidak ada angka tanpa sumber; ringkasan bisa dilacak ke data |
| 7 | Asisten ekspor (chatbot) | B | Menjawab pertanyaan berdasarkan konteks layar dan korpus, dengan sumber | Menjawab "di luar panduan" jika tidak ada dasar; tidak menentukan skor |
| 8 | Galeri ekspor | C | 9 aktivitas ekspor ID/EN | Konten publik, bukan fitur transaksi |

**Catatan prioritas:** asisten berada di B, bukan A, karena alur inti harus tetap berjalan tanpa AI. Jika tim ingin menjadikannya headline demo, naikkan ke A hanya setelah konteks dan sitasi benar-benar bekerja.
