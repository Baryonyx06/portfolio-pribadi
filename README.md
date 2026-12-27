# Website Portfolio Pribadi — Panduan Instalasi

Website ini menggunakan HTML, CSS, JavaScript, Supabase (database, autentikasi, storage), dan Cloudflare Pages (hosting).

## Fitur
- Halaman portfolio publik dan responsif.
- Profil pribadi, galeri karya, kontak WhatsApp.
- Login admin melalui Supabase Auth.
- Dashboard untuk mengubah profil, menambah karya, upload gambar, dan menghapus karya.
- Row Level Security (RLS) membatasi perubahan data hanya untuk admin yang terdaftar.
- Tidak ada pendaftaran admin publik.

## A. Persiapan
1. Buat akun GitHub: https://github.com/
2. Buat akun Supabase: https://supabase.com/
3. Buat akun Cloudflare: https://dash.cloudflare.com/
4. Download dan ekstrak folder project ini.

## B. Buat database Supabase
1. Di Supabase, pilih **New project**.
2. Pilih organisasi, nama proyek, dan password database. Simpan password database secara aman.
3. Setelah proyek siap, buka **SQL Editor > New query**.
4. Buka file `supabase-setup.sql`, salin seluruh isinya, tempel di SQL Editor, lalu tekan **Run**.
5. Buka **Project Settings > API** (atau Connect) dan salin Project URL serta anon/public key atau publishable key.
6. Buka `config.js`, ganti:
   - `https://YOUR-PROJECT.supabase.co` dengan Project URL.
   - `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` dengan anon/public/publishable key.
   - `6281234567890` dengan nomor WhatsApp format internasional tanpa tanda +, spasi, atau angka 0 di depan.

PENTING: gunakan hanya anon/public/publishable key di website. Jangan pernah memasukkan `service_role` atau secret key ke `config.js`, GitHub, atau browser.

## C. Buat akun admin
1. Di Supabase, buka **Authentication > Users**.
2. Pilih **Add user**, lalu buat user dengan email dan password milik Anda. Jika tersedia, aktifkan konfirmasi email sesuai kebutuhan.
3. Setelah user dibuat, salin **User UID**.
4. Buka **SQL Editor**, jalankan query ini dengan UID milik Anda:

```sql
insert into public.admin_users (user_id)
values ('GANTI_DENGAN_USER_UID')
on conflict (user_id) do nothing;
```

5. Sekarang buka `https://alamat-website-anda/admin.html`, lalu login memakai email dan password tersebut.

Jangan membagikan akses admin. Jangan membuat form pendaftaran admin terbuka.

## D. Tes lokal
Cara sederhana:
1. Buka folder project di Visual Studio Code.
2. Pasang ekstensi **Live Server**.
3. Klik kanan `index.html` > **Open with Live Server**.
4. Tes halaman publik.
5. Buka `/admin.html` untuk mengetes login.

Alternatif: jalankan server lokal dari terminal pada folder proyek:
`python -m http.server 8000`
Lalu buka `http://localhost:8000`.
Jangan menguji autentikasi dengan membuka file `file://` secara langsung.

## E. Publikasikan dengan GitHub + Cloudflare Pages
1. Buat repository GitHub baru, misalnya `portfolio-pribadi`.
2. Upload semua isi folder project (pastikan `index.html` berada di root repository, bukan di dalam folder tambahan).
3. Login ke Cloudflare Dashboard.
4. Buka **Workers & Pages > Create > Pages > Connect to Git**.
5. Pilih repository `portfolio-pribadi`.
6. Untuk proyek HTML statis:
   - Framework preset: **None**
   - Build command: `exit 0` (atau kosong jika dashboard mengizinkan)
   - Build output directory: `/` atau `.` sesuai pilihan dashboard.
7. Klik **Save and Deploy**.
8. Cloudflare akan memberi URL `https://nama-project.pages.dev`.
9. Tes halaman utama dan `/admin.html`.

Setiap push ke branch yang dihubungkan akan memicu deployment baru. Jika dashboard Cloudflare menampilkan konfigurasi output yang berbeda, ikuti pilihan static-site yang tersedia di dashboard terbaru.

## F. Cara memakai dashboard
- Buka `/admin.html`.
- Login.
- Isi profil dan klik **Simpan profil**.
- Tambahkan karya dengan judul, kategori, deskripsi, dan URL gambar atau upload gambar.
- Hapus karya dari daftar di bawah.
- Halaman publik akan membaca perubahan langsung dari Supabase.

## G. Catatan keamanan dan batas gratis
- RLS wajib aktif. Jangan menghapus policy atau menonaktifkan RLS.
- Jangan pernah mempublikasikan service_role/secret key.
- Gunakan password unik dan kuat serta aktifkan MFA pada akun penyedia jika tersedia.
- Website publik berarti foto, nama, email, dan nomor WhatsApp yang ditampilkan dapat dilihat siapa saja. Jangan masukkan informasi pribadi yang tidak ingin dipublikasikan.
- Bucket gambar dibuat publik agar foto karya dapat tampil tanpa login. Upload dan perubahan tetap dibatasi untuk admin oleh policy.
- Paket gratis memiliki kuota dan ketentuan yang dapat berubah. Jika kuota terlampaui atau proyek tidak aktif, layanan dapat dibatasi atau memerlukan peningkatan paket. Periksa ketentuan harga terbaru dari penyedia.
- Kontak WhatsApp memakai nomor yang Anda masukkan di profil. Pastikan nomor memang ingin dipublikasikan.
- Form login hanya untuk admin yang sudah dibuat manual. Pengunjung umum tidak memiliki akun atau dashboard.
- Kode ini tidak menyimpan password sendiri; autentikasi dikelola Supabase.

## H. Troubleshooting
- **Website menampilkan data kosong:** cek URL dan public key di `config.js`, lalu periksa tabel dan SQL policies.
- **Login berhasil tetapi langsung keluar:** pastikan UID akun sudah dimasukkan ke `public.admin_users`.
- **Gagal menyimpan profil/karya:** cek apakah SQL setup sudah dijalankan dan RLS policies berhasil dibuat.
- **Upload gagal:** pastikan bucket `portfolio-images` tersedia, ukuran file maksimal 2 MB, dan tipe file JPG/PNG/WebP.
- **CSS tidak berubah:** refresh paksa browser (Ctrl + F5) dan pastikan `styles.css` berada di folder yang sama dengan `index.html`.
- **URL foto eksternal tidak tampil:** pastikan URL gambar publik langsung dan server sumber mengizinkan hotlink.

## Struktur file
- `index.html` — halaman publik
- `styles.css` — desain responsif
- `app.js` — pemuatan konten publik
- `admin.html` — halaman login dan dashboard admin
- `admin.css` — gaya dashboard
- `admin.js` — fungsi autentikasi dan pengelolaan konten
- `config.js` — konfigurasi Supabase dan WhatsApp
- `supabase-setup.sql` — tabel, bucket, dan aturan keamanan
