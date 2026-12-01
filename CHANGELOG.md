# Changelog — Pesany

Semua perubahan penting pada proyek **Pesany** dicatat di dokumen ini.

## [1.5.1] - 2026-12-01
### Fixed
- Mengubah ikon tombol menjadi `X` saat form Tambah/Edit Menu terbuka ("Tutup Form") di [OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue).

## [1.5.0] - 2026-12-01
### Added
- **Kelola Kategori Menu ([worker/index.js](./worker/index.js), [OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue)):**
  - Endpoint `POST /api/owner/categories`, `PATCH /api/owner/categories/:id`, dan `DELETE /api/owner/categories/:id` (lengkap dengan proteksi jika kategori masih dipakai oleh menu serta *auto-purge* edge cache).
  - Panel **Kategori** di tab Menu untuk menambah, mengubah nama, dan menghapus kategori, serta dropdown kategori dinamis pada form Tambah/Edit Menu.

## [1.4.4] - 2026-12-01
### Fixed
- Memperbaiki *horizontal overflow* di halaman Pengaturan Toko pada layar HP kecil dengan membatasi lebar `<input type="file">` (`w-full max-w-full overflow-hidden`) di [OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue) dan menambahkan `overflow-x-hidden` pada container utama di [App.vue](./src/App.vue).

## [1.4.3] - 2026-12-01
### Fixed & Improved
- **Cropper QRIS Presisi (1:1 WYSIWYG):** Memperbaiki perhitungan skala pratinjau di [QrisCropModal.vue](./src/components/QrisCropModal.vue) agar *screenshot* HP yang tinggi tetap muat utuh di `1x`, memperluas rentang zoom hingga `5x`, dan memastikan hasil crop `<canvas>` 100% sama dengan pratinjau, plus tombol **Reset**.
- **Auto-Hapus File Lama di Cloudflare R2:** [worker/index.js](./worker/index.js) kini otomatis menghapus gambar lama dari bucket R2 saat pemilik mengganti foto menu, menghapus menu, atau mengganti/menghapus gambar QRIS.

## [1.4.2] - 2026-12-01
### Added & Improved (QRIS Experience)
- **QRIS Cropper di Owner ([QrisCropModal.vue](./src/components/QrisCropModal.vue)):** Saat mengunggah gambar QRIS di tab **Toko**, pemilik kini bisa menggeser (*drag/touch*) dan memperbesar (*zoom 1x–3x*) dalam bingkai kotak 1:1 untuk memotong bagian QR-nya saja sebelum disimpan sebagai WebP `800×800`.
- **Tampilan QRIS Lebih Besar & Modal Perbesar di Pembeli ([CartCheckoutModal.vue](./src/components/CartCheckoutModal.vue)):** Preview QRIS di checkout kini berukuran lebih besar (`h-56 w-56` / `sm:h-64 sm:w-64`) dan dapat di-tap / klik tombol **Perbesar QRIS** untuk membuka tampilan penuh agar mudah di-scan atau di-screenshot.

## [1.4.1] - 2026-12-01
### Added & Improved
- **Upgrade Pembayaran Transfer & QRIS ([0002_payment_fields.sql](./migrations/0002_payment_fields.sql), [OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue), [CartCheckoutModal.vue](./src/components/CartCheckoutModal.vue)):**
  - Pengaturan Toko kini mendukung input terstruktur **Bank / E-Wallet**, **No. Rekening / HP**, **Atas Nama**, serta **Upload Gambar QRIS** ke Cloudflare R2 (otomatis dikompres WebP).
  - Halaman Checkout pembeli menampilkan kartu pembayaran lengkap dengan nominal total, tombol **Salin** nomor rekening 1-tap, dan gambar QRIS toko.

## [1.4.0] - 2026-12-01
### Added & Improved (Owner Dashboard)
- **Kelola Varian Menu:** Pemilik kini bisa menambah, mengedit, dan menghapus varian/ukuran beserta harganya masing-masing langsung di form Tambah/Edit Menu ([OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue) & [worker/index.js](./worker/index.js)).
- **Omzet Selesai:** Kartu ringkasan omzet kini menghitung pesanan yang berstatus `Selesai` (`completed`) beserta jumlah transaksinya agar pembukuan lebih akurat.
- **Tombol Salin Alamat:** Menambahkan tombol **Salin** 1-tap pada kartu pesanan antar untuk menyalin nama, no. WA, Dusun/RT/RW, dan patokan rumah.

## [1.3.2] - 2026-12-01
### Changed
- **Bottom Navigation untuk Owner:** Memindahkan tab **Pesanan**, **Menu**, dan **Toko** ke *bottom navigation bar* di [App.vue](./src/App.vue) agar konsisten mobile-first dengan halaman pelanggan.
- **Topbar Owner Bersih:** Menghapus tombol "Lihat Toko" dan "Keluar" dari topbar `/owner`, dan memindahkan tombol **"Keluar dari Dashboard"** ke dalam tab **Toko** ([OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue)).

## [1.3.1] - 2026-12-01
### Fixed & Added
- **PWA Khusus Owner (`/owner`):** Menambahkan [owner-manifest.webmanifest](./public/owner-manifest.webmanifest) (`start_url: "/owner"`, nama **Pesany Owner**) serta ikon PWA gelap (`owner-192x192.png`, `owner-512x512.png`, `owner-apple-touch-icon.png`) agar berbeda dari aplikasi pelanggan.
- Worker [worker/index.js](./worker/index.js) kini meng-intercept rute `/owner` (`run_worker_first`) untuk menyajikan manifest & ikon khusus Owner, sehingga saat di-install di Safari iOS langsung membuka `/owner` alih-alih halaman publik.

## [1.3.0] - 2026-12-01
### Added & Changed
- **Halaman Publik Bersih:** Menghapus tautan "Masuk Dashboard Owner" dari footer publik ([App.vue](./src/App.vue)) sehingga halaman pelanggan 100% fokus untuk pemesanan (pemilik langsung mengakses `/owner` dan mem-bookmark/install sebagai PWA).
- **Edit Menu ([OwnerDashboardView.vue](./src/components/OwnerDashboardView.vue) & [worker/index.js](./worker/index.js)):** Menambahkan tombol edit (ikon pensil) untuk mengubah nama, harga, kategori, deskripsi, emoji, foto, dan status Pre-Order menu yang sudah ada.
- **Ganti PIN Login Owner (`PATCH /api/owner/pin`):** Pemilik kini dapat mengganti PIN default (`123456`) langsung dari tab **Toko** di Dashboard Owner.

## [1.2.8] - 2026-12-01
### Performance
- Menambahkan **Cloudflare Edge Cache (`caches.default`)** selama 30 menit (`s-maxage=1800`, browser `max-age=30`) pada `GET /api/store/:slug` di [worker/index.js](./worker/index.js) untuk meminimalkan *rows read* D1.
- Menambahkan **Auto-Purge Cache** setiap kali Owner mengubah menu, foto, ketersediaan stok, atau pengaturan toko agar perubahan tetap tampil instan.

## [1.2.7] - 2026-12-01
### Changed
- Menyeragamkan logo di header [App.vue](./src/App.vue) agar menggunakan ikon mangkuk hangat (`/favicon.svg`) yang sama dengan ikon PWA.

## [1.2.6] - 2026-12-01
### Changed
- Memindahkan **Keranjang** ke *bottom navigation* (**Order** | **Keranjang** | **Lacak**) di [App.vue](./src/App.vue) dengan badge jumlah item.
- Menghapus *sticky floating cart bar* di [StorefrontView.vue](./src/components/StorefrontView.vue) serta ikon keranjang di header atas agar tampilan mobile lebih lega dan bersih.

## [1.2.5] - 2026-12-01
### Fixed
- Memperjelas label jenis layanan di [OrderTrackView.vue](./src/components/OrderTrackView.vue) menjadi `Layanan: Pesan Antar` / `Layanan: Ambil di Toko` agar tidak tertukar dengan status progres `Sedang Diantar`, serta menyesuaikan langkah ke-3 menjadi `Siap Diambil` untuk pesanan ambil di toko.

## [1.2.4] - 2026-12-01
### Security & Changed
- **Kode Order Acak (Non-Sequential):** Mengubah format kode order baru menjadi 4 karakter alfanumerik acak (`#PSN-XXXX`) via `crypto.getRandomValues` di [worker/index.js](./worker/index.js) untuk mencegah tebak-menebak kode berurutan (IDOR/enumerasi).
- **Verifikasi 4 Digit Terakhir No. WA:** Halaman lacak pesanan ([OrderTrackView.vue](./src/components/OrderTrackView.vue)) dan endpoint `GET /api/store/:slug/orders/:orderCode` kini mewajibkan verifikasi 4 digit terakhir No. WA (`?v=XXXX`). Tautan di chat WhatsApp dan riwayat 1-tap di HP pemesan otomatis menyertakan parameter ini agar tetap praktis.

## [1.2.3] - 2026-12-01
### Changed
- Menghapus tombol "Kembali ke Menu" di [OrderTrackView.vue](./src/components/OrderTrackView.vue) karena navigasi bawah sudah tersedia.
- Mengganti ikon bintang (`Sparkles`) pada badge Pre-Order di [StorefrontView.vue](./src/components/StorefrontView.vue) dengan ikon jam (`Clock`) yang lebih bersih.

## [1.2.2] - 2026-12-01
### Fixed
- Memperbaiki bug di [CartCheckoutModal.vue](./src/components/CartCheckoutModal.vue) di mana tombol "Lanjut Isi Data Pengiriman" dan "Buat Pesanan Sekarang" tampil bersamaan pada langkah keranjang karena `<p v-if="submitError">` memutus rantai `v-if / v-else`.

### Added & Changed
- **Mobile-First Bottom Navigation:** Menambahkan navigasi bawah (**Order** & **Lacak**) di [App.vue](./src/App.vue) dengan *sticky cart bar* diposisikan rapi di atasnya.
- **Lacak Pesanan 1-Tap:** Menyimpan riwayat 5 pesanan terakhir secara otomatis di perangkat pelanggan (`localStorage`) dan menyertakan tautan lacak langsung di pesan WhatsApp ([format.js](./src/utils/format.js)).
- Merapikan tata letak footer dan jarak aman bawah (*safe area*).

## [1.2.1] - 2026-12-01
### Changed
- Menambahkan `wrangler` sebagai devDependency dan mengonfigurasi binding produksi Cloudflare D1 (`pesany-db`) & R2 (`pesany-media`) pada [wrangler.jsonc](./wrangler.jsonc).
- Deploy live ke `https://pesany.dykhazta.workers.dev`.

## [1.2.0] - 2026-12-01
### Added
- **Upload Foto Menu ke Cloudflare R2:**
  - Kompresi & resize gambar otomatis ke WebP (maks. 800px) di browser ([imageCompress.js](./src/utils/imageCompress.js)) sebelum dikirim ke endpoint `POST /api/owner/upload`.
  - Penyajian media publik dari R2 via `GET /api/media/*` dengan cache immutable 1 tahun.
  - Dukungan upload foto saat menambah menu baru maupun memperbarui foto menu yang sudah ada di Dashboard Owner.
- **PWA (`vite-plugin-pwa`):**
  - Manifest PWA + ikon (`pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`) agar Pesany dapat di-install ke layar utama HP.
- **Lacak Status Pesanan (`/lacak` & `/order/:orderCode`):**
  - Endpoint publik `GET /api/store/:slug/orders/:orderCode` dan tampilan [OrderTrackView.vue](./src/components/OrderTrackView.vue) dengan progres 4 tahap (`Menunggu` → `Diproses` → `Diantar` → `Selesai`).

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
