# Changelog — Pesany

Semua perubahan penting pada proyek **Pesany** dicatat di dokumen ini.

## [1.0.0] - 2026-11-30
### Added
- Prototipe **Pesany** (Vue 3 + Vite + Tailwind CSS v4 + Lucide Vue) dengan tema warna Merah Cabai (`#DC2626`).
- **Mode Pelanggan:** Katalog menu dengan filter kategori, dukungan menu **Pre-Order / Custom** (*Cake Ultah Dimsum*), keranjang belanja lokal (`localStorage`), form checkout area desa (Dusun/RT/RW + Patokan), dan tombol konfirmasi pesanan ke WhatsApp (`wa.me`).
- **Mode Owner:** Ringkasan pesanan, manajemen status pesanan 1-tap, tombol Chat WA pelanggan, kelola menu (tambah, hapus dengan konfirmasi, toggle tersedia/habis), serta pengaturan toko & skema ongkir fleksibel.
- Dokumen patokan awal ([PRD_v1.0.md](./PRD_v1.0.md) & [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)) dan konfigurasi Cloudflare ([wrangler.jsonc](./wrangler.jsonc)).
- Open Graph meta tags dan gambar preview (`public/og-image.jpg`) untuk berbagi tautan di WhatsApp/media sosial.
