# Fourward

**Aplikasi web pencarian inspirasi nail art berdasarkan preferensi dan anggaran, dengan fitur eksplorasi konsep visual AI.**

Fourward membantu pengguna memilih referensi desain yang lebih terarah sebelum berkonsultasi dengan nail artist. Pengguna dapat menjelajahi katalog, menyimpan favorit, dan mencoba simulasi booking melalui browser tanpa menginstal aplikasi.

**[Buka aplikasi Fourward](https://fourward-nails.pages.dev)**

Proyek mata kuliah **Kecerdasan Artifisial untuk Bisnis**, Program Studi Sistem Informasi, **UPH Kampus Medan**.

## Masalah dan solusi

Referensi nail art sering tersebar di berbagai media sosial. Pengguna perlu membandingkan warna, gaya, bentuk kuku, dan harga secara manual sebelum menemukan desain yang sesuai. Ide desain juga perlu dijelaskan kembali kepada nail artist.

Fourward menggabungkan pemilihan preferensi, pencarian referensi, penyimpanan favorit, dan eksplorasi visual dalam satu alur. Katalog membantu mempersempit pilihan, sedangkan AI concept membantu mengeksplorasi ide visual yang belum tersedia dalam katalog. Manfaat terhadap waktu konsultasi dan kepuasan pelanggan masih memerlukan pengukuran bersama mitra salon.

## Fitur utama

| Fitur | Fungsi |
| --- | --- |
| **Find my style** | Mencocokkan referensi berdasarkan warna, gaya, bentuk kuku, dan batas budget. |
| **Collection** | Menampilkan 57 referensi nail art dengan filter warna, gaya, motif, dan urutan harga. |
| **Pilihan warna** | Menyediakan 48 warna bernama, opsi Multi-color, serta input HEX untuk warna custom. |
| **Favorites** | Menyimpan desain pilihan agar dapat dibuka kembali dalam sesi browser yang sama. |
| **Simulasi booking** | Menyimpan pilihan desain, nickname opsional, tanggal, dan waktu sebagai demonstrasi alur reservasi. |
| **AI concept** | Mengeksplorasi desain kuku pada dua foto template tangan, dengan pilihan Oval atau Square dalam area kuku asli. |
| **Penyimpanan sesi** | Menyinkronkan preferensi, favorit, dan simulasi booking ke Cloudflare D1 berdasarkan sesi pengunjung. |

Pencocokan katalog menggunakan aturan preferensi dan budget; fitur ini tidak diklaim sebagai model rekomendasi yang dilatih. Jika tidak ada kecocokan persis, aplikasi menjelaskan pilihan sebagai alternatif. Harga pada katalog merupakan referensi konsultasi. Simulasi booking belum terhubung ke operasional salon atau pembayaran.

## Alur penggunaan

1. Buka **Find my style**, lalu pilih warna, gaya, bentuk kuku, dan budget.
2. Tampilkan rekomendasi dan periksa penjelasan kecocokan atau alternatifnya.
3. Buka detail desain, lalu simpan pilihan ke **Favorites**.
4. Coba simulasi booking untuk melihat kelanjutan alur pemilihan desain.
5. Gunakan **AI concept** untuk eksplorasi visual tambahan dan periksa hasilnya sebelum dijadikan referensi konsultasi.

## Teknologi dan arsitektur

| Komponen | Teknologi |
| --- | --- |
| Antarmuka | HTML, CSS, JavaScript |
| Hosting web | Cloudflare Pages |
| API | Cloudflare Pages Worker |
| Database | Cloudflare D1 dengan skema SQL |
| Pengeditan konsep AI | FLUX.2 Klein 4B melalui Cloudflare Workers AI |
| Pemeriksaan visual otomatis | Llama 3.2 11B Vision Instruct melalui Cloudflare Workers AI |
| Build dan pengujian | Node.js 24, Node Test Runner, dan SQLite |

```mermaid
flowchart TD
    A[Pengguna melalui browser] --> B[Antarmuka Fourward]
    B --> C[Pencocokan katalog berdasarkan aturan]
    B <--> D[API pada Cloudflare Pages Worker]
    D <--> E[Cloudflare D1]
    D <--> F[Workers AI untuk edit gambar dan review]
    F --> G[Penggabungan area kuku di browser]
    G --> D
    D --> H[Konsep yang lolos pemeriksaan atau pesan kegagalan]
```

### Proses AI concept

1. API memvalidasi preferensi, template, catatan, dan batas pemakaian, lalu mencatat permintaan pada D1.
2. Model gambar mengolah foto referensi berdasarkan pilihan pengguna.
3. Browser menggabungkan hasil pada mask kuku. Piksel di luar mask dipertahankan dari foto asli.
4. Hasil gabungan dikirim untuk pemeriksaan vision. Aplikasi menampilkan hasil setelah pemeriksaan diterima dan hash gambar sesuai; kegagalan ditampilkan sebagai pesan kegagalan.

Model gambar yang digunakan adalah editor berbasis foto referensi, bukan endpoint inpainting dengan input mask native. Tim menggunakan model pralatih, tanpa pelatihan model dari nol atau implementasi RAG.

## Database dan sesi pengguna

| Tabel | Isi utama |
| --- | --- |
| `visitor_sessions` | Hash identitas sesi, preferensi, favorit, simulasi booking, serta waktu pembuatan dan pembaruan. |
| `image_requests` | Identitas permintaan, sesi, waktu, status proses, alasan kegagalan, dan kode penyedia bila tersedia. |

Cookie sesi menggunakan `HttpOnly`, `Secure`, dan `SameSite=Lax`. Setiap permintaan data dibatasi pada sesi yang sesuai. Browser atau perangkat berbeda memperoleh sesi berbeda. Browser storage berfungsi sebagai cache atau fallback sementara; antarmuka menampilkan status sinkronisasi database.

Tombol sesi baru menghapus data sesi tersebut dan mengganti cookie. Aplikasi tidak mengumpulkan email, password, nomor telepon, atau pembayaran. Tabel log permintaan AI tidak menyimpan prompt maupun gambar. Foto dan catatan yang diproses model dikirim ke layanan penyedia AI.

## Struktur repositori

```text
public/
  app.js                 navigasi dan alur aplikasi
  catalog.js             pengurutan katalog
  color-options.js       pilihan warna dan validasi HEX
  designs.js             metadata referensi desain
  hand-templates.js      koordinat mask dan penggabungan piksel
  template-image-ui.js   antarmuka editor konsep AI
  cloud.js               sinkronisasi data sesi
worker/
  api.js                 API sesi, validasi data, dan routing
  template-edit.js       integrasi editor AI dan pemeriksaan visual
  images.js              integrasi jalur gambar sebelumnya
  
drizzle/                 migrasi database D1
tests/                   pengujian logika, database, dan alur AI
assets-manifest.json     daftar aset foto yang diperlukan
build-pages.mjs          pembentukan folder deployment Pages
preview-server.mjs       server pratinjau statis lokal
```

## Menjalankan proyek

### Persyaratan

- **Node.js 24**.
- Aset foto proyek yang penggunaannya telah diizinkan.
- Akun Cloudflare dengan binding D1 dan Workers AI untuk menjalankan API database serta AI.

Repositori publik memuat kode, skema, metadata, dan tes. Foto katalog serta foto template tangan dikelola terpisah. Daftar 59 file foto yang dibutuhkan tersedia pada `assets-manifest.json`; tempatkan aset yang diizinkan pada jalur `public/assets/` sesuai daftar tersebut sebelum build. Foto tidak otomatis diunduh oleh kode. Deployment web yang sudah aktif tetap menggunakan asetnya sendiri.

### Perintah

```sh
git clone https://github.com/florenciaaudry/fourward-ai-for-bussiness.git
cd fourward-ai-for-bussiness
npm test
```

Setelah aset foto tersedia:

```sh
npm run build
npm run preview
```

Pratinjau lokal tersedia di `http://127.0.0.1:4173`. Server ini hanya melayani file statis. Penggunaan database dan AI memerlukan lingkungan Cloudflare dengan binding yang sesuai.

Build menghasilkan folder `dist/` berisi aset web, `_worker.js`, dan `_routes.json`. Build akan berhenti bila aset foto belum lengkap agar deployment tanpa gambar tidak terunggah secara tidak sengaja.

## Deployment Cloudflare Pages

1. Buat database D1 dan jalankan migrasi pada database baru sesuai urutan:
   - `drizzle/0000_visitor_sessions.sql`
   - `drizzle/0001_image_requests.sql`
2. Pada pengaturan produksi proyek Pages, tambahkan binding:

   | Nama binding | Jenis |
   | --- | --- |
   | `DB` | Database Cloudflare D1 |
   | `AI` | Cloudflare Workers AI |

3. Pastikan akses model pada akun penyedia tersedia, lalu jalankan `npm run build`.
4. Unggah folder `dist/` melalui **Create deployment**, pilih **Production**, lalu deploy.
5. Periksa `/api/health`, penyimpanan preferensi, favorit, dan muat ulang halaman. Status database terhubung hanya diberikan setelah query D1 berhasil.
6. Uji keluaran AI secara langsung dan lakukan pemeriksaan visual manusia.

Migrasi yang sudah diterapkan tidak perlu dijalankan ulang tanpa memeriksa skema. Binding baru berlaku pada deployment berikutnya. Push ke GitHub tidak otomatis memperbarui deployment Pages yang menggunakan unggah manual.

Jalur AI utama menggunakan `/api/nail-edit` dan binding `AI` langsung. Integrasi sebelumnya pada `/api/nail-image` tetap memerlukan layanan backend terpisah yang dipilih melalui `FOURWARD_IMAGE_BACKEND_URL`. Konfigurasi akun, secret, dan data pengunjung tidak disertakan dalam repositori.

## Pengujian

Jalankan seluruh pengujian dengan:

```sh
npm test
```

Pengujian mencakup pencocokan preferensi dan budget, validasi warna, persistensi SQLite, isolasi sesi, reset sesi, penanganan kegagalan penyedia, batas pemakaian, keterikatan review terhadap permintaan, dan perlindungan piksel di luar mask kuku.

**Verifikasi kode publik pada 29 November 2026:** 29 pengujian terdaftar, **28 lulus**, **1 dilewati**, dan **0 gagal**. Pemeriksaan file foto dilewati saat aset terpisah belum dipulihkan. Pada salinan kerja dengan aset tersedia, build Pages dan pemeriksaan sintaks Worker berhasil.

Tes API menggunakan respons model yang disimulasikan. Hasil tes kode tidak menjadi ukuran kualitas gambar AI, kepuasan pelanggan, atau ROI bisnis.

## Batasan dan pengembangan berikutnya

- **Kualitas konsep AI:** uji visual berhasil menghasilkan gambar, tetapi keseragaman warna, sisa warna lama, dan tepi kuku masih perlu diperbaiki. Pemeriksaan otomatis dapat meloloskan detail yang kurang tepat, sehingga hasil perlu dinilai manusia.
- **Bentuk dan template:** editor dibatasi pada dua foto tangan serta Oval/Square dalam area kuku asli. Kualitas seluruh kombinasi belum tervalidasi.
- **Kuota:** jalur editor membatasi 50 percobaan bersama per rolling 24 jam dan jeda 30 detik per sesi. Kuota penyedia berlaku terpisah; jumlah hasil yang berhasil tidak dijamin.
- **Operasional bisnis:** booking, harga layanan aktual, jadwal salon, dan manfaat bisnis perlu divalidasi melalui integrasi dan pilot mitra.
- **Aset:** sumber referensi dicantumkan pada metadata katalog bila tersedia. Pencantuman sumber tidak menggantikan izin penggunaan komersial foto.

Prioritas pengembangan selanjutnya adalah memperbaiki mutu visual AI, memperluas pengujian manusia, serta memvalidasi alur konsultasi bersama salon sebelum integrasi booking nyata.

## Tim pengembang

- **Beatrice Agatha Lai**
- **Florencia Audry**
- **Merlyn Angelica**
- **Stanley Frankle Lim**

Program Studi Sistem Informasi, UPH Kampus Medan.
