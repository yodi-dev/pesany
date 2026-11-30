-- Pesany v1.1.0 Initial Schema (Multi-Tenant Ready + Indexed for D1 Free Tier)

CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  wa_number TEXT NOT NULL,
  is_open INTEGER NOT NULL DEFAULT 1,
  open_hours TEXT NOT NULL DEFAULT '09.00 - 20.00 WIB',
  area_note TEXT NOT NULL DEFAULT '',
  delivery_mode TEXT NOT NULL DEFAULT 'included', -- 'included' | 'flat' | 'wa_confirm'
  flat_delivery_fee INTEGER NOT NULL DEFAULT 0,
  payment_note TEXT NOT NULL DEFAULT '',
  owner_pin_hash TEXT NOT NULL,
  order_seq INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_categories_store ON categories(store_id, sort_order);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🍽️',
  bg_class TEXT NOT NULL DEFAULT 'from-red-50 to-orange-50',
  image_url TEXT NOT NULL DEFAULT '',
  is_available INTEGER NOT NULL DEFAULT 1,
  is_preorder INTEGER NOT NULL DEFAULT 0,
  min_po_days INTEGER NOT NULL DEFAULT 0,
  variants_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_products_store_cat ON products(store_id, category_id, is_available);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  order_code TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_wa TEXT NOT NULL,
  delivery_type TEXT NOT NULL DEFAULT 'delivery', -- 'delivery' | 'pickup'
  address_detail TEXT NOT NULL DEFAULT '',
  address_landmark TEXT NOT NULL DEFAULT '',
  schedule_type TEXT NOT NULL DEFAULT 'now', -- 'now' | 'scheduled'
  scheduled_at TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'processing' | 'delivering' | 'completed' | 'cancelled'
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_orders_store_status_created ON orders(store_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT NOT NULL DEFAULT '',
  unit_price INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Seed Default Store (Default PIN: 123456)
INSERT OR IGNORE INTO stores (
  id, slug, name, tagline, wa_number, is_open, open_hours, area_note,
  delivery_mode, flat_delivery_fee, payment_note, owner_pin_hash, order_seq
) VALUES (
  'store-1',
  'dapur-mbak-sari',
  'Dapur Mbak Sari',
  'Dimsum, Mie Pedas, Donat & Cake Custom Desa',
  '081234567890',
  1,
  '09.00 - 20.00 WIB',
  'Gratis antar area desa & sekitar (±3 km)',
  'included',
  3000,
  'BRI 1234-5678-9012 a.n. Sari Rahayu (atau QRIS saat diantar)',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  4
);

INSERT OR IGNORE INTO categories (id, store_id, name, sort_order) VALUES
  ('dimsum', 'store-1', 'Dimsum', 1),
  ('mie', 'store-1', 'Mie', 2),
  ('donat', 'store-1', 'Donat', 3),
  ('custom', 'store-1', 'Paket & Custom', 4);

INSERT OR IGNORE INTO products (
  id, store_id, category_id, name, description, price, emoji, bg_class,
  is_available, is_preorder, min_po_days, variants_json
) VALUES
  (
    'prod-dimsum-ori', 'store-1', 'dimsum', 'Dimsum Ayam Udang Ori',
    'Dimsum lembut isi ayam & udang segar, lengkap dengan saus chili oil & saus sambal.',
    15000, '🥟', 'from-red-50 to-orange-50', 1, 0, 0,
    '[{"id":"v1","name":"Isi 5 pcs","price":15000},{"id":"v2","name":"Isi 10 pcs","price":28000},{"id":"v3","name":"Isi 15 pcs","price":40000}]'
  ),
  (
    'prod-dimsum-mentai', 'store-1', 'dimsum', 'Dimsum Mentai Lumer',
    'Dimsum ayam disiram saus mentai creamy lalu di-torch hingga harum smokey.',
    20000, '🔥', 'from-rose-50 to-amber-50', 1, 0, 0,
    '[{"id":"v1","name":"Isi 5 pcs","price":20000},{"id":"v2","name":"Isi 10 pcs","price":38000}]'
  ),
  (
    'prod-mie-nyemek', 'store-1', 'mie', 'Mie Nyemek Pedas Manis',
    'Mie kuah kental gurih pedas dengan topping ayam suwir, telur, sawi, dan pangsit.',
    14000, '🍜', 'from-red-50 to-rose-50', 1, 0, 0,
    '[{"id":"v1","name":"Level 1 (Sedang)","price":14000},{"id":"v2","name":"Level 3 (Pedas)","price":14000},{"id":"v3","name":"Level 5 (Ekstra)","price":16000}]'
  ),
  (
    'prod-mie-bakso', 'store-1', 'mie', 'Mie Ayam Bakso Komplit',
    'Mie ayam bumbu rempah rumahan dengan bakso urat & kuah kaldu gurih.',
    16000, '🍲', 'from-amber-50 to-orange-50', 1, 0, 0, '[]'
  ),
  (
    'prod-donat-gula', 'store-1', 'donat', 'Donat Kentang Gula Halus',
    'Donat kentang empuk mengembang, taburan gula dingin klasik favorit keluarga.',
    18000, '🍩', 'from-orange-50 to-yellow-50', 1, 0, 0,
    '[{"id":"v1","name":"Box Isi 6","price":18000},{"id":"v2","name":"Box Isi 12","price":34000}]'
  ),
  (
    'prod-donat-glaze', 'store-1', 'donat', 'Donat Cokelat Meses & Keju',
    'Donat kentang lembut dengan topping glaze cokelat lumer, meses, dan keju parut.',
    22000, '🍫', 'from-rose-50 to-orange-50', 0, 0, 0,
    '[{"id":"v1","name":"Box Isi 6","price":22000},{"id":"v2","name":"Box Isi 12","price":42000}]'
  ),
  (
    'prod-cake-dimsum', 'store-1', 'custom', 'Cake Ultah Dimsum (Custom)',
    'Susunan dimsum bertingkat ala kue ulang tahun! Free topper "Happy Birthday", lilin & saus mentai/chili oil.',
    75000, '🎂', 'from-red-100 to-rose-50', 1, 1, 1,
    '[{"id":"v1","name":"Mini (15 pcs)","price":75000},{"id":"v2","name":"Medium (25 pcs)","price":120000},{"id":"v3","name":"Large (40 pcs)","price":185000}]'
  ),
  (
    'prod-tampah-dimsum', 'store-1', 'custom', 'Paket Dimsum Tampah Hajatan',
    'Cocok untuk arisan, pengajian, atau kumpul keluarga. Bisa campur varian ayam, udang & nori.',
    140000, '🍱', 'from-amber-50 to-red-50', 1, 1, 2,
    '[{"id":"v1","name":"Tampah 50 pcs","price":140000},{"id":"v2","name":"Tampah 100 pcs","price":270000}]'
  );
