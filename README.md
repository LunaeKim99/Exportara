# EXPORTARA

Exportara adalah ruang kerja ekspor dua peran (UMKM ↔ Buyer) untuk delapan sektor produk fisik UMKM. Enam modul saling terhubung: **asisten ekspor (chatbot)**, **kesiapan & FOB**, **intelijen pasar (market intelligence)**, **pencocokan B2B (B2B automatching)**, **pusat dokumen**, dan **penawaran closed-loop** dengan portal buyer.

Aplikasi ini dibangun dengan Next.js, TypeScript, dan Tailwind CSS. Beranda dan halaman Tentang tersedia dalam bahasa Indonesia dan Inggris. Ruang kerja UMKM menggunakan bahasa Indonesia, sedangkan portal pembeli menggunakan bahasa Inggris.

> Dokumen ini adalah **acuan produk dan alur kerja** untuk tim yang mengembangkan aplikasi/dashboard utama. Bagian 1–13 menjelaskan apa yang dibangun dan bagaimana alurnya; bagian 14–16 berisi cara menjalankan proyek, sumber data, dan batasannya.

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

---

## 4. Alur aplikasi

### 4.1 Peta alur besar

```mermaid
flowchart TD
  A[Beranda] --> B{Pilih peran}
  B -->|UMKM| C[Login / Demo UMKM]
  B -->|Buyer| D[Login / Demo Buyer]

  C --> E[Profil & Kesiapan]
  E --> F[Hitung FOB]
  F --> G[Intelijen Pasar]
  G --> H[Pencocokan B2B]
  H --> I[Pilih buyer]
  I --> J[Dokumen & snapshot]
  J --> K[Kirim penawaran]
  K --> L[(proposals)]
  L --> M[Buyer: Incoming proposals]
  M --> N{Respon}
  N -->|Sample| O[Sample requested]
  N -->|Revisi| P[Revision requested]
  N -->|Tolak| Q[Declined]
  O --> R[UMKM pantau status]
  P --> R
  Q --> R

  D --> S[Buyer brief]
  S --> T[Pemasok direkomendasikan]
  T --> M

  E -.-> U[Asisten ekspor]
  G -.-> U
  H -.-> U
  J -.-> U
  U -.-> E
  U -.-> H
```

Garis putus-putus berarti **asisten adalah panel lintas layar**, bukan langkah terpisah. Pengguna tidak perlu keluar dari layar yang sedang dikerjakan.

Inti nilai yang harus terlihat dalam demo: **tidak ada satu pun langkah yang melempar pengguna ke situs lain.**

### 4.2 Alur UMKM (7 langkah)

| # | Layar | Yang dilakukan pengguna | Proses server | Hasil | Asisten yang relevan |
|---|---|---|---|---|---|
| 1 | `/login` | Pilih UMKM, masuk atau klik Demo UMKM | Buat sesi 7 hari, cookie httpOnly | Sesi aktif | — |
| 2 | `/dashboard/kesiapan` | Pilih sektor, isi profil, centang kesiapan, hitung FOB | Validasi profil, hitung skor dan FOB | Profil, skor, kekurangan, FOB USD/unit | "Apa yang kurang?" dan "Kenapa FOB saya segini?" |
| 3 | `/dashboard/pasar` | Pilih kode HS, lihat tujuan teratas | Ambil data pasar tersimpan + sumber | Daftar negara, nilai ekspor, tanggal | "Negara mana yang cocok untuk HS ini?" |
| 4 | `/dashboard/pembeli` | Lihat peringkat buyer, buka rincian 5 komponen | Skor seluruh kandidat, jelaskan komponen | Daftar buyer terurut + alasan | "Kenapa skor buyer ini rendah?" |
| 5 | `/dashboard/dokumen` | Pilih buyer, periksa spec sheet & draf PI, cetak | Buat snapshot profil, render dokumen | Dokumen siap | "Dokumen apa yang perlu saya siapkan?" |
| 6 | `/dashboard/penawaran` | Kirim penawaran, pantau status | Validasi kepemilikan & versi, simpan snapshot | Penawaran berstatus `Sent` | "Apa langkah setelah mengirim penawaran?" |
| 7 | `/dashboard/penawaran` | Lihat balasan buyer | Polling status | Status dan catatan buyer | "Apa arti status ini?" |

Halaman `/dashboard` (Ringkasan) menampilkan profil, gauge kesiapan, kekurangan, jumlah penawaran, dan pintasan ke langkah berikutnya. Panduan singkat muncul di Ringkasan dan Pasar.

### 4.3 Alur Buyer (5 langkah)

| # | Layar | Yang dilakukan pembeli | Proses server | Hasil | Asisten yang relevan |
|---|---|---|---|---|---|
| 1 | `/login?role=buyer` | Masuk atau Demo Buyer | Sesi portal berbahasa Inggris | Sesi aktif | — |
| 2 | `/buyer/brief` | Isi sektor, HS, deskripsi, MOQ, target harga, sertifikasi wajib, negara | Validasi dan simpan brief | Buyer brief | "Bagaimana menulis brief yang baik?" |
| 3 | `/buyer/suppliers` | Lihat pemasok terurut skor, rincian komponen, kekurangan | Skor seluruh pemasok | Daftar pemasok + alasan | "Kenapa pemasok ini cocok?" |
| 4 | `/buyer/proposals` | Tinjau penawaran masuk + dokumen, pilih status, tulis catatan | Validasi kepemilikan, transisi status | Status terkirim ke UMKM | "Apa perbedaan sample dan revisi?" |
| 5 | `/buyer/samples` | Tindak lanjuti penawaran berstatus sample | Filter status | Daftar sampel | "Apa langkah setelah sampel?" |
| — | `/buyer/account` | Ringkasan akun, ubah brief, hapus akun | — | — | — |

### 4.4 Alur asisten ekspor (chatbot)

Asisten adalah **panel kontekstual**, bukan halaman chat kosong. Ia muncul di Ringkasan, Kesiapan, Pasar, Pembeli, dan Dokumen. Pertanyaan yang disarankan berubah sesuai layar.

| Pemicu | Konteks yang dibaca server | Sumber jawaban | Keluaran | Batas |
|---|---|---|---|---|
| "Apa langkah berikutnya?" | Profil, skor, penawaran | Panduan + aturan alur | Jawaban + CTA | Tidak mengubah status |
| "Apa yang kurang?" | Sektor, checklist | Panduan + persyaratan sektor | Daftar kekurangan + sumber | Label self-assessment |
| "Negara mana yang cocok?" | HS, data pasar | `exports.json` | Tujuan teratas + sumber/tanggal | Tanpa klaim tarif |
| "Kenapa skor rendah?" | Buyer terpilih, rincian komponen | Mesin pencocokan | Alasan + saran perbaikan | Skor tetap deterministik |
| "Dokumen apa lagi?" | Sektor, tujuan, dokumen | Panduan + checklist | Daftar dokumen + sumber | Bukan jaminan hukum |

**Urutan teknis:**

1. Klien mengirim pertanyaan dan nama layar.
2. Server memvalidasi sesi dan rate limit per akun (3 detik).
3. Server menyusun konteks dari data sesi: profil, skor, HS, buyer terpilih, data pasar, dan status dokumen. **Jangan percaya konteks yang dikirim klien.**
4. Server mengambil 3 entri paling relevan dari korpus panduan, data pasar, dan penjelasan pencocokan.
5. Jika tidak ada yang relevan, kembalikan `out_of_scope` dan jawaban "di luar panduan".
6. Jika model tersedia, model hanya **merangkai ulang** teks yang sudah diambil. Jika tidak, kembalikan jawaban ekstraktif.
7. Kembalikan `answer`, `sources[]`, dan `suggestedAction?`.
8. Catat `ai_requests` tanpa data pribadi sensitif.

**Guardrail:** asisten tidak boleh mengubah skor, mengirim penawaran, mengubah status, atau memberi jaminan hukum. API key/model hanya di server.

### 4.5 Alur data antar modul

| Sumber data | Dipakai oleh | Data yang mengalir | Aturan |
|---|---|---|---|
| Profil UMKM | Kesiapan, pencocokan, dokumen, asisten | Sektor, HS, kapasitas, harga, sertifikasi, pelabuhan | Satu profil aktif per akun |
| Skor kesiapan | Ringkasan, pencocokan, asisten | Skor, daftar kekurangan | Self-assessment, bukan audit |
| Data pasar | Pasar, asisten | HS, tujuan, nilai ekspor, sumber, tanggal | Tidak ada angka tanpa sumber |
| Mesin pencocokan | Daftar buyer/pemasok, penawaran | Skor total, poin komponen, alasan | Deterministik, bisa diaudit |
| Dokumen | Penawaran | Spec sheet, PI, snapshot | Snapshot tidak berubah setelah dikirim |
| Penawaran | Kedua dashboard | Status, catatan, timestamp | Transisi hanya di server |

### 4.6 Status penawaran (state machine)

```mermaid
stateDiagram-v2
  [*] --> Sent: UMKM mengirim
  Sent --> Reviewed: Buyer membuka/menandai
  Sent --> SampleRequested: Buyer minta sampel
  Sent --> RevisionRequested: Buyer minta revisi (catatan wajib)
  Sent --> Declined: Buyer menolak
  Reviewed --> SampleRequested
  Reviewed --> RevisionRequested
  Reviewed --> Declined
  SampleRequested --> [*]
  RevisionRequested --> [*]: UMKM mengirim penawaran baru
  Declined --> [*]
```

Aturan transisi yang harus dijaga di server:

- Hanya **buyer penerima** (`offer.buyer === me.id`) yang boleh membalas.
- Balasan hanya diterima saat status `Sent` atau `Reviewed`; status final tidak bisa diubah lagi.
- `Revision requested` **wajib** disertai catatan; `Declined` dianjurkan bercatatan.
- Proposal bersifat **snapshot**: perubahan profil setelah pengiriman tidak mengubah dokumen yang dilihat buyer.
- Revisi dibuat sebagai **penawaran baru**, histori lama tetap ada sampai akun dihapus.

### 4.7 Matriks izin

| Aksi | UMKM pemilik | Buyer penerima | Akun lain |
|---|---|---|---|
| Lihat profil sendiri | ✅ | ✅ | — |
| Ubah profil/brief | ✅ | ✅ | ❌ |
| Lihat daftar penawaran sendiri | ✅ (terkirim) | ✅ (masuk) | ❌ |
| Kirim penawaran | ✅ | ❌ | ❌ |
| Balas penawaran | ❌ | ✅ | ❌ |
| Hapus akun | ✅ (dengan kata sandi) | ✅ (dengan kata sandi) | — |

### 4.8 Peta rute

| Rute | Peran | Isi |
|---|---|---|
| `/` | publik | Beranda, langkah ekspor, sektor, FAQ |
| `/tentang` | publik | Filosofi logo & produk |
| `/galeri`, `/galeri/[slug]` | publik | 9 aktivitas ekspor (ID/EN) |
| `/panduan` | publik | Panduan ekspor dari korpus |
| `/login` | publik | Pilih peran, ID\|EN, daftar/masuk, demo |
| `/dashboard` | UMKM | Ringkasan + panel asisten |
| `/dashboard/kesiapan` | UMKM | Profil + kesiapan + FOB + panel asisten |
| `/dashboard/pembeli` | UMKM | Pencocokan buyer + panel asisten |
| `/dashboard/penawaran` | UMKM | Penawaran terkirim |
| `/dashboard/dokumen` | UMKM | Spec sheet & proforma + panel asisten |
| `/dashboard/pasar` | UMKM | Intelijen pasar + panduan + panel asisten |
| `/buyer` | Buyer | Overview |
| `/buyer/brief` | Buyer | Kriteria kebutuhan |
| `/buyer/suppliers` | Buyer | Rekomendasi pemasok |
| `/buyer/proposals` | Buyer | Incoming proposals |
| `/buyer/samples` | Buyer | Sample requested |
| `/buyer/account` | Buyer | Akun |
| `/dashboard/chat`, `/buyer/chat` | UMKM & Buyer | Ruang konsultasi (chat) dengan polling |
| `GET/POST /api/workspace` | semua | Satu endpoint untuk baca state & semua aksi tulis |
| `GET/POST /api/chat` | sesi aktif | Daftar ruang, isi ruang, buat ruang konsultasi, kirim pesan |
| `POST /api/assistant` | sesi aktif | Tanya jawab kontekstual + sumber |

Navigasi harus **selalu mencerminkan peran**. Jika akun UMKM membuka `/buyer/*` (atau sebaliknya), arahkan ke tujuan yang benar, jangan tampilkan data lintas peran.

### 4.9 Alur demo pasangan (untuk juri)

1. Beranda → pilih foto sektor → **Demo UMKM**.
2. Isi Kesiapan & FOB → buka asisten, tanyakan "apa yang kurang?" → buka **Pasar**, tunjukkan tujuan teratas dan sumbernya.
3. Buka **Pembeli** → pilih akun demo buyer → buka rincian 5 komponen → **Ajukan penawaran**.
4. Header → **Demo Buyer** → **Incoming proposals** → pilih **Sample requested** → tulis catatan → kirim.
5. Header → **Demo UMKM** → **Penawaran** → status dan catatan sudah berubah.
6. Buka **Dokumen** → **Cetak / Simpan PDF** → simpan sebagai PDF.

Pasangan demo terpisah per browser dan per sektor, sehingga demo bisa diulang tanpa mencampur data pengguna nyata.

### 4.10 Fallback yang wajib diuji

| Kondisi | Perilaku yang benar |
|---|---|
| Model AI tidak tersedia | Asisten mengembalikan jawaban ekstraktif dari korpus; alur inti tetap berjalan |
| Data pasar untuk HS tidak ada | Tampilkan "data belum tersedia"; jangan mengarang angka |
| Tidak ada buyer yang cocok | Tampilkan skor rendah + alasan; jangan sembunyikan kandidat |
| Profil belum lengkap | Arahkan ke Kesiapan; jangan izinkan penawaran |
| Sesi kedaluwarsa | Kembalikan 401 dan arahkan ke login |
| Penawaran ganda | Idempotensi berdasarkan `id`; jangan buat duplikat |
| Status final dibalas lagi | Tolak dengan pesan yang jelas |

---

## 5. Spesifikasi fitur unggulan

### 5.1 Asisten ekspor (chatbot)

**Tujuan:** membantu pengguna memahami data dan langkah berikutnya, bukan menjawab semua topik.

**Input:** `question`, `screen` (nama layar), dan `selectedId?` (buyer/produk). Server menyusun konteks dari sesi; klien tidak boleh mengirim profil palsu.

**Korpus:** `data/seed/corpus/guide.json` dengan minimal field `id`, `title`, `keywords`, `answer`, `source`, `checked`. Untuk data pasar, sumbernya `data/seed/markets/exports.json`. Untuk pencocokan, sumbernya rincian komponen dari `packages/matching`.

**Output yang disarankan:**

```json
{
  "answer": "Skor rendah karena sertifikat SVLK belum ada.",
  "sources": [
    { "id": "guide-certification", "title": "Sertifikasi ekspor", "checked": "2026-12-01" }
  ],
  "suggestedAction": { "label": "Buka Kesiapan", "href": "/dashboard/kesiapan" },
  "scope": "guide"
}
```

`scope` bernilai `guide`, `market`, `matching`, atau `out_of_scope`.

**Aturan jawaban:**

- Setiap jawaban faktual harus punya minimal satu sumber.
- Jika sumber tidak ada, jawab "di luar panduan" dan tawarkan topik yang tersedia.
- Jangan mengarang nomor HS, tarif, persyaratan negara, atau nama buyer.
- Jangan menyebut skor sebagai "AI score"; skor berasal dari mesin deterministik.
- Jangan memberi jaminan hukum, pajak, atau bea cukai.

**UI:** panel samping di desktop, bottom sheet di mobile. Tampilkan 3 pertanyaan cepat sesuai layar, jawaban, dan daftar sumber yang bisa dibuka. Jangan membuat halaman chat penuh yang terpisah dari konteks.

### 5.2 Cek kesiapan adaptif

**Struktur pertanyaan:** 6 butir universal (dokumen usaha & pajak, kode HS, kapasitas, FOB, kemasan ekspor, label Inggris) + 2–3 butir khusus sektor (F&B: izin edar, halal, nutrition facts; kopi/rempah: phytosanitary, kadar air/grade; furnitur: SVLK, ISPM-15, kubikasi; tekstil: komposisi serat, care label, bebas pewarna Azo; kriya: kemasan drop-test, uji logam berat; kosmetik: notifikasi BPOM, MSDS, CPKB/INCI; laut: sertifikat kesehatan ikan, HACCP/GMP; lainnya: hanya universal).

**Rumus:** `skor = 100 × (jumlah centang / jumlah pertanyaan sektor)`. Daftar kekurangan = pertanyaan yang belum dicentang, urut sesuai daftar.

**Aturan:** centang disimpan sebagai daftar pertanyaan (bukan indeks), sehingga mengganti sektor akan menghapus centang yang tidak relevan. Skor adalah **self-assessment**, bukan audit — label ini harus tetap terlihat.

**Pengembangan yang disarankan (lihat §11):** skor per aspek dan "3 perbaikan berikutnya" dengan dampak estimasi ke skor pencocokan.

### 5.3 Mini-kalkulator FOB

Input: HPP per unit, biaya kemasan per unit, total biaya kirim/dokumen, jumlah unit, margin (%), kurs USD.

```
FOB USD/unit = (HPP + kemasan + biayaKirim / jumlah) / (1 − margin/100) / kurs
```

Aturan validasi: HPP > 0, jumlah bulat > 0, margin 0–99%, kurs > 0; jika gagal kembalikan `null` dan tampilkan alasan. Hasil dibulatkan ke atas 2 desimal.

Contoh: HPP 20.000, kemasan 2.000, kirim 1.500.000, jumlah 100, margin 15%, kurs 16.000 → `(20.000 + 2.000 + 15.000) / 0,85 / 16.000 = 2,72 USD/unit`.

**Batas:** FOB di sini estimasi harga satuan, belum termasuk biaya pelabuhan, freight internasional, asuransi, atau bea masuk negara tujuan.

### 5.4 Intelijen pasar (market intelligence)

Data tersimpan per kode HS: tahun, deskripsi, lima negara tujuan teratas beserta nilai ekspor (USD), URL kueri, dan tanggal pemeriksaan.

**Tampilan wajib:**

- Pilih HS; tampilkan sumber + tanggal.
- Tandai jika HS profil berbeda dari HS yang ditampilkan.
- Ringkasan otomatis dari data tersimpan, misalnya: "Lima tujuan teratas mencakup X% dari nilai yang ditampilkan; tujuan terbesar adalah Y."
- Ringkasan harus bisa dilacak ke angka asalnya. Jika memakai model, model hanya memparafrasekan angka yang sudah ada.

**Batas:** tarif dan syarat hukum per negara **belum** disertakan. Jangan tampilkan sebagai fakta. Tabel `tariff_data` dan `market_requirements` baru diisi setelah sumbernya diverifikasi.

### 5.5 Pencocokan B2B (B2B automatching)

`skor = 100 × Σ (wᵢ × sᵢ)`, bobot `[30, 20, 20, 20, 10]`.

| Komponen | sᵢ | Bobot |
|---|---|---|
| Kode HS | 1,0 jika 6 digit sama; 0,6 jika 4 digit sama; 0 jika tidak | 30 |
| Deskripsi | Cosine similarity TF-IDF. IDF memakai satu korpus bersama agar kedua arah simetris | 20 |
| Kapasitas vs MOQ | 1,0 jika kapasitas ≥ MOQ; turun proporsional; 0 jika satuan berbeda | 20 |
| Sertifikasi | (sertifikat wajib dimiliki) / (sertifikat yang diminta), sertifikat wajib ikut dihitung | 20 |
| Harga FOB | 1,0 jika rentang bersinggungan; turun sesuai jarak selisih; 0 jika satuan berbeda | 10 |

**Aturan final:**

- **Jangan filter sektor.** Peringkatkan seluruh kandidat; sektor berbeda boleh muncul dengan skor dan alasan.
- **Dua arah:** UMKM→buyer dan buyer→pemasok memakai mesin yang sama.
- **Setiap angka bisa dijumlahkan** dari poin komponen; tampilkan `poin / bobot` per baris.
- Tampilkan sertifikat yang kurang, baris perbandingan (HS, kapasitas, harga), dan alasan komponen bernilai 0.
- Beri label sumber kandidat: akun terdaftar, akun demo, atau dataset referensi.
- Ukur **precision@3** sebelum dan sesudah perubahan filter.

**Batas yang harus dijelaskan:** TF-IDF sensitif bahasa, jadi deskripsi disarankan berbahasa Inggris pada kedua sisi; tidak ada sinonim/stemming; satuan berbeda tidak dikonversi; kesamaan sektor tidak menambah skor.

### 5.6 Pusat dokumen

Dua keluaran dari data profil atau snapshot:

| Dokumen | Isi wajib |
|---|---|
| Product specification sheet | Nama perusahaan, produk, sektor, kode HS, deskripsi Inggris, asal & pelabuhan, kapasitas/bulan, satuan, harga FOB, sertifikasi |
| Proforma invoice (draft) | Nomor draft, tanggal, pengirim & penerima, baris barang, jumlah, harga satuan, total, syarat pengiriman FOB, masa berlaku, catatan "draft, bukan faktur final" |

Keduanya dicetak lewat CSS cetak (`Cetak / Simpan PDF`). **Jangan** mengklaim PDF terverifikasi; ini dokumen kerja. Snapshot penawaran harus dipakai saat buyer membuka dokumen, bukan profil terkini.

**Pengembangan berikutnya (B):** checklist kelengkapan dokumen per sektor dan negara tujuan, dengan status "dimiliki/belum", sumber aturan, dan disclaimer. Ini panduan persiapan, bukan jaminan lolos bea cukai.

### 5.7 Penawaran dan portal buyer

Payload penawaran: `id` (UUID idempoten), `seller`, `buyer`, `snapshot` profil (tanpa daftar centang), `quantity`, `message` (≤1500 karakter), `status="Sent"`, `feedback`, `created`.

Validasi server: pengirim harus UMKM dengan profil; penerima harus buyer dengan profil; keduanya harus lolos pemeriksaan versi profil (`version`/`updated`) untuk mencegah penawaran dari data usang; id yang sama tidak boleh membuat duplikat.

**Tampilan UMKM:** tanggal, 8 karakter pertama ID, badge status berbahasa Indonesia, nama buyer, produk · jumlah · total USD, pesan, catatan buyer, buka dokumen, dan tautan "Ajukan penawaran baru" jika status revisi.

**Tampilan Buyer:** nama pemasok, rincian produk, pesan, dokumen yang bisa dibuka, form balasan (status + catatan), dan pencegahan balasan ganda pada status final.

**Konsultasi (chat).** Tidak ada keranjang atau checkout: buyer hanya melihat katalog lalu menekan **Konsultasi** untuk membuka ruang chat dengan pemasok. Ruang unik per pasangan buyer–supplier; hanya peserta ruang yang bisa membaca atau menulis; pesan dibatasi 1000 karakter dan dirender sebagai teks (tanpa HTML). UI memperbarui lewat polling ±3 detik dengan pembersihan saat unmount. Kontak yang punya akun membalas sebagai manusia; kontak referensi tanpa akun dibalas oleh simulasi yang selalu diberi label "Simulasi" di pesan dan ruang. Alur penawaran resmi tetap tersedia di samping chat.

### 5.8 Galeri ekspor (fitur tambahan)

Sembilan aktivitas (sortasi kopi, batik, pengemasan keramik, pengiriman laut, sampel pangan, foto furnitur, kemasan botol, katalog motif, paket sampel) dalam ID/EN. Fungsinya membangun kepercayaan dan menjelaskan konteks ekspor; jangan tambah fitur transaksi di sini.

### 5.9 Kesepakatan deal, ulasan buyer dan mode gelap

**Tanpa keranjang atau checkout.** Pembeli tetap berurusan dengan pemasok lewat chat Konsultasi yang sudah ada. Tidak ada kode cart, checkout, atau pesanan.

**Kesepakatan.** Di ruang chat tersedia kartu kesepakatan dengan tombol **Setujui Deal** untuk kedua peserta. Persetujuan pertama membuat baris `deals` (status `pending`); status menjadi `agreed` ketika pembeli dan pemasok sama-sama setuju. Tabel `deals(room, buyer, supplier, status, buyer_agreed, supplier_agreed, created, updated)` dibuat otomatis dan idempoten. Menyetujui dua kali tidak mengubah apa pun.

**Ulasan.** Setelah status `agreed`, **hanya buyer** di ruang itu yang dapat mengirim satu ulasan (rating bilangan bulat 1–5, teks maksimal 1000 karakter) per deal. Ulasan disimpan di `reviews(deal, room, buyer, supplier, counterpart, rating, body, created)` dengan `deal` unik. Supplier mendapat 403, deal yang belum disetujui atau ulasan ganda mendapat 409. Ringkasan rata-rata dan jumlah ulasan per pemasok ikut dikirim pada `GET /api/workspace` (`ratings[]`) dan ditampilkan di katalog pemasok buyer.

**Simulasi yang jujur.** Kontak referensi tanpa akun tidak bisa menekan tombol. Bila pihak yang punya akun setuju, pihak referensi menyetujui otomatis setelah ±2 detik; pesan yang disisipkan ditandai `simulated='1'` dan berlabel "(simulasi)", sama seperti balasan chat simulasi yang sudah ada.

**Mode gelap.** Tema terang tetap menjadi default. `tokens.css` memuat blok `html.dark` yang menimpa variabel semantik yang sama (kertas, permukaan, teks, garis, aksen), bukan warna terpisah per komponen. Skrip inline kecil di `<head>` root layout menerapkan tema tersimpan sebelum paint (anti-FOUC, dibungkus `try/catch`, `suppressHydrationWarning` hanya pada `<html>`). Tombol tema (ikon Matahari/Bulan, keduanya dirender dan dipilih CSS) muncul di header workspace kedua peran, halaman masuk, dan navigasi publik; pilihan disimpan di `localStorage.theme` dan `color-scheme` ikut berubah agar kontrol bawaan browser menyesuaikan.

### 5.10 Bilah sisi yang dapat diciutkan dan ring skor

**Bilah sisi.** Rail workspace kedua peran kini berwarna navy (`--rail-bg`/`--rail-bg-deep`/`--on-rail` di `tokens.css`, tetap gelap di kedua tema) dengan item aktif kuning, mengikuti shell upstream. Tombol **Ciutkan/Collapse** (`<button aria-expanded>`) mengubah rail desktop menjadi rel ikon 76px: label tetap dapat diakses lewat `aria-label`/`title` pada tautan, jumlah penawaran menjadi badge di sudut ikon, dan konten utama melebar. Pilihan disimpan di `localStorage.exportara-rail` dan diterapkan sebelum paint lewat `data-rail` pada `<html>` di skrip yang sama dengan tema, dengan render pertama selalu terentang agar tidak ada mismatch hidrasi. Di layar ≤900px rail tetap menjadi bar horizontal dengan label yang dapat digulir dan tombol ciutkan disembunyikan (tidak ada overflow horizontal di 390px).

**Ring skor.** Komponen ring lingkaran memakai kelas `.score-ring` (bukan `.ring`) karena utilitas `ring` Tailwind menambahkan `box-shadow` persegi 1px yang menggambar kotak di sekeliling setiap SVG lingkaran — terlihat di Ringkasan UMKM, kartu Kesiapan & FOB, dan skor pemasok buyer. Jari-jari diberi ruang 1px agar stroke tidak menempel ke tepi viewport SVG, label tengah memakai `pointer-events: none`, dan laras ujung (linecap) menjadi `butt` pada nilai 0 agar tidak menggambar titik. Aturan lama `.workspace header` kini dibatasi ke `.ws-head` agar header dalam bagian formulir dan chat tidak lagi terlukis navy dan terpotong. Baris kartu Ringkasan kini sama tinggi, dan irisan donut FOB memakai token `--fob-*` yang terbaca di mode gelap.

---

## 6. Rancangan data

### 6.1 Target konsep (14 tabel)

| Kelompok | Tabel | Kegunaan |
|---|---|---|
| Pengguna & peran | `users` (role: umkm\|buyer), `umkm_profil`, `buyer_briefs` | Autentikasi, profil 8 sektor, kriteria buyer |
| Kesiapan | `sectors`, `requirements`, `readiness_answers`, `readiness_scores` | Master sektor, syarat universal + khusus, jawaban, skor per waktu |
| Pembeli & pencocokan | `buyer_profil`, `match_runs`, `match_results` | Dataset buyer, riwayat pencocokan, rincian 5 komponen |
| Penawaran | `proposals` | Penawaran, snapshot, status, feedback |
| Pasar, dokumen, AI | `market_trade_data`, `tariff_data`, `market_requirements`, `generated_documents`, `test_cases`, `eval_runs`, `ai_requests` | Data bersumber, dokumen tersimpan, kasus uji, hasil evaluasi, log AI |

### 6.2 Implementasi sekarang dan jalur migrasi

Saat ini ada 7 tabel: `accounts` (id, name, role, email, password, scope, profile JSON, updated), `sessions` (token, account, expiry), `offers` (id, seller, buyer, payload JSON), `chat_rooms`, `chat_messages`, `deals` (kesepakatan per ruang chat) dan `reviews` (satu ulasan buyer per deal).

Rekomendasi bertahap, jangan migrasi semua sekaligus:

1. **Tetap JSON** untuk profil & penawaran selama masih satu produk per akun. Ini cukup untuk demo dan mengurangi risiko.
2. **Tambahkan `match_runs`/`match_results`** saat butuh riwayat dan audit skor; ini juga bahan `eval_runs`.
3. **Tambahkan `readiness_scores`** saat butuh grafik perkembangan skor.
4. **Pisahkan `proposals`** dari JSON hanya jika butuh query lintas status, filter, atau unread count yang efisien.
5. **`market_requirements` + `tariff_data`** baru diisi setelah sumbernya diverifikasi; tabel kosong dengan UI kosong lebih baik daripada data tanpa sumber.
6. **`ai_requests`** diisi saat asisten mulai mencatat pertanyaan, sumber, model, dan latensi. Jangan simpan pertanyaan mentah yang mengandung data pribadi.

### 6.3 Aturan data seed

- Sektor: ID stabil (`food`, `agriculture`, `furniture`, `textiles`, `crafts`, `personal-care`, `seafood`, `other`).
- HS: tepat 6 digit; satuan hanya `kg`, `pcs`, `m`, `L`; kapasitas bilangan bulat > 0; harga FOB > 0 dan `maxPrice ≥ price`.
- CSV buyer: `name, sector, product, description, hs, unit, volume, price, maxPrice, country, certifications, source, checked`. `source` wajib HTTPS, `checked` format `YYYY-MM-DD`, sertifikat dipisah titik koma. Baris tidak valid harus **gagal jelas**, bukan dilewati diam-diam.
- Data simulasi wajib berlabel simulasi di UI, termasuk di kartu hasil pencocokan.

### 6.4 Kontrak korpus dan asisten

**`guide.json` minimal:**

```json
{
  "id": "fob",
  "title": "Harga FOB",
  "keywords": ["fob", "harga", "margin", "kurs"],
  "answer": "FOB adalah harga sampai barang dimuat di pelabuhan asal...",
  "source": "Panduan internal EXPORTARA",
  "checked": "2026-12-01"
}
```

**Respons `/api/assistant`:** `{ answer, sources[], suggestedAction?, scope }`. `sources` minimal berisi `id`, `title`, dan `checked`; tambahkan `url` jika sumber eksternal. Jangan mengembalikan HTML mentah dari model.

---

## 7. Arsitektur dan kontrak API

### 7.1 Struktur monorepo

| Lokasi | Isi |
|---|---|
| `apps/web` | Next.js App Router, komponen, rute API, gaya |
| `packages/matching` | TypeScript murni: kesiapan, FOB, TF-IDF, 5 komponen, precision@3 |
| `data/seed` | Sektor, korpus panduan, data pasar, CSV buyer |
| `docs/design` | Panduan desain landing page |
| `data/seed/buyers/profiles.csv` | Dataset buyer terkurasi |
| `data/seed/umkm-directory.json` | Katalog rujukan UMKM publik (gayengexpo.id); belum dipakai aplikasi, disimpan untuk alur klaim profil mendatang |

Aturan dependensi: `packages/matching` tidak boleh mengimpor React, database, atau API. `apps/web` tidak boleh menduplikasi rumus skor.

### 7.2 Kontrak `/api/workspace`

Satu endpoint, `GET` untuk state, `POST` dengan `action`.

| Action | Peran | Input kunci | Efek |
|---|---|---|---|
| `demo` | publik | `role`, `sector?` | Membuat/mengambil pasangan akun demo per browser+sektor, lalu login |
| `register` | publik | `role`, `email`, `password`, `name` | Membuat akun `scope=live` |
| `login` | publik | `role`, `email`, `password` | Sesi 7 hari; peran harus cocok |
| `logout` | sesi | — | Hapus sesi |
| `profile` | sesi | `version`, `profile` | Update profil dengan cek versi (optimistic lock) |
| `offer` | UMKM | `buyer`, `quantity`, `message`, `version`, `buyerVersion`, `id` | Membuat penawaran snapshot |
| `reply` | Buyer | `id`, `status`, `feedback` | Mengubah status penawaran miliknya |
| `erase` | sesi live | `password` | Hapus akun + sesi + penawaran terkait |

Semua respons error memakai `{ error }` dengan status 4xx/5xx. Jangan bocorkan detail internal. `GET` memakai `Cache-Control: private, no-store`.

### 7.3 Kontrak `/api/assistant`

| Aspek | Aturan |
|---|---|
| Metode | `POST` |
| Input | `{ question, screen, selectedId? }` |
| Konteks | Disusun server dari sesi; input klien tidak dipercaya |
| Rate limit | 3 detik per akun |
| Output | `{ answer, sources[], suggestedAction?, scope }` |
| Fallback | Tanpa model → jawaban ekstraktif; tanpa sumber → `out_of_scope` |
| Logging | `ai_requests`: akun, scope, jumlah sumber, model, latensi, timestamp |
| Larangan | Tidak mengubah skor/status, tidak mengirim penawaran, tidak memberi jaminan hukum |

### 7.4 Keamanan dan i18n

- Cookie `session` httpOnly, `sameSite=lax`, `secure` di HTTPS, umur 7 hari; token disimpan sebagai hash.
- Kata sandi: scrypt dengan salt per akun; perbandingan `timingSafeEqual`.
- Pemeriksaan kepemilikan di server, bukan hanya menyembunyikan tombol di UI.
- Tolak `POST` non-JSON dan `sec-fetch-site: cross-site`.
- Data pribadi minimal: tanpa NIK, NPWP, KTP, atau kontak buyer asli.
- Bahasa: beranda/Tentang ID+EN, ruang kerja UMKM ID, portal buyer EN. `document.documentElement.lang` harus ikut berubah.
- API key/model AI hanya di server; jangan pernah dikirim ke klien.

---

## 8. Arah UI/UX

- **Karakter:** tenang, editorial, tanpa iklan. Latar kerja warm stone paper (`#FAF9F5`, `#F3F4EF`), navy `#16324F` untuk teks/identitas, aksen kuning `#FFC16B`.
- **Catatan konsistensi:** dokumen konsep menyebut primary teal `#0F766E` + amber `#D97706`. Implementasi saat ini memakai navy/kuning. **Pilih satu** — rekomendasi: pertahankan palet kode saat ini agar landing, login, dan dashboard tidak pecah, lalu perbarui dokumen konsep.
- **Tipografi:** Plus Jakarta Sans untuk UI, Newsreader untuk judul pengantar, `tabular-nums` untuk skor dan harga.
- **Komponen kunci:** kartu login 2 peran, kartu skor 5 komponen, badge status (Terkirim/Ditinjau/Sampel diminta/Revisi diminta/Ditolak), gauge kesiapan SVG, donut FOB, badge sumber data.
- **Panel asisten:** samping di desktop, bottom sheet di mobile; 3 pertanyaan cepat sesuai layar; sumber ditampilkan di bawah jawaban; tombol tutup jelas. Jangan membuat halaman chat penuh.
- **Kartu pasar:** angka utama, sumber, tanggal, dan label "ringkasan otomatis" jika memakai ringkasan.
- **Pencocokan lintas sektor:** beri badge "sektor berbeda" dan jelaskan komponen yang bernilai 0; jangan sembunyikan kandidat.
- **Mobile-first 360 px:** dock 5 item (Siap & FOB · Cocok · Penawaran · Dokumen · Pasar/Menu). Tab aktif harus otomatis terlihat (`scrollIntoView`). Asisten dibuka dari tombol "Tanya", bukan item dock.
- **State wajib:** skeleton/memuat, kosong (belum ada profil, belum ada penawaran, belum ada buyer), error dengan tombol muat ulang, dan konfirmasi untuk aksi destruktif.
- **Aksesibilitas:** fokus terlihat, label form eksplisit, status penawaran tidak hanya dibedakan warna, dialog bisa ditutup dengan Escape.

---

## 9. Aturan non-fungsional dan kepatuhan lomba

| Kriteria | Bobot | Cara dipenuhi |
|---|---|---|
| Fungsionalitas & kinerja | 30% | Alur inti + closed-loop berjalan tanpa AI; responsif di 360 px |
| Tema & solusi (SDG 8) | 25% | Kesiapan 8 sektor, pencegahan salah hitung FOB, fasilitasi matching B2B |
| UI/UX & visual | 25% | Antarmuka buatan sendiri, login 2 peran, kartu skor, grafik SVG |
| Video demo | 20% | 3–4 menit: masalah → UMKM kirim → buyer balas → precision@3 |
| Kepatuhan karya (G.1–G.7) | wajib | Karya baru, monorepo, tanpa promosi/transaksi, API key di server |

Tambahan: tanpa scraping, tanpa klaim kemitraan, tidak ada data pribadi sensitif, dan semua angka pasar mencantumkan sumber + tanggal. Klaim AI harus sesuai kemampuan: sebut **asisten kontekstual**, bukan "AI yang menentukan skor".

---

## 10. Prioritas kerja untuk tim dashboard

### 10.1 Urutan yang disarankan

| Fase | Fokus | Definisi selesai |
|---|---|---|
| P0 — kestabilan demo | Perbaiki gap §2 yang memengaruhi alur: validasi, empty/error state, polling status, konsistensi data | Demo 4 menit berjalan dua kali tanpa error |
| P0 — kualitas penjelasan | Rincian komponen, sertifikat kurang, perbandingan, label sumber data, hapus filter sektor | Juri bisa menanyakan "kenapa skor 72?" dan dijawab dari layar |
| P1 — asisten kontekstual | Konteks dari sesi, 3 sumber teratas, sitasi, `out_of_scope`, log `ai_requests` | Asisten bisa menjawab "apa yang kurang?" dengan sumber dan tanpa mengubah skor |
| P1 — pasar | Ringkasan otomatis dari data tersimpan + sumber/tanggal | Setiap angka dan ringkasan bisa dilacak |
| P1 — bukti evaluasi | 10 kasus uji tertulis + `eval_runs` + tampilan precision@3 | Angka bisa direproduksi dengan `npm test` |
| P1 — dokumen | Nomor dokumen, tanggal, snapshot konsisten, cek cetak A4 | PDF terlihat rapi di viewer juri |
| P2 — fitur B/C | Checklist kelengkapan dokumen, RFQ parser, notifikasi | Bisa dimatikan tanpa merusak alur |

### 10.2 Checklist kualitas sebelum submit

- [ ] Dua peran tidak bisa saling membuka rute/data.
- [ ] Semua aksi tulis punya validasi server dan pesan error yang bisa ditindaklanjuti.
- [ ] Tidak ada skor tanpa rincian; tidak ada data pasar tanpa sumber/tanggal.
- [ ] Asisten menampilkan sumber dan menjawab "di luar panduan" jika tidak ada dasar.
- [x] Pencocokan tidak memfilter sektor; alasan komponen 0 terlihat.
- [ ] State kosong, memuat, dan gagal sudah diperiksa di 360 px dan desktop.
- [ ] Snapshot penawaran tidak berubah saat profil diedit.
- [ ] `npm test` dan `npm run build` lulus.
- [ ] Teks Inggris pada dokumen dan portal buyer sudah diperiksa.
- [ ] Tidak ada kunci API di klien atau repositori.

---

## 11. Saran pengembangan fitur

Diurutkan berdasarkan dampak ke penilaian lomba dibanding usaha. Hanya yang memperkuat alur inti yang diusulkan lebih dulu.

### Cepat dan berdampak (disarankan sebelum submit)

1. **Penanda penawaran belum dibaca + notifikasi dalam aplikasi.** Hitung `unread` per peran, tampilkan badge di tab dan header. Dampak besar untuk cerita closed-loop, usaha kecil.
2. **"Apa yang harus saya perbaiki?" pada kartu pencocokan.** Untuk setiap buyer, tampilkan 3 aksi dengan estimasi kenaikan poin (mis. "lengkapi SVLK → +20"). Memperkuat prinsip explain every score dan langsung membantu UMKM.
3. **Perbandingan 2–3 pembeli berdampingan.** Tabel HS, MOQ, sertifikat, harga, dan selisih poin. Membantu keputusan dan mudah didemokan.
4. **Laporan kesiapan 1 halaman (PDF).** Ringkasan skor, kekurangan, FOB, dan rekomendasi; berguna sebagai dokumen pendamping UMKM.
5. **Konversi satuan atau peringatan eksplisit.** Minimal jelaskan bahwa skor kapasitas/harga menjadi 0 karena satuan berbeda, dengan saran menyamakan satuan. Jika waktu cukup, sediakan konversi kg↔ton dan pcs↔lusin/karton.
6. **Validasi & impor CSV dengan laporan baris gagal.** Menjaga "honest data" dan memudahkan kurasi 30–40 profil buyer.
7. **Halaman evaluasi precision@3 internal.** Tampilkan 10 kasus uji, kandidat relevan, hasil 3 teratas, dan rata-rata. Juri dapat memverifikasi klaim.
8. **Sitasi sumber pada asisten.** Tampilkan sumber di bawah jawaban dan tautan ke topik terkait. Ini yang membedakan asisten kontekstual dari chatbot biasa.
9. **Ringkasan pasar otomatis.** Ringkasan deterministik dari data tersimpan; model hanya memparafrasekan. Tampilkan label "ringkasan otomatis".

### Menengah (setelah alur inti stabil)

10. **Thread negosiasi pada penawaran.** Ganti satu balasan dengan percakapan berurutan (buyer ↔ UMKM) agar terasa seperti B2B nyata; status tetap ringkas.
11. **Pelacakan sampel.** Status `diminta → dikirim → diterima` dengan tanggal dan nomor resi manual (tanpa integrasi kurir).
12. **Pengurai RFQ.** Buyer menempel teks permintaan → brief terisi otomatis (HS, MOQ, sertifikat, target harga) dengan konfirmasi pengguna; fallback tanpa AI.
13. **Benchmark harga ekspor.** Bandingkan FOB pengguna dengan nilai ekspor per kg dari data HS (dengan disclaimer jelas bahwa nilai agregat ≠ harga satuan).
14. **Brief tersimpan ganda & pencarian tersimpan.** Buyer bisa menyimpan beberapa kriteria dan mendapat daftar pemasok baru yang cocok.
15. **Estimasi CIF dan kurs.** Tambah freight, asuransi, dan kurs manual/live; tampilkan sebagai estimasi terpisah dari FOB.
16. **Skor kelengkapan brief buyer.** Mendorong brief berkualitas agar pencocokan lebih akurat.
17. **Checklist kelengkapan dokumen per sektor/tujuan.** Status dimiliki/belum, sumber aturan, disclaimer. Panduan persiapan, bukan jaminan.

### Pasca-lomba (arsitektur lebih besar)

18. **Multi-produk per akun UMKM** (katalog), dengan pemilihan produk saat matching dan pengiriman penawaran.
19. **Verifikasi legalitas via API resmi** (OSS/NIB, BPOM, karantina) — butuh kemitraan dan kepatuhan data.
20. **Dataset buyer terverifikasi melalui kemitraan dagang** dan pencocokan kolaboratif dari riwayat interaksi.
21. **Ruang negosiasi multi-tahap + logistik**, serta akun tim (beberapa pengguna per usaha) dengan peran staf.

Yang **tidak** disarankan untuk ditambah sekarang: pembayaran/checkout, iklan, scraping, admin UI berat, atau fitur AI yang ikut menentukan skor. Semuanya bertentangan dengan posisi produk dan aturan lomba.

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

## 13. Skenario video demo (3–4 menit)

1. **0:00–0:25 — Masalah.** Kutipan singkat wawancara UMKM: tidak tahu siap ekspor, takut salah harga FOB, bingung mencari pembeli.
2. **0:25–1:05 — Kesiapan, FOB, dan asisten.** Pilih sektor kopi atau furnitur, tunjukkan syarat khusus sektor, skor, kekurangan, lalu hitung FOB. Buka asisten dan tanyakan "apa yang kurang?"; tunjukkan sumber jawabannya.
3. **1:05–1:35 — Pasar.** Buka HS, tunjukkan lima tujuan teratas, sumber, tanggal, dan ringkasan otomatis.
4. **1:35–2:20 — Pencocokan.** Tiga buyer teratas, buka rincian 5 komponen, jelaskan satu kekurangan yang menurunkan skor; tunjukkan kandidat lintas sektor dengan alasan.
5. **2:20–3:00 — Dokumen dan penawaran.** Buka spec sheet & proforma, kirim ke buyer di dalam aplikasi.
6. **3:00–3:40 — Buyer merespons.** Ganti ke Demo Buyer, buka incoming proposals, pilih Request sample, tulis catatan; kembali ke UMKM dan tunjukkan status berubah.
7. **3:40–4:00 — Bukti & dampak.** Tampilkan precision@3 pada 10 kasus uji beserta batasannya, lalu tutup dengan dampak untuk SDG 8.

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
- Draf pesan dan dokumen menggunakan templat. Panduan lokal mengambil jawaban dari `data/seed/corpus/guide.json`. Opsional, isi `OLLAMA_MODEL` dengan nama model yang sudah dipasang pada Ollama lokal untuk memilih topik ketika lebih dari satu topik cocok. Model tidak menentukan skor. Jawaban yang ditampilkan tetap berasal dari panduan. Target pengembangan: konteks profil + sitasi sumber; lihat §5.1 dan §7.3.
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
