# PRD — Pesany v1.0 (UMKM Food Ordering & Delivery Lite)

## 1. Latar Belakang & Masalah
Pelaku UMKM kuliner di area pedesaan/lokal (menjual dimsum, mie, donat, hingga pesanan custom seperti *cake ultah dimsum*) sering melayani pesan-antar mandiri karena belum terjangkau layanan ojek online besar (GoFood/GrabFood).
Selama ini seluruh alur pemesanan, pencatatan alamat, dan riwayat order hanya bergantung pada chat WhatsApp di satu perangkat. Ketika HP rusak atau hilang, operasional bisnis terganggu total karena data pesanan, kontak pelanggan, dan detail pesanan custom ikut hilang/terhambat.

## 2. Tujuan Produk
Menghadirkan aplikasi web pesan-antar makanan versi ringan (**"GoFood Lite"**) yang:
1. **Memisahkan penyimpanan data dari perangkat HP:** Semua pesanan dan katalog tersimpan aman di cloud/database, sehingga pemilik tetap bisa mengelola pesanan dari HP lain atau laptop jika HP utama bermasalah.
2. **Memudahkan pelanggan memesan tanpa login:** Pelanggan cukup buka link toko, pilih menu, isi data pengantaran, lalu klik konfirmasi ke WhatsApp penjual.
3. **Mendukung produk reguler & custom/Pre-Order:** Mengakomodasi menu harian (*ready stock*) sekaligus pesanan khusus seperti *cake ultah dimsum* (pilihan ukuran, jadwal acara, dan catatan ucapan).

## 3. Target Pengguna
1. **Pelanggan (Public Storefront):** Warga sekitar/desa yang mengakses lewat tautan WhatsApp atau media sosial menggunakan HP Android standar.
2. **Pemilik UMKM / Admin (Owner Dashboard):** Penjual sekaligus pengantar pesanan yang butuh tampilan ringkas, tombol besar yang mudah di-tap di HP, dan integrasi langsung ke WhatsApp.

## 4. Ruang Lingkup MVP (Prototipe v1.0)

### A. Halaman Publik (Pelanggan)
- **Header & Status Toko:** Nama usaha, jam operasional, badge status `Buka` / `Tutup`, serta info singkat area layanan.
- **Katalog Menu & Pencarian:**
  - Filter kategori: `Semua`, `Dimsum`, `Mie`, `Donat`, `Paket & Custom`.
  - Penanda produk: `Ready Stock`, `Pre-Order (PO)`, atau `Habis`.
  - Modal detail produk: foto, deskripsi, pilihan varian/ukuran (misal *Mini / Medium / Large* atau *Ori / Pedas*), dan catatan per item.
- **Keranjang Belanja (Cart):**
  - Tersimpan lokal di browser (`localStorage`) agar tidak hilang saat refresh.
  - Tambah/kurang jumlah item, hapus item, ringkasan subtotal.
- **Checkout:**
  - Data pemesan: Nama, No. WhatsApp aktif.
  - Opsi pengambilan: `Diantar ke Alamat` atau `Ambil Sendiri`.
  - Alamat khusus area desa: Input **Dusun / RT / RW** dan **Patokan Rumah** (misal *"Sebelah masjid / rumah cat hijau"*).
  - Jadwal kirim: `Kirim Sekarang` atau `Jadwalkan Tanggal & Jam` (wajib/disarankan untuk produk Pre-Order/Custom).
  - Metode pembayaran: `COD (Bayar di Tempat)` atau `Transfer / QRIS`.
  - Skema ongkir fleksibel (di MVP default: *Gratis / Termasuk di harga* atau *Konfirmasi via WA*, dapat diatur di Pengaturan Toko).
- **Halaman Sukses & Wajib Konfirmasi WhatsApp:**
  - Pesanan langsung tercatat dengan Kode Order (contoh: `#PSN-001`) dan status `Menunggu Konfirmasi`.
  - Tombol utama **"Konfirmasi Pesanan ke WhatsApp"** yang membuka `wa.me` dengan format pesan otomatis berisi kode order, rincian menu, jadwal, alamat/patokan, dan total bayar.

### B. Dashboard Pemilik (Admin)
- **Ringkasan Hari Ini:** Total pesanan masuk, pesanan aktif (perlu diproses/diantar), dan estimasi omzet hari ini.
- **Manajemen Pesanan:**
  - Filter status: `Semua`, `Menunggu`, `Diproses`, `Diantar`, `Selesai`, `Dibatalkan`.
  - Detail pesanan lengkap termasuk patokan rumah dan catatan custom.
  - Aksi cepat ubah status (1-tap) & tombol **"Chat WA Pelanggan"**.
- **Manajemen Menu:**
  - Tambah/edit/hapus produk, ubah status `Tersedia` / `Habis` secara cepat, dan atur tipe `Ready Stock` vs `Pre-Order`.
- **Pengaturan Toko:**
  - Ubah status `Toko Buka / Tutup`, nomor WhatsApp penerima order, dan skema ongkir (`Gratis / Termasuk`, `Ongkir Flat`, atau `Konfirmasi WA`).

## 5. Rencana Arsitektur Produksi & Kesiapan Skala (Pasca-Prototipe)
- **Frontend:** Vue 3 + Vite + Tailwind CSS v4 + `@lucide/vue` + `vite-plugin-pwa`
- **Hosting & Backend:** Cloudflare Workers + Hono (satu repo via `wrangler.jsonc`)
- **Database & Storage:** Cloudflare D1 (SQLite) & Cloudflare R2 (foto produk)

### Prinsip Efisiensi Kuota & Skalabilitas (Free-Tier Friendly)
1. **Siap Multi-Tenant Sejak Awal:** Setiap tabel inti (`categories`, `products`, `orders`) memiliki kolom `store_id` dan routing berbasis `slug` toko agar satu deployment mampu menampung banyak UMKM tanpa duplikasi project.
2. **Anti-Polling di Dashboard:** Tidak menggunakan *polling* agresif (`setInterval` detik-an) ke D1. Refresh pesanan dilakukan manual, saat tab aktif kembali (*visibilitychange*), atau dipicu oleh notifikasi WhatsApp.
3. **Edge/Browser Caching Katalog:** Endpoint publik daftar menu menggunakan `Cache-Control` (misal 5 menit) dan di-*invalidate* hanya saat pemilik mengubah menu, agar trafik pengunjung tidak membebani *rows read* D1.
4. **Database Indexing Wajib:** Seluruh query D1 wajib didukung index pada `(store_id, status, created_at)` dan `(store_id, category_id)` untuk menghindari *full table scan*.
5. **Kompresi Gambar Client-Side:** Foto menu dikompresi ke format WebP (maks. ~800px) di browser sebelum diunggah ke Cloudflare R2.

> **Catatan Prototipe v1.0:** Versi prototipe awal menggunakan data demo + persistensi `localStorage` agar bisa langsung diuji coba di HP dan dikumpulkan feedback-nya dari pemilik UMKM sebelum disambungkan ke Cloudflare D1.
