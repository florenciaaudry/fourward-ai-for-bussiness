# Fourward

Fourward adalah prototipe web untuk mencari inspirasi nail art berdasarkan warna, gaya, bentuk kuku, dan budget. Pengguna dapat menyimpan favorit, mencoba simulasi booking, dan mengeksplorasi konsep visual AI.

**Web:** https://fourward-nails.pages.dev

**Cakupan repositori publik:** kode, metadata katalog, skema database, tes, dan dokumentasi. Foto katalog dan foto tangan tidak disertakan dalam commit. Web yang sudah dideploy tetap memakai asetnya sendiri. Untuk menghasilkan deployment lengkap dari clone baru, pemilik proyek perlu memulihkan aset lokal yang diizinkan; lihat bagian aset di bawah.

## Tim

- Beatrice Agatha Lai
- Florencia Audry
- Merlyn Angelica
- Stanley Frankle Lim

Proyek akademik AI for Business, Program Studi Sistem Informasi, UPH Kampus Medan. Pembagian kontribusi individual perlu dikonfirmasi tim dalam laporan UAS.

## Fitur dan status

- **Find my style:** pencocokan katalog berdasarkan preferensi dan batas anggaran. Alternatif yang tidak persis sesuai dijelaskan sebagai alternatif. Pencocokan ini berbasis aturan, bukan pelatihan model rekomendasi.
- **Collection:** 57 referensi desain dengan filter warna, gaya, motif, dan harga indikatif.
- **Warna:** 48 warna bernama, pilihan Multi-color, dan input warna HEX.
- **Favorites:** menyimpan referensi berdasarkan sesi anonim pengunjung.
- **Bookings:** simulasi yang disimpan dalam sesi. Tidak mengirim pesanan ke salon, menerima pembayaran, atau menjamin ketersediaan layanan.
- **AI concept:** pengeditan konsep kuku pada foto tangan tetap. Tersedia template perempuan/laki-laki dan pilihan Oval/Square dalam area kuku asli. Fitur ini masih eksperimental.

**Batasan hasil AI yang diketahui:** uji langsung 21 November 2026 berhasil menghasilkan gambar, tetapi masih ditemukan perbedaan warna antarkuku, sisa warna lama, dan tepi mask yang kurang rapi. Pemeriksa vision pernah meloloskan hasil dengan cacat tersebut. Lulus tes kode atau pemeriksaan otomatis tidak membuktikan kualitas visual semua kombinasi. Hasil perlu diperiksa manusia sebelum dijadikan referensi konsultasi.

## Arsitektur

```text
Browser (HTML, CSS, JavaScript)
  -> /api/state       -> Cloudflare D1: visitor_sessions
  -> /api/nail-edit   -> Cloudflare D1: image_requests
                     -> Workers AI: image editing
                     -> browser: masked compositing
                     -> Workers AI: vision review
  -> /api/nail-image  -> legacy backend, jika dikonfigurasi
```

Hosting menggunakan Cloudflare Pages. Build menghasilkan advanced-mode Pages Worker `_worker.js`; hanya jalur `/api/*` diteruskan ke Worker. File statis dilayani melalui `env.ASSETS`.

Editor baru menggunakan `@cf/black-forest-labs/flux-2-klein-4b` dan pemeriksa `@cf/meta/llama-3.2-11b-vision-instruct`. Model editor menerima foto referensi; ini **bukan endpoint inpainting dengan input mask native**. Browser menggabungkan hasil hanya pada mask kuku dan mempertahankan piksel di luar mask. Akurasi batas mask dan desain tetap memerlukan evaluasi.

### Alur AI concept

1. Validasi warna, gaya, bentuk, template, catatan, dan identitas permintaan.
2. Catat permintaan pada D1 setelah pemeriksaan batas pemakaian.
3. Kirim foto referensi ke editor gambar.
4. Gabungkan area kuku dengan foto asli di browser, lalu kirim hasil untuk pemeriksaan vision.
5. Tampilkan hasil hanya setelah review diterima dan hash gambar sesuai. Jika gagal, tampilkan pesan kegagalan, bukan gambar katalog yang diberi label hasil generasi.

Jalur `/api/nail-edit` membatasi 50 percobaan bersama per rolling 24 jam dan jeda 30 detik per sesi. Permintaan gagal juga dapat menghabiskan kuota. Kuota penyedia terpisah; 50 hasil yang diterima tidak dijamin. Jalur legacy memiliki pembatasan tersendiri.

## Struktur proyek

```text
public/                 antarmuka, katalog, dan aset gambar
worker/api.js           API sesi dan routing
worker/template-edit.js editor AI berbasis foto referensi dan review
worker/images.js        integrasi jalur gambar legacy
drizzle/                skema/migrasi D1
tests/                  pengujian aturan, database, warna, dan AI
build-pages.mjs         build folder upload Cloudflare Pages
preview-server.mjs      pratinjau file statis lokal
```

## Menjalankan dan menguji

Gunakan Node.js 24 atau versi kompatibel yang menyediakan `node:sqlite`.

`npm test` dapat dijalankan tanpa foto: pemeriksaan file gambar ditandai dilewati sampai aset dipulihkan. Tes logika, database, dan alur API tetap berjalan. `npm run build` sengaja menolak build jika aset belum lengkap, supaya folder yang tidak memiliki gambar tidak terunggah sebagai versi produksi.

```sh
npm test
npm run build
npm run preview
```

Pratinjau terbuka di http://127.0.0.1:4173. Server pratinjau hanya melayani file statis; API database dan AI memerlukan binding Cloudflare dan tidak tersedia melalui server statis ini.

Pengujian mencakup kombinasi preferensi dan budget, validasi input, baca/tulis SQLite, isolasi sesi, reset sesi, batas penggunaan, kegagalan penyedia, review yang terikat pada permintaan, serta penggabungan piksel mask. Respons model dalam tes API disimulasikan. Tes tersebut tidak mengukur kepuasan pengguna, ROI salon, atau kualitas visual AI di produksi.

## Deployment Cloudflare Pages

1. Jalankan `npm run build`.
2. Buat/pilih database D1. Pada database baru, jalankan isi `drizzle/0000_visitor_sessions.sql` lalu `drizzle/0001_image_requests.sql` satu kali sesuai urutannya. Jangan menjalankan ulang migrasi yang sudah diterapkan tanpa memeriksa skema.
3. Pada pengaturan produksi proyek Pages, tambahkan binding D1 bernama **DB** dan Workers AI bernama **AI**. Ikuti ketentuan akses model pada akun penyedia.
4. Unggah **folder `dist`** melalui Pages Upload assets/Create deployment, pilih Production, lalu deploy. Sertakan `_worker.js` dan `_routes.json`. Binding baru berlaku pada deployment berikutnya.
5. Buka `/api/health`; status database hanya dilaporkan terhubung setelah query D1 berhasil. Periksa juga alur preferensi, favorit, dan muat ulang halaman.
6. Uji satu konsep AI secara langsung dan periksa semua kuku secara manual sebelum digunakan untuk demonstrasi.

Jalur lama `/api/nail-image` menggunakan variabel `FOURWARD_IMAGE_BACKEND_URL` bila masih diperlukan. Backend legacy merupakan layanan terpisah; meng-clone repositori ini tidak otomatis menyediakan layanan tersebut. Jalur `/api/nail-edit` memakai binding `AI` langsung.

Tidak ada API key yang diperlukan di frontend. Masukkan secret layanan tambahan melalui pengaturan secret Cloudflare, bukan GitHub atau kode browser. Mengunggah kode ke GitHub tidak dengan sendirinya melakukan deployment ulang ke Pages.

## Data dan privasi

Preferensi, favorit, dan simulasi booking disimpan dalam `visitor_sessions`. Cookie sesi acak menggunakan HttpOnly, Secure, dan SameSite=Lax; database menyimpan hash identitas sesi. Data hanya dimuat untuk sesi yang sesuai. Browser/perangkat berbeda memperoleh sesi berbeda.

Browser storage menjadi cache/fallback sementara; antarmuka menunjukkan status sinkronisasi. Tombol sesi baru menghapus rekaman sesi tersebut dan mengganti cookie. Aplikasi tidak meminta email, password, nomor telepon, atau pembayaran. Nickname pada simulasi booking bersifat opsional.

Tabel `image_requests` mencatat status, waktu, dan alasan kegagalan, bukan prompt atau gambar. Foto dan catatan yang diproses AI tetap dikirim ke layanan penyedia model; jangan masukkan data sensitif dalam catatan desain. Data pengunjung, database ekspor, konfigurasi akun hosting, dan credential tidak disertakan dalam repositori ini.

## Referensi gambar dan hak penggunaan

File `assets-manifest.json` hanya berisi daftar nama file yang dibutuhkan, tanpa data gambar. Sebelum build, salin aset yang diizinkan dari salinan kerja milik tim ke jalur `public/assets/` yang tercantum pada manifest, termasuk subfolder `templates/`. Untuk proyek ini, folder aset tetap tersedia pada salinan kerja lokal dan deployment yang sudah ada. Jangan mengambil atau mempublikasikan ulang foto hanya karena tautan sumbernya tercantum. Git mengabaikan file foto agar tidak ikut ter-push secara tidak sengaja.

Foto katalog merupakan referensi desain, bukan bukti layanan salon atau gambar hasil generasi aplikasi. Metadata sumber tersedia pada entri yang memiliki `source`/`sourceUrl` di `public/designs.js` dan ditampilkan sebagai tautan sumber bila tersedia. Foto tangan editor diberikan sebagai referensi proyek. Pencantuman sumber tidak berarti lisensi komersial telah diperoleh; izin aset perlu diperiksa sebelum distribusi komersial. Tidak ada lisensi open-source umum yang diasumsikan untuk foto pihak ketiga.

## Rencana pengembangan

- Memperbaiki keseragaman warna, ketepatan mask dan kesesuaian bentuk kuku.
- Mengevaluasi hasil AI pada kedua template dengan penilaian manusia.
- Mengukur waktu konsultasi dan kesesuaian rekomendasi melalui pilot mitra.
- Memvalidasi lisensi aset serta kebutuhan integrasi harga, jadwal, dan booking salon yang sebenarnya.
