import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

const app = new Hono();

const DEFAULT_SLUG = 'dapur-mbak-sari';
const SESSION_COOKIE = 'pesany_session';
const ORDER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_STATUSES = new Set([
  'pending',
  'processing',
  'delivering',
  'completed',
  'cancelled',
]);

function generateOrderCode() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += ORDER_CODE_ALPHABET[bytes[i] % ORDER_CODE_ALPHABET.length];
  }
  return `#PSN-${suffix}`;
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getHmacKey(secret) {
  const enc = new TextEncoder().encode(secret || 'pesany-dev-secret-change-in-production');
  return crypto.subtle.importKey(
    'raw',
    enc,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signSessionToken(payload, secret) {
  const key = await getHmacKey(secret);
  const body = btoa(JSON.stringify(payload));
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));
  return `${body}.${sig}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  try {
    const key = await getHmacKey(secret);
    const sigBytes = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(body)
    );
    if (!valid) return null;
    const parsed = JSON.parse(atob(body));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function mapStorePublic(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    waNumber: row.wa_number,
    isOpen: Boolean(row.is_open),
    openHours: row.open_hours,
    areaNote: row.area_note,
    deliveryMode: row.delivery_mode,
    flatDeliveryFee: Number(row.flat_delivery_fee || 0),
    paymentNote: row.payment_note,
    bankName: row.bank_name || '',
    bankAccountNumber: row.bank_account_number || '',
    bankAccountName: row.bank_account_name || '',
    qrisImageUrl: row.qris_image_url || '',
  };
}

function mapProduct(row) {
  let variants = [];
  try {
    variants = JSON.parse(row.variants_json || '[]');
  } catch {
    variants = [];
  }
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    emoji: row.emoji || '🍽️',
    bgClass: row.bg_class || 'from-red-50 to-orange-50',
    imageUrl: row.image_url || '',
    isAvailable: Boolean(row.is_available),
    isPreOrder: Boolean(row.is_preorder),
    minPoDays: Number(row.min_po_days || 0),
    variants,
  };
}

// ==========================================
// PUBLIC STOREFRONT API (Edge-Cached + Auto-Purge)
// ==========================================

function getStoreCacheRequest(c, slug) {
  const url = new URL(`/api/store/${encodeURIComponent(slug)}`, c.req.url);
  return new Request(url.toString(), { method: 'GET' });
}

async function purgeStoreCache(c, slug) {
  try {
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    if (!cache) return;
    await cache.delete(getStoreCacheRequest(c, slug));
  } catch {
    // Ignore cache errors in unsupported local environments
  }
}

async function handleGetStore(c, slug) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheReq = cache ? getStoreCacheRequest(c, slug) : null;

  if (cache && cacheReq) {
    const cached = await cache.match(cacheReq);
    if (cached) {
      return cached;
    }
  }

  const storeRow = await c.env.DB.prepare(
    'SELECT * FROM stores WHERE slug = ? LIMIT 1'
  )
    .bind(slug)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }

  const [catRes, prodRes] = await Promise.all([
    c.env.DB.prepare(
      'SELECT id, name, sort_order FROM categories WHERE store_id = ? ORDER BY sort_order ASC'
    )
      .bind(storeRow.id)
      .all(),
    c.env.DB.prepare(
      'SELECT * FROM products WHERE store_id = ? ORDER BY created_at DESC'
    )
      .bind(storeRow.id)
      .all(),
  ]);

  const categories = [
    { id: 'all', name: 'Semua' },
    ...(catRes.results || []).map((r) => ({ id: r.id, name: r.name })),
  ];

  const products = (prodRes.results || []).map(mapProduct);

  const response = c.json(
    {
      store: mapStorePublic(storeRow),
      categories,
      products,
    },
    200,
    {
      'Cache-Control': 'public, max-age=30, s-maxage=1800',
    }
  );

  if (cache && cacheReq) {
    const putPromise = cache.put(cacheReq, response.clone()).catch(() => {});
    if (c.executionCtx?.waitUntil) {
      c.executionCtx.waitUntil(putPromise);
    }
  }

  return response;
}

app.get('/api/store', (c) => handleGetStore(c, DEFAULT_SLUG));
app.get('/api/store/:slug', (c) => handleGetStore(c, c.req.param('slug')));

async function handleCreateOrder(c, slug) {
  const body = await c.req.json().catch(() => null);
  if (!body || !Array.isArray(body.items) || body.items.length === 0) {
    return c.json({ error: 'Keranjang pesanan tidak boleh kosong.' }, 400);
  }

  const customerName = String(body.customerName || '').trim();
  const customerWa = String(body.customerWa || '').trim();
  const deliveryType = body.deliveryType === 'pickup' ? 'pickup' : 'delivery';
  const addressDetail =
    deliveryType === 'delivery' ? String(body.addressDetail || '').trim() : '';
  const addressLandmark =
    deliveryType === 'delivery' ? String(body.addressLandmark || '').trim() : '';

  if (!customerName || !customerWa) {
    return c.json({ error: 'Nama dan nomor WhatsApp wajib diisi.' }, 400);
  }
  if (deliveryType === 'delivery' && !addressDetail) {
    return c.json({ error: 'Alamat pengantaran wajib diisi.' }, 400);
  }

  const storeRow = await c.env.DB.prepare(
    'SELECT * FROM stores WHERE slug = ? LIMIT 1'
  )
    .bind(slug)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }
  if (!storeRow.is_open) {
    return c.json({ error: 'Maaf, toko sedang tutup sementara.' }, 400);
  }

  const prodRes = await c.env.DB.prepare(
    'SELECT * FROM products WHERE store_id = ?'
  )
    .bind(storeRow.id)
    .all();

  const productMap = new Map(
    (prodRes.results || []).map((p) => [p.id, mapProduct(p)])
  );

  // Compute prices strictly on the server
  const verifiedItems = [];
  let subtotal = 0;

  for (const reqItem of body.items) {
    const product = productMap.get(reqItem.productId);
    if (!product || !product.isAvailable) {
      return c.json(
        { error: `Menu "${reqItem.productName || reqItem.productId}" sedang tidak tersedia.` },
        400
      );
    }

    const qty = Math.max(1, Math.min(99, Number(reqItem.qty) || 1));
    let unitPrice = product.price;
    let variantName = '';

    if (reqItem.variantId && reqItem.variantId !== 'default' && product.variants.length > 0) {
      const matchedVar = product.variants.find((v) => v.id === reqItem.variantId);
      if (matchedVar) {
        unitPrice = Number(matchedVar.price);
        variantName = matchedVar.name;
      }
    }

    subtotal += unitPrice * qty;
    verifiedItems.push({
      id: `oi-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      variantName,
      unitPrice,
      qty,
      notes: String(reqItem.notes || '').trim().slice(0, 300),
    });
  }

  const deliveryFee =
    deliveryType === 'delivery' && storeRow.delivery_mode === 'flat'
      ? Number(storeRow.flat_delivery_fee || 0)
      : 0;
  const totalAmount = subtotal + deliveryFee;

  const orderCode = generateOrderCode();
  const orderId = `ord-${crypto.randomUUID().slice(0, 12)}`;
  const createdAt = new Date().toISOString();

  const scheduleType = body.scheduleType === 'scheduled' ? 'scheduled' : 'now';
  const scheduledAt =
    scheduleType === 'scheduled' ? String(body.scheduledAt || '').trim() : '';
  const paymentMethod = String(body.paymentMethod || 'COD (Bayar di Tempat)').trim();
  const notes = String(body.notes || '').trim().slice(0, 500);

  const statements = [
    c.env.DB.prepare('UPDATE stores SET order_seq = order_seq + 1 WHERE id = ?').bind(
      storeRow.id
    ),
    c.env.DB.prepare(
      `INSERT INTO orders (
        id, store_id, order_code, customer_name, customer_wa,
        delivery_type, address_detail, address_landmark,
        schedule_type, scheduled_at, payment_method,
        subtotal, delivery_fee, total_amount, notes, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).bind(
      orderId,
      storeRow.id,
      orderCode,
      customerName,
      customerWa,
      deliveryType,
      addressDetail,
      addressLandmark,
      scheduleType,
      scheduledAt,
      paymentMethod,
      subtotal,
      deliveryFee,
      totalAmount,
      notes,
      createdAt
    ),
    ...verifiedItems.map((item) =>
      c.env.DB.prepare(
        `INSERT INTO order_items (
          id, order_id, product_id, product_name, variant_name, unit_price, qty, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        item.id,
        orderId,
        item.productId,
        item.productName,
        item.variantName,
        item.unitPrice,
        item.qty,
        item.notes
      )
    ),
  ];

  await c.env.DB.batch(statements);

  return c.json(
    {
      order: {
        id: orderId,
        orderCode,
        customerName,
        customerWa,
        deliveryType,
        addressDetail,
        addressLandmark,
        scheduleType,
        scheduledAt,
        paymentMethod,
        subtotal,
        deliveryFee,
        totalAmount,
        notes,
        status: 'pending',
        createdAt,
        items: verifiedItems,
      },
    },
    201
  );
}

app.post('/api/store/orders', (c) => handleCreateOrder(c, DEFAULT_SLUG));
app.post('/api/store/:slug/orders', (c) => handleCreateOrder(c, c.req.param('slug')));

async function handleTrackOrder(c, slug, rawCode) {
  const normalized = rawCode.startsWith('#') ? rawCode : `#${rawCode}`;
  const last4 = String(c.req.query('v') || '').replace(/\D/g, '').slice(-4);

  if (last4.length !== 4) {
    return c.json({ error: 'Masukkan kode order dan 4 digit terakhir nomor WA.' }, 400);
  }

  const storeRow = await c.env.DB.prepare(
    'SELECT id, name, wa_number FROM stores WHERE slug = ? LIMIT 1'
  )
    .bind(slug)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }

  const orderRow = await c.env.DB.prepare(
    'SELECT id, order_code, customer_name, customer_wa, delivery_type, schedule_type, scheduled_at, total_amount, status, created_at FROM orders WHERE store_id = ? AND UPPER(order_code) = UPPER(?) LIMIT 1'
  )
    .bind(storeRow.id, normalized)
    .first();

  const storedLast4 = String(orderRow?.customer_wa || '').replace(/\D/g, '').slice(-4);
  if (!orderRow || storedLast4 !== last4) {
    return c.json({ error: 'Kode order atau 4 digit terakhir WA tidak cocok.' }, 404);
  }

  const itemsRes = await c.env.DB.prepare(
    'SELECT product_name, variant_name, unit_price, qty FROM order_items WHERE order_id = ?'
  )
    .bind(orderRow.id)
    .all();

  const firstName = String(orderRow.customer_name || '').split(' ')[0];

  return c.json({
    order: {
      orderCode: orderRow.order_code,
      customerFirstName: firstName,
      deliveryType: orderRow.delivery_type,
      scheduleType: orderRow.schedule_type,
      scheduledAt: orderRow.scheduled_at,
      totalAmount: Number(orderRow.total_amount),
      status: orderRow.status,
      createdAt: orderRow.created_at,
      storeName: storeRow.name,
      storeWaNumber: storeRow.wa_number,
      items: (itemsRes.results || []).map((it) => ({
        productName: it.product_name,
        variantName: it.variant_name,
        unitPrice: Number(it.unit_price),
        qty: Number(it.qty),
      })),
    },
  });
}

app.get('/api/store/orders/:orderCode', (c) =>
  handleTrackOrder(c, DEFAULT_SLUG, c.req.param('orderCode'))
);
app.get('/api/store/:slug/orders/:orderCode', (c) =>
  handleTrackOrder(c, c.req.param('slug'), c.req.param('orderCode'))
);

// Public R2 Media Serving
app.get('/api/media/*', async (c) => {
  if (!c.env.BUCKET) {
    return c.text('Media storage not configured', 404);
  }
  const key = c.req.path.replace(/^\/api\/media\//, '');
  if (!key) return c.text('Not found', 404);

  const object = await c.env.BUCKET.get(key);
  if (!object) return c.text('Not found', 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
});

// ==========================================
// OWNER AUTH & DASHBOARD API
// ==========================================

app.post('/api/owner/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const slug = String(body?.slug || DEFAULT_SLUG).trim();
  const pin = String(body?.pin || '').trim();

  if (!pin) {
    return c.json({ error: 'PIN wajib diisi.' }, 400);
  }

  const storeRow = await c.env.DB.prepare(
    'SELECT * FROM stores WHERE slug = ? LIMIT 1'
  )
    .bind(slug)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }

  const incomingHash = await sha256Hex(pin);
  if (incomingHash !== storeRow.owner_pin_hash) {
    return c.json({ error: 'PIN salah. Coba lagi.' }, 401);
  }

  const token = await signSessionToken(
    {
      storeId: storeRow.id,
      slug: storeRow.slug,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    },
    c.env.AUTH_SECRET
  );

  const isHttps = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return c.json({ store: mapStorePublic(storeRow) });
});

app.post('/api/owner/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

// Auth Middleware for /api/owner/*
app.use('/api/owner/*', async (c, next) => {
  if (c.req.path === '/api/owner/login' || c.req.path === '/api/owner/logout') {
    return next();
  }
  const token = getCookie(c, SESSION_COOKIE);
  const session = await verifySessionToken(token, c.env.AUTH_SECRET);
  if (!session?.storeId) {
    return c.json({ error: 'Sesi berakhir. Silakan login kembali.' }, 401);
  }
  c.set('storeId', session.storeId);
  c.set('storeSlug', session.slug || DEFAULT_SLUG);
  await next();
});

app.get('/api/owner/me', async (c) => {
  const storeId = c.get('storeId');
  const storeRow = await c.env.DB.prepare(
    'SELECT * FROM stores WHERE id = ? LIMIT 1'
  )
    .bind(storeId)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }

  const [catRes, prodRes] = await Promise.all([
    c.env.DB.prepare(
      'SELECT id, name, sort_order FROM categories WHERE store_id = ? ORDER BY sort_order ASC'
    )
      .bind(storeId)
      .all(),
    c.env.DB.prepare(
      'SELECT * FROM products WHERE store_id = ? ORDER BY created_at DESC'
    )
      .bind(storeId)
      .all(),
  ]);

  return c.json({
    store: mapStorePublic(storeRow),
    categories: (catRes.results || []).map((r) => ({ id: r.id, name: r.name })),
    products: (prodRes.results || []).map(mapProduct),
  });
});

app.post('/api/owner/categories', async (c) => {
  const storeId = c.get('storeId');
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  if (!name) return c.json({ error: 'Nama kategori wajib diisi.' }, 400);

  const maxRow = await c.env.DB.prepare(
    'SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM categories WHERE store_id = ?'
  )
    .bind(storeId)
    .first();

  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  const sortOrder = Number(maxRow?.max_sort || 0) + 1;

  await c.env.DB.prepare(
    'INSERT INTO categories (id, store_id, name, sort_order) VALUES (?, ?, ?, ?)'
  )
    .bind(id, storeId, name, sortOrder)
    .run();

  await purgeStoreCache(c, c.get('storeSlug'));
  return c.json({ category: { id, name } }, 201);
});

app.patch('/api/owner/categories/:id', async (c) => {
  const storeId = c.get('storeId');
  const catId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  if (!name) return c.json({ error: 'Nama kategori wajib diisi.' }, 400);

  await c.env.DB.prepare(
    'UPDATE categories SET name = ? WHERE id = ? AND store_id = ?'
  )
    .bind(name, catId, storeId)
    .run();

  await purgeStoreCache(c, c.get('storeSlug'));
  return c.json({ ok: true });
});

app.delete('/api/owner/categories/:id', async (c) => {
  const storeId = c.get('storeId');
  const catId = c.req.param('id');

  const used = await c.env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM products WHERE store_id = ? AND category_id = ?'
  )
    .bind(storeId, catId)
    .first();

  if (Number(used?.cnt || 0) > 0) {
    return c.json(
      { error: 'Masih ada menu di kategori ini. Pindahkan atau hapus menunya terlebih dahulu.' },
      400
    );
  }

  await c.env.DB.prepare(
    'DELETE FROM categories WHERE id = ? AND store_id = ?'
  )
    .bind(catId, storeId)
    .run();

  await purgeStoreCache(c, c.get('storeSlug'));
  return c.json({ ok: true });
});

app.get('/api/owner/orders', async (c) => {
  const storeId = c.get('storeId');
  const status = c.req.query('status') || 'all';
  const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') || 50)));

  let ordersRes;
  if (status !== 'all' && VALID_STATUSES.has(status)) {
    ordersRes = await c.env.DB.prepare(
      'SELECT * FROM orders WHERE store_id = ? AND status = ? ORDER BY created_at DESC LIMIT ?'
    )
      .bind(storeId, status, limit)
      .all();
  } else {
    ordersRes = await c.env.DB.prepare(
      'SELECT * FROM orders WHERE store_id = ? ORDER BY created_at DESC LIMIT ?'
    )
      .bind(storeId, limit)
      .all();
  }

  const orderRows = ordersRes.results || [];
  if (orderRows.length === 0) {
    return c.json({ orders: [] });
  }

  const placeholders = orderRows.map(() => '?').join(',');
  const itemsRes = await c.env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`
  )
    .bind(...orderRows.map((o) => o.id))
    .all();

  const itemsByOrder = new Map();
  for (const item of itemsRes.results || []) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push({
      productId: item.product_id,
      productName: item.product_name,
      variantName: item.variant_name,
      unitPrice: Number(item.unit_price),
      qty: Number(item.qty),
      notes: item.notes,
    });
  }

  const orders = orderRows.map((o) => ({
    id: o.id,
    orderCode: o.order_code,
    customerName: o.customer_name,
    customerWa: o.customer_wa,
    deliveryType: o.delivery_type,
    addressDetail: o.address_detail,
    addressLandmark: o.address_landmark,
    scheduleType: o.schedule_type,
    scheduledAt: o.scheduled_at,
    paymentMethod: o.payment_method,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee),
    totalAmount: Number(o.total_amount),
    notes: o.notes,
    status: o.status,
    createdAt: o.created_at,
    items: itemsByOrder.get(o.id) || [],
  }));

  return c.json({ orders });
});

app.patch('/api/owner/orders/:id/status', async (c) => {
  const storeId = c.get('storeId');
  const orderId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const status = String(body?.status || '').trim();

  if (!VALID_STATUSES.has(status)) {
    return c.json({ error: 'Status pesanan tidak valid.' }, 400);
  }

  await c.env.DB.prepare(
    'UPDATE orders SET status = ? WHERE id = ? AND store_id = ?'
  )
    .bind(status, orderId, storeId)
    .run();

  return c.json({ ok: true, status });
});

app.post('/api/owner/products', async (c) => {
  const storeId = c.get('storeId');
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const price = Number(body?.price || 0);

  if (!name || price <= 0) {
    return c.json({ error: 'Nama menu dan harga wajib diisi.' }, 400);
  }

  const id = `prod-${crypto.randomUUID().slice(0, 10)}`;
  const categoryId = String(body?.categoryId || 'dimsum');
  const description = String(body?.description || '').trim();
  const emoji = String(body?.emoji || '🍽️').trim() || '🍽️';
  const imageUrl = String(body?.imageUrl || '').trim();
  const isPreOrder = body?.isPreOrder ? 1 : 0;
  const minPoDays = Number(body?.minPoDays || (isPreOrder ? 1 : 0));
  const variants = Array.isArray(body?.variants)
    ? body.variants
        .filter((v) => v && String(v.name || '').trim() && Number(v.price) > 0)
        .map((v, idx) => ({
          id: String(v.id || `v${idx + 1}`),
          name: String(v.name).trim(),
          price: Number(v.price),
        }))
    : [];

  await c.env.DB.prepare(
    `INSERT INTO products (
      id, store_id, category_id, name, description, price, emoji,
      bg_class, image_url, is_available, is_preorder, min_po_days, variants_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'from-red-50 to-orange-50', ?, 1, ?, ?, ?)`
  )
    .bind(
      id,
      storeId,
      categoryId,
      name,
      description,
      price,
      emoji,
      imageUrl,
      isPreOrder,
      minPoDays,
      JSON.stringify(variants)
    )
    .run();

  await purgeStoreCache(c, c.get('storeSlug'));

  return c.json(
    {
      product: {
        id,
        categoryId,
        name,
        description,
        price,
        emoji,
        bgClass: 'from-red-50 to-orange-50',
        imageUrl,
        isAvailable: true,
        isPreOrder: Boolean(isPreOrder),
        minPoDays,
        variants,
      },
    },
    201
  );
});

async function deleteOldR2Media(c, storeId, oldUrl, newUrl) {
  try {
    if (!c.env.BUCKET || !oldUrl || oldUrl === newUrl) return;
    const prefix = `/api/media/stores/${storeId}/`;
    if (!oldUrl.startsWith(prefix)) return;
    const key = oldUrl.replace(/^\/api\/media\//, '');
    const delPromise = c.env.BUCKET.delete(key).catch(() => {});
    if (c.executionCtx?.waitUntil) {
      c.executionCtx.waitUntil(delPromise);
    } else {
      await delPromise;
    }
  } catch {
    // Ignore R2 cleanup errors
  }
}

app.patch('/api/owner/products/:id', async (c) => {
  const storeId = c.get('storeId');
  const productId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  if (!body) return c.json({ error: 'Payload kosong.' }, 400);

  let oldImageUrl = '';
  if (typeof body.imageUrl === 'string') {
    const existing = await c.env.DB.prepare(
      'SELECT image_url FROM products WHERE id = ? AND store_id = ? LIMIT 1'
    )
      .bind(productId, storeId)
      .first();
    oldImageUrl = existing?.image_url || '';
  }

  let variantsJson = null;
  if (Array.isArray(body.variants)) {
    const cleanVariants = body.variants
      .filter((v) => v && String(v.name || '').trim() && Number(v.price) > 0)
      .map((v, idx) => ({
        id: String(v.id || `v${idx + 1}`),
        name: String(v.name).trim(),
        price: Number(v.price),
      }));
    variantsJson = JSON.stringify(cleanVariants);
  }

  await c.env.DB.prepare(
    `UPDATE products SET
      name = COALESCE(?, name),
      category_id = COALESCE(?, category_id),
      price = COALESCE(?, price),
      description = COALESCE(?, description),
      emoji = COALESCE(?, emoji),
      image_url = COALESCE(?, image_url),
      is_available = COALESCE(?, is_available),
      is_preorder = COALESCE(?, is_preorder),
      min_po_days = COALESCE(?, min_po_days),
      variants_json = COALESCE(?, variants_json)
    WHERE id = ? AND store_id = ?`
  )
    .bind(
      typeof body.name === 'string' && body.name.trim() ? body.name.trim() : null,
      typeof body.categoryId === 'string' && body.categoryId ? body.categoryId : null,
      body.price !== undefined && Number(body.price) > 0 ? Number(body.price) : null,
      typeof body.description === 'string' ? body.description.trim() : null,
      typeof body.emoji === 'string' && body.emoji.trim() ? body.emoji.trim() : null,
      typeof body.imageUrl === 'string' ? body.imageUrl.trim() : null,
      typeof body.isAvailable === 'boolean' ? (body.isAvailable ? 1 : 0) : null,
      typeof body.isPreOrder === 'boolean' ? (body.isPreOrder ? 1 : 0) : null,
      body.minPoDays !== undefined ? Number(body.minPoDays) : null,
      variantsJson,
      productId,
      storeId
    )
    .run();

  if (typeof body.imageUrl === 'string') {
    await deleteOldR2Media(c, storeId, oldImageUrl, body.imageUrl.trim());
  }

  await purgeStoreCache(c, c.get('storeSlug'));

  return c.json({ ok: true });
});

app.post('/api/owner/upload', async (c) => {
  const storeId = c.get('storeId');
  if (!c.env.BUCKET) {
    return c.json({ error: 'R2 Bucket belum dikonfigurasi.' }, 501);
  }

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!file || typeof file === 'string') {
    return c.json({ error: 'File gambar wajib disertakan.' }, 400);
  }

  const allowedTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);
  if (!allowedTypes.has(file.type)) {
    return c.json({ error: 'Format gambar harus WebP, JPG, atau PNG.' }, 400);
  }
  if (file.size > 2 * 1024 * 1024) {
    return c.json({ error: 'Ukuran gambar maksimal 2 MB.' }, 400);
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
  const key = `stores/${storeId}/${crypto.randomUUID()}.${ext}`;
  await c.env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });

  return c.json({ url: `/api/media/${key}` }, 201);
});

app.delete('/api/owner/products/:id', async (c) => {
  const storeId = c.get('storeId');
  const productId = c.req.param('id');

  const existing = await c.env.DB.prepare(
    'SELECT image_url FROM products WHERE id = ? AND store_id = ? LIMIT 1'
  )
    .bind(productId, storeId)
    .first();

  await c.env.DB.prepare(
    'DELETE FROM products WHERE id = ? AND store_id = ?'
  )
    .bind(productId, storeId)
    .run();

  if (existing?.image_url) {
    await deleteOldR2Media(c, storeId, existing.image_url, '');
  }

  await purgeStoreCache(c, c.get('storeSlug'));

  return c.json({ ok: true });
});

app.patch('/api/owner/store', async (c) => {
  const storeId = c.get('storeId');
  const body = await c.req.json().catch(() => null);
  if (!body) return c.json({ error: 'Payload kosong.' }, 400);

  let oldQrisUrl = '';
  if (typeof body.qrisImageUrl === 'string') {
    const existingStore = await c.env.DB.prepare(
      'SELECT qris_image_url FROM stores WHERE id = ? LIMIT 1'
    )
      .bind(storeId)
      .first();
    oldQrisUrl = existingStore?.qris_image_url || '';
  }

  await c.env.DB.prepare(
    `UPDATE stores SET
      name = COALESCE(?, name),
      tagline = COALESCE(?, tagline),
      wa_number = COALESCE(?, wa_number),
      is_open = COALESCE(?, is_open),
      open_hours = COALESCE(?, open_hours),
      area_note = COALESCE(?, area_note),
      delivery_mode = COALESCE(?, delivery_mode),
      flat_delivery_fee = COALESCE(?, flat_delivery_fee),
      payment_note = COALESCE(?, payment_note),
      bank_name = COALESCE(?, bank_name),
      bank_account_number = COALESCE(?, bank_account_number),
      bank_account_name = COALESCE(?, bank_account_name),
      qris_image_url = COALESCE(?, qris_image_url)
    WHERE id = ?`
  )
    .bind(
      body.name ?? null,
      body.tagline ?? null,
      body.waNumber ?? null,
      typeof body.isOpen === 'boolean' ? (body.isOpen ? 1 : 0) : null,
      body.openHours ?? null,
      body.areaNote ?? null,
      body.deliveryMode ?? null,
      body.flatDeliveryFee !== undefined ? Number(body.flatDeliveryFee) : null,
      body.paymentNote ?? null,
      body.bankName ?? null,
      body.bankAccountNumber ?? null,
      body.bankAccountName ?? null,
      body.qrisImageUrl ?? null,
      storeId
    )
    .run();

  if (typeof body.qrisImageUrl === 'string') {
    await deleteOldR2Media(c, storeId, oldQrisUrl, body.qrisImageUrl.trim());
  }

  await purgeStoreCache(c, c.get('storeSlug'));

  return c.json({ ok: true });
});

app.patch('/api/owner/pin', async (c) => {
  const storeId = c.get('storeId');
  const body = await c.req.json().catch(() => null);
  const currentPin = String(body?.currentPin || '').trim();
  const newPin = String(body?.newPin || '').trim();

  if (!currentPin || newPin.length < 6) {
    return c.json({ error: 'PIN baru minimal 6 karakter.' }, 400);
  }

  const storeRow = await c.env.DB.prepare(
    'SELECT owner_pin_hash FROM stores WHERE id = ? LIMIT 1'
  )
    .bind(storeId)
    .first();

  if (!storeRow) {
    return c.json({ error: 'Toko tidak ditemukan.' }, 404);
  }

  const currentHash = await sha256Hex(currentPin);
  if (currentHash !== storeRow.owner_pin_hash) {
    return c.json({ error: 'PIN lama salah.' }, 401);
  }

  const newHash = await sha256Hex(newPin);
  await c.env.DB.prepare('UPDATE stores SET owner_pin_hash = ? WHERE id = ?')
    .bind(newHash, storeId)
    .run();

  return c.json({ ok: true });
});

// Serve static SPA assets for all non-API routes (with dedicated PWA manifest for /owner)
app.all('*', async (c) => {
  if (c.env?.ASSETS) {
    if (c.req.path === '/owner' || c.req.path.startsWith('/owner/')) {
      const indexUrl = new URL('/index.html', c.req.url);
      const res = await c.env.ASSETS.fetch(new Request(indexUrl.toString()));
      const html = await res.text();
      const ownerHtml = html
        .replace(/href="\/manifest\.webmanifest"/g, 'href="/owner-manifest.webmanifest"')
        .replace(/href="\/apple-touch-icon\.png"/g, 'href="/owner-apple-touch-icon.png"')
        .replace(/content="#DC2626"/g, 'content="#1C1917"')
        .replace(
          /<title>.*?<\/title>/,
          '<title>Pesany Owner — Dashboard Toko</title>\n    <meta name="apple-mobile-web-app-title" content="Pesany Owner" />'
        );
      return new Response(ownerHtml, {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-cache',
        },
      });
    }
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Pesany API Worker', 200);
});

export default app;
