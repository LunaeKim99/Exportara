# Panduan Pengguna (User Guide)

Panduan ini menjelaskan halaman, alur per peran, dan perilaku fitur dari sudut pengguna: apa yang dilihat dan dilakukan UMKM dan buyer, termasuk asisten, konsultasi chat, kesepakatan deal, ulasan buyer, mode gelap, dokumen, dan pasar. Rumus pencocokan dan kontrak API ada di [Dokumentasi Teknis](technical.md); cara menjalankan proyek ada di [Setup & Deployment](setup-and-deployment.md).

> Catatan path: path berkas di dokumen ini ditulis relatif terhadap root repo (folder yang berisi `package.json`), kecuali tautan Markdown antar-dokumen.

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
| 3 | `/dashboard/pasar` | Cari/saring kode HS, negara, kelompok; urutkan; buka rincian | Ambil data pasar tersimpan + sumber | Kartu pasar, tabel 5 tujuan, tanggal | "Negara mana yang cocok untuk HS ini?" |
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

> Dua subbagian spesifikasi sengaja dipindah ke [Dokumentasi Teknis](technical.md) karena sifatnya kontrak/formula: [§5.1 Asisten ekspor](technical.md#51-asisten-ekspor-chatbot) dan [§5.5 Pencocokan B2B](technical.md#55-pencocokan-b2b-b2b-automatching). Nomor subbagian lain tetap seperti aslinya.

### 5.2 Cek kesiapan adaptif

**Struktur pertanyaan:** 6 butir universal (dokumen usaha & pajak, kode HS, kapasitas, FOB, kemasan ekspor, label Inggris) + 2–3 butir khusus sektor (F&B: izin edar, halal, nutrition facts; kopi/rempah: phytosanitary, kadar air/grade; furnitur: SVLK, ISPM-15, kubikasi; tekstil: komposisi serat, care label, bebas pewarna Azo; kriya: kemasan drop-test, uji logam berat; kosmetik: notifikasi BPOM, MSDS, CPKB/INCI; laut: sertifikat kesehatan ikan, HACCP/GMP; lainnya: hanya universal).

**Rumus:** `skor = 100 × (jumlah centang / jumlah pertanyaan sektor)`. Daftar kekurangan = pertanyaan yang belum dicentang, urut sesuai daftar.

**Aturan:** centang disimpan sebagai daftar pertanyaan (bukan indeks), sehingga mengganti sektor akan menghapus centang yang tidak relevan. Skor adalah **self-assessment**, bukan audit — label ini harus tetap terlihat.

**Pengembangan yang disarankan (lihat [§11](demo-and-roadmap.md#11-saran-pengembangan-fitur)):** skor per aspek dan "3 perbaikan berikutnya" dengan dampak estimasi ke skor pencocokan.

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

- Cari produk/kode HS/negara tujuan, saring menurut kelompok produk dan negara tujuan, dan urutkan menurut nilai lima tujuan, tujuan teratas, nama, atau kode HS. Semua angka berasal dari `exports.json`; tidak ada statistik tambahan yang dikarang.
- Kartu per kode HS menampilkan total nilai lima tujuan (format `id-ID`), tujuan teratas beserta bagiannya, batang visual lima tujuan, dan "indeks nilai" relatif terhadap total terbesar di dataset (0–100, dilabeli di UI sebagai perbandingan dataset, bukan prediksi permintaan).
- Rincian per kartu (dapat diperluas dengan tombol `aria-expanded`) menampilkan tabel lima tujuan beserta nilai dan bagiannya, plus sumber UN Comtrade dan tanggal pemeriksaan. Kartu dengan kode HS profil ditandai "Kode profilmu" dan terbuka secara default.
- Jembatan aksi: "Pakai untuk profil" menuju `/dashboard/kesiapan?sector=…` (pengelompokan editorial dari label produk ke sektor, hanya untuk saringan) dan "Lihat pembeli terkait" menuju `/dashboard/pembeli`. Bagian kebutuhan pembeli menurut negara tetap ditampilkan di bawah kartu.
- Keadaan kosong menampilkan pesan dan tombol "Atur ulang saringan".
- Tandai jika HS profil berbeda dari HS yang ditampilkan.
- Ringkasan otomatis dari data tersimpan, misalnya: "Lima tujuan teratas mencakup X% dari nilai yang ditampilkan; tujuan terbesar adalah Y."
- Ringkasan harus bisa dilacak ke angka asalnya. Jika memakai model, model hanya memparafrasekan angka yang sudah ada.

**Batas:** tarif dan syarat hukum per negara **belum** disertakan. Jangan tampilkan sebagai fakta. Tabel `tariff_data` dan `market_requirements` baru diisi setelah sumbernya diverifikasi.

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
