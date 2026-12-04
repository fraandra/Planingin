# Planingin — Static Website

Versi frontend statis Planingin yang dapat dipublikasikan ke **GitHub Pages** atau **Vercel** tanpa PHP, CodeIgniter, MySQL, maupun proses build.

## Isi aplikasi

- Landing page dan pratinjau produk.
- Registrasi, login, logout, dan pemulihan kata sandi (informasi batasan versi statis ditampilkan di layar).
- Ringkasan/dashboard.
- Tugasku: semua tugas, hari ini, mendatang, selesai, pencarian, filter, dan tampilan kanban.
- Form tambah/edit tugas, prioritas, status, deadline, waktu, dan pengelompokan proyek.
- Proyek: tambah, ubah, detail, status, warna, progres, dan hapus.
- Kalender bulanan.
- Statistik tugas dan progres.
- Tempat sampah: pulihkan, hapus permanen, dan kosongkan.
- Pengaturan: ubah nama, unggah/ganti/hapus foto profil, zona waktu, tema Light/Dark/Otomatis, ubah kata sandi, dan hapus akun.
- Layout responsif desktop/tablet/ponsel.

## Menjalankan secara lokal

Tidak perlu `composer install`, PHP, atau database. Jalankan server file statis dari folder ini. Node.js dan Python dapat digunakan sebagai server lokal sederhana.

### Pilihan 1 — Python

```bash
python -m http.server 5173
```

Buka `http://localhost:5173`.

### Pilihan 2 — Node.js

```bash
npm run serve
```

Buka `http://localhost:5173`. Script `server.mjs` hanya menggunakan modul bawaan Node.js, jadi tidak perlu menginstal dependency.

### Pilihan 3 — XAMPP

1. Salin folder `Planingin-Static` ke `C:\xampp8\htdocs\Planingin-Static` (sesuaikan dengan lokasi XAMPP).
2. Jalankan Apache dari XAMPP Control Panel.
3. Buka `http://localhost/Planingin-Static/`.

Versi statis ini hanya memakai Apache untuk menyajikan file. MySQL dan modul PHP tidak digunakan.

Jangan membuka `index.html` langsung lewat protokol `file://`; aplikasi menggunakan ES Modules dan `fetch`, jadi harus diakses melalui web server lokal atau hosting HTTPS.

## Akun demo

Akun demo dibuat otomatis pada browser baru yang belum memiliki data Planingin:

- Email: `demo@planingin.id`
- Kata sandi: `Planingin2026!`

Akun demo berisi beberapa tugas dan proyek contoh agar seluruh halaman dapat diperiksa. Kamu juga dapat mendaftar memakai email sendiri. Data tiap akun disimpan terpisah pada browser yang sama.

## Deploy ke GitHub Pages

1. Buat repository GitHub baru, misalnya `planingin-static`.
2. Unggah seluruh isi folder `Planingin-Static` ke root repository. Pastikan `index.html` berada langsung di root, bukan di dalam folder tambahan.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu simpan.
6. Tunggu proses Pages selesai. Buka URL yang diberikan GitHub.

Aplikasi menggunakan hash routing (`#/dashboard`, `#/settings`, dan seterusnya), sehingga navigasi halaman bekerja tanpa konfigurasi rewrite khusus.

## Deploy ke Vercel

1. Push folder ini ke repository GitHub.
2. Di Vercel pilih **Add New → Project**, lalu impor repository tersebut.
3. Framework Preset: **Other**.
4. Build Command: kosongkan / **Override** nonaktif.
5. Output Directory: `.`.
6. Install Command: kosongkan / **Override** nonaktif.
7. Deploy.

`vercel.json` hanya mengatur cache aset statis. Aplikasi tidak membutuhkan server runtime.

## Catatan penting: perbedaan versi statis dan CI4

Versi ini adalah **prototype frontend statis**, bukan pengganti backend CodeIgniter 4.

- Data akun, kata sandi yang diproses dengan PBKDF2/Web Crypto, tugas, proyek, foto profil, dan preferensi disimpan di `localStorage` browser.
- Data tidak disinkronkan antar-browser/perangkat dan tidak tersimpan di server.
- Logout menghapus penanda sesi pada browser yang digunakan. Penghapusan akun membersihkan akun dan seluruh data terkait dari penyimpanan browser tersebut.
- Hash kata sandi di browser hanya untuk kebutuhan demo lokal; ini **bukan autentikasi produksi**. Jangan gunakan untuk menyimpan data sensitif atau membuka aplikasi bagi pengguna publik dengan ekspektasi keamanan backend.
- Pemulihan kata sandi via email belum tersedia karena tidak ada layanan email/backend.
- Sinkronisasi multi-perangkat, otorisasi server-side, rate limiting, CSRF, validasi backend, serta pengelolaan database tetap memerlukan versi CI4 yang berjalan pada server PHP/MySQL.

Untuk produksi, gunakan backend CI4 yang sudah ada dan hubungkan UI statis ini ke REST API yang terautentikasi. Jangan menganggap localStorage sebagai penyimpanan aman.

## Struktur folder

```text
Planingin-Static/
├── index.html
├── favicon.png
├── vercel.json
├── package.json
├── server.mjs
├── README.md
└── assets/
    ├── css/
    │   ├── app.css
    │   └── static.css
    ├── images/
    │   └── planningin-mark.png
    └── js/
        ├── app.js
        ├── router.js
        ├── store.js
        ├── views.js
        └── landing-template.html
```

## Pemeriksaan dasar

```bash
node --check assets/js/app.js
node --check assets/js/store.js
node --check assets/js/views.js
node --check assets/js/router.js
```

Semua interaksi data disimpan di browser. Gunakan browser baru atau hapus localStorage key `planingin-static-v1` untuk mengembalikan akun demo awal.
