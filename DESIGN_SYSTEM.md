# Design System — Pesany v1.0

## 1. Filosofi Visual
**Appetizing, Hangat, dan Mobile-First.**
Pesany menggunakan warna **Merah Cabai (Chili Red)** yang secara psikologis menggugah selera makan dan memberi kesan cepat/sigap untuk layanan pesan-antar makanan, dipadukan dengan permukaan putih bersih dan latar belakang *warm stone* agar foto/ilustrasi makanan tetap menjadi fokus utama.

## 2. Palet Warna (Color Tokens)

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary` | `#DC2626` | Tombol aksi utama (CTA), badge harga/promo, tab aktif, header aksen |
| `--color-primary-hover` | `#B91C1C` | State hover/pressed tombol utama |
| `--color-primary-soft` | `#FEF2F2` | Background badge ringan, highlight item terpilih |
| `--color-primary-border` | `#FECACA` | Border elemen aktif / kartu promo |
| `--color-bg` | `#FAFAF9` | Latar belakang utama aplikasi (Warm Stone 50) |
| `--color-surface` | `#FFFFFF` | Kartu menu, modal, drawer, panel dashboard |
| `--color-text` | `#1C1917` | Teks judul & konten utama (Stone 900) |
| `--color-text-muted` | `#57534E` | Deskripsi menu, label sekunder (Stone 600) |
| `--color-border` | `#E7E5E4` | Garis pemisah tipis antar elemen (Stone 200) |
| `--color-amber` | `#D97706` | Badge `Pre-Order (PO)` dan status `Menunggu` / `Diproses` |
| `--color-whatsapp` | `#16A34A` | Tombol khusus konfirmasi/chat WhatsApp & status `Buka` / `Selesai` |

## 3. Tipografi
- **Font Utama:** `Plus Jakarta Sans`, `Inter`, system-ui, sans-serif (keterbacaan tinggi di layar HP kecil, angka harga jelas).
- **Skala:**
  - Judul Halaman / Toko: `1.25rem` – `1.5rem` (`font-bold`, `tracking-tight`)
  - Judul Kartu Menu: `0.95rem` – `1rem` (`font-semibold`)
  - Harga: `0.95rem` – `1.05rem` (`font-bold`, `tabular-nums`)
  - Deskripsi & Meta: `0.8125rem` – `0.875rem` (`text-stone-600`)

## 4. Layout & Komponen Kunci
- **Mobile-First Container:** Di layar besar, tampilan storefront dibatasi maksimal `max-w-lg` atau `max-w-2xl` (atau layout responsif bersih) agar terasa seperti aplikasi pesan-antar di HP, sedangkan Dashboard Owner mendukung tampilan lebar hingga `max-w-5xl`.
- **Touch Target:** Semua tombol aksi utama (Tambah ke Keranjang, Ubah Status, Konfirmasi WA) memiliki tinggi minimal `44px` agar nyaman di-tap satu tangan.
- **Sticky Cart Bar:** Saat keranjang berisi item, muncul bar mengambang di bawah layar dengan jumlah item, total harga, dan tombol **Lihat Keranjang / Checkout**.
- **Native `<dialog>`:** Modal detail produk, drawer keranjang, dan detail pesanan menggunakan elemen `<dialog>` modern dengan `closedby="any"` (dan fallback click backdrop) serta penguncian scroll latar belakang.
