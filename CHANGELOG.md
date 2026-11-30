# Changelog — Pesany

Semua perubahan penting pada proyek **Pesany** dicatat di dokumen ini.

## [1.1.0] - 2026-11-30
### Added
- **Backend Cloud (Cloudflare Workers + Hono + D1):**
  - API publik toko & menu (`GET /api/store/:slug`) dengan `Cache-Control` hemat kuota D1.
  - API pembuatan pesanan (`POST /api/store/:slug/orders`) dengan kalkulasi harga & total di sisi server (*anti-price-tampering*).
  - Autentikasi Owner berbasis PIN + `HttpOnly` signed session cookie (`HMAC-SHA256`), serta endpoint CRUD menu, manajemen pesanan, dan pengaturan toko.
- **Skema & Migrasi D1 ([migrations/0001_init.sql](./migrations/0001_init.sql)):** Desain multi-tenant (`store_id`, `slug`) beserta index wajib pada `categories`, `products`, `orders`, dan `order_items`.
- **Pemisahan Route `/` vs `/owner`:**
  - Halaman pelanggan (`/`) bersih tanpa tombol switcher Owner.
  - Halaman `/owner` dilindungi layar login PIN ([OwnerLoginView.vue](./src/components/OwnerLoginView.vue)) + auto-refresh saat tab aktif kembali (*visibilitychange*) tanpa polling agresif.
- Fallback otomatis ke mode demo lokal jika dijalankan via `npm run dev` tanpa Wrangler D1.

## [1.0.0] - 2026-11-30
### Added
- Prototipe **Pesany** (Vue 3 + Vite + Tailwind CSS v4 + Lucide Vue) dengan tema warna Merah Cabai (`#DC2626`).
- **Mode Pelanggan:** Katalog menu dengan filter kategori, dukungan menu **Pre-Order / Custom** (*Cake Ultah Dimsum*), keranjang belanja lokal (`localStorage`), form checkout area desa (Dusun/RT/RW + Patokan), dan tombol konfirmasi pesanan ke WhatsApp (`wa.me`).
- **Mode Owner:** Ringkasan pesanan, manajemen status pesanan 1-tap, tombol Chat WA pelanggan, kelola menu (tambah, hapus dengan konfirmasi, toggle tersedia/habis), serta pengaturan toko & skema ongkir fleksibel.
- Dokumen patokan awal ([PRD_v1.0.md](./PRD_v1.0.md) & [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)) dan konfigurasi Cloudflare ([wrangler.jsonc](./wrangler.jsonc)).
- Open Graph meta tags dan gambar preview (`public/og-image.jpg`) untuk berbagi tautan di WhatsApp/media sosial.
