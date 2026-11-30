# Roadmap Pengembangan — Pesany

Dokumen ini menjadi panduan eksekusi bertahap dari **Prototipe v1.0** menuju aplikasi produksi **Cloudflare-native** yang siap dipakai UMKM secara nyata dan siap berkembang ke banyak toko.

---

## Fase 1 — Backend Cloud & Auth Owner (`v1.1.0`)
**Target:** Memisahkan tampilan Pelanggan vs Owner dengan database cloud sungguhan agar pesanan aman walau HP pemilik rusak/ganti.

1. **Setup Cloudflare Workers + Hono + D1**
   - Tambahkan Hono API di `worker/index.js` dan hubungkan ke `wrangler.jsonc` (`main: "worker/index.js"`, `d1_databases`).
   - Buat skema migrasi D1 (`migrations/0001_init.sql`) dengan kolom `store_id` sejak awal:
     - `stores` (`id`, `slug`, `name`, `tagline`, `wa_number`, `is_open`, `open_hours`, `area_note`, `delivery_mode`, `flat_delivery_fee`, `payment_note`, `owner_pin_hash`)
     - `categories` (`id`, `store_id`, `name`, `sort_order`)
     - `products` (`id`, `store_id`, `category_id`, `name`, `description`, `price`, `image_url`, `emoji`, `is_available`, `is_preorder`, `min_po_days`, `variants_json`)
     - `orders` (`id`, `store_id`, `order_code`, `customer_name`, `customer_wa`, `delivery_type`, `address_detail`, `address_landmark`, `schedule_type`, `scheduled_at`, `payment_method`, `subtotal`, `delivery_fee`, `total_amount`, `notes`, `status`, `created_at`)
     - `order_items` (`id`, `order_id`, `product_id`, `product_name`, `variant_name`, `unit_price`, `qty`, `notes`)
   - Pasang **Index wajib** pada `orders(store_id, status, created_at)` dan `products(store_id, category_id, is_available)`.
2. **Routing Terpisah & Keamanan**
   - Halaman publik pelanggan: `/` (atau `/:storeSlug` untuk multi-toko).
   - Halaman admin pemilik: `/owner` (dilindungi login PIN/password + signed HTTP-only cookie / JWT).
   - Hapus switcher mode `Menu | Owner` di header publik agar pelanggan tidak bisa melihat dashboard pemilik.
3. **API & Hemat Kuota D1**
   - `GET /api/store/:slug/menu` → Cache-Control publik 5 menit (hemat *rows read*).
   - `POST /api/store/:slug/orders` → Validasi payload di server, hitung ulang subtotal/total dari harga DB (anti-manipulasi harga), simpan ke D1, kembalikan `order_code`.
   - `GET /api/owner/orders` → Paginasi + filter status; refresh manual + saat `visibilitychange` (tanpa *polling* detik-an).
   - `PATCH /api/owner/orders/:id/status`, `POST/PATCH/DELETE /api/owner/products`, `PATCH /api/owner/store`.

---

## Fase 2 — Foto Produk R2, PWA & Kenyamanan Owner (`v1.2.0`)
**Target:** Tampilan menu lebih menggugah selera dengan foto asli makanan dan dashboard owner bisa di-install di HP.

1. **Upload Foto Produk ke Cloudflare R2**
   - Kompresi & resize gambar di browser (WebP, maks. 800px) sebelum dikirim ke endpoint upload Worker → R2.
   - Tampilkan foto asli di kartu menu dan fallback ke ilustrasi emoji jika belum ada foto.
2. **PWA (`vite-plugin-pwa`)**
   - Konfigurasi manifest & ikon PWA agar pemilik bisa *"Add to Home Screen"* di HP Android layaknya aplikasi native.
3. **Peningkatan UX Pelanggan & Owner**
   - Halaman lacak status pesanan sederhana untuk pelanggan via kode order / link dari WA (`/order/:orderCode`).
   - Rekap ringkas omzet harian/mingguan dan ekspor catatan pesanan sederhana di dashboard owner.

---

## Fase 3 — Multi-Tenant & Skema Tumbuh Mandiri (`v2.0.0`)
**Target:** Siap jika banyak UMKM sekitar ikut mendaftar dan biaya infrastruktur tetap tertutup.

1. **Onboarding Toko Baru**
   - Halaman pendaftaran toko baru (membuat `slug` unik seperti `pesany.../nama-toko` + setup menu awal).
   - Direktori/etalase desa opsional (menampilkan daftar toko yang sedang buka di area sekitar).
2. **Monitoring Kuota & Monetisasi Ringan**
   - Pantau pemakaian harian D1 & Workers di Cloudflare Dashboard.
   - Siapkan batas wajar paket Gratis (misal maks. 25 menu aktif) dan paket Pro murah meriah (misal Rp 10.000–15.000/bulan per toko untuk fitur tambahan/rekap bulanan) guna menutup biaya Cloudflare Workers Paid (\$5/bulan) jika traffic sudah melampaui Free Tier.
