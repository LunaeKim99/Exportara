# Demo, Roadmap, dan Kepatuhan Lomba

Dokumen ini berisi aturan kepatuhan lomba (§9), prioritas kerja tim dashboard (§10), saran pengembangan fitur (§11), dan skenario video demo (§13). Batasan implementasi saat ini ada di [§2 Kondisi implementasi saat ini](product-overview.md#2-kondisi-implementasi-saat-ini); risiko deployment ada di [§12 Risiko dan mitigasi](setup-and-deployment.md#12-risiko-dan-mitigasi).

> Catatan path: path berkas di dokumen ini ditulis relatif terhadap root repo (folder yang berisi `package.json`), kecuali tautan Markdown antar-dokumen.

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
| P0 — kestabilan demo | Perbaiki gap [§2](product-overview.md#2-kondisi-implementasi-saat-ini) yang memengaruhi alur: validasi, empty/error state, polling status, konsistensi data | Demo 4 menit berjalan dua kali tanpa error |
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

## 13. Skenario video demo (3–4 menit)

1. **0:00–0:25 — Masalah.** Kutipan singkat wawancara UMKM: tidak tahu siap ekspor, takut salah harga FOB, bingung mencari pembeli.
2. **0:25–1:05 — Kesiapan, FOB, dan asisten.** Pilih sektor kopi atau furnitur, tunjukkan syarat khusus sektor, skor, kekurangan, lalu hitung FOB. Buka asisten dan tanyakan "apa yang kurang?"; tunjukkan sumber jawabannya.
3. **1:05–1:35 — Pasar.** Buka HS, tunjukkan lima tujuan teratas, sumber, tanggal, dan ringkasan otomatis.
4. **1:35–2:20 — Pencocokan.** Tiga buyer teratas, buka rincian 5 komponen, jelaskan satu kekurangan yang menurunkan skor; tunjukkan kandidat lintas sektor dengan alasan.
5. **2:20–3:00 — Dokumen dan penawaran.** Buka spec sheet & proforma, kirim ke buyer di dalam aplikasi.
6. **3:00–3:40 — Buyer merespons.** Ganti ke Demo Buyer, buka incoming proposals, pilih Request sample, tulis catatan; kembali ke UMKM dan tunjukkan status berubah.
7. **3:40–4:00 — Bukti & dampak.** Tampilkan precision@3 pada 10 kasus uji beserta batasannya, lalu tutup dengan dampak untuk SDG 8.
