# Dokumentasi Teknis (Technical)

Dokumen ini berisi spesifikasi yang bersifat kontrak dan formula: asisten (§5.1) dan mesin pencocokan (§5.5) yang dipindah dari §5, rancangan data (§6), serta arsitektur dan kontrak API (§7). Alur pengguna dan perilaku layar ada di [Panduan Pengguna](user-guide.md).

> Catatan path: path berkas di dokumen ini ditulis relatif terhadap root repo (folder yang berisi `package.json`), kecuali tautan Markdown antar-dokumen.

---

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
| `docs/*.md` | Dokumentasi terpisah dari README: [gambaran produk](product-overview.md), [panduan pengguna](user-guide.md), [teknis](technical.md), [setup & deployment](setup-and-deployment.md), [demo & roadmap](demo-and-roadmap.md), mulai dari [indeks README](../README.md) |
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
