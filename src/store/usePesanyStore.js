import { reactive, computed, watch } from 'vue';
import { api } from '../services/api';
import { compressImageToWebP, fileToDataUrl } from '../utils/imageCompress';

const STORAGE_KEY = 'pesany_prototype_v1';
const DEFAULT_SLUG = 'dapur-mbak-sari';

const defaultStoreSettings = {
  slug: DEFAULT_SLUG,
  name: 'Dapur Mbak Sari',
  tagline: 'Dimsum, Mie Pedas, Donat & Cake Custom Desa',
  waNumber: '081234567890',
  isOpen: true,
  openHours: '09.00 - 20.00 WIB',
  areaNote: 'Gratis antar area desa & sekitar (±3 km)',
  deliveryMode: 'included', // 'included' | 'flat' | 'wa_confirm'
  flatDeliveryFee: 3000,
  paymentNote: 'Kirim bukti transfer saat konfirmasi ke WhatsApp ya kak',
  bankName: 'BRI',
  bankAccountNumber: '1234-5678-9012',
  bankAccountName: 'Sari Rahayu',
  qrisImageUrl: '',
};

const defaultCategories = [
  { id: 'all', name: 'Semua' },
  { id: 'dimsum', name: 'Dimsum' },
  { id: 'mie', name: 'Mie' },
  { id: 'donat', name: 'Donat' },
  { id: 'custom', name: 'Paket & Custom' },
];

const defaultProducts = [
  {
    id: 'prod-dimsum-ori',
    categoryId: 'dimsum',
    name: 'Dimsum Ayam Udang Ori',
    description: 'Dimsum lembut isi ayam & udang segar, lengkap dengan saus chili oil & saus sambal.',
    price: 15000,
    emoji: '🥟',
    bgClass: 'from-red-50 to-orange-50',
    isAvailable: true,
    isPreOrder: false,
    minPoDays: 0,
    variants: [
      { id: 'v1', name: 'Isi 5 pcs', price: 15000 },
      { id: 'v2', name: 'Isi 10 pcs', price: 28000 },
      { id: 'v3', name: 'Isi 15 pcs', price: 40000 },
    ],
  },
  {
    id: 'prod-dimsum-mentai',
    categoryId: 'dimsum',
    name: 'Dimsum Mentai Lumer',
    description: 'Dimsum ayam disiram saus mentai creamy lalu di-torch hingga harum smokey.',
    price: 20000,
    emoji: '🔥',
    bgClass: 'from-rose-50 to-amber-50',
    isAvailable: true,
    isPreOrder: false,
    minPoDays: 0,
    variants: [
      { id: 'v1', name: 'Isi 5 pcs', price: 20000 },
      { id: 'v2', name: 'Isi 10 pcs', price: 38000 },
    ],
  },
  {
    id: 'prod-mie-nyemek',
    categoryId: 'mie',
    name: 'Mie Nyemek Pedas Manis',
    description: 'Mie kuah kental gurih pedas dengan topping ayam suwir, telur, sawi, dan pangsit.',
    price: 14000,
    emoji: '🍜',
    bgClass: 'from-red-50 to-rose-50',
    isAvailable: true,
    isPreOrder: false,
    minPoDays: 0,
    variants: [
      { id: 'v1', name: 'Level 1 (Sedang)', price: 14000 },
      { id: 'v2', name: 'Level 3 (Pedas)', price: 14000 },
      { id: 'v3', name: 'Level 5 (Ekstra)', price: 16000 },
    ],
  },
  {
    id: 'prod-mie-bakso',
    categoryId: 'mie',
    name: 'Mie Ayam Bakso Komplit',
    description: 'Mie ayam bumbu rempah rumahan dengan bakso urat & kuah kaldu gurih.',
    price: 16000,
    emoji: '🍲',
    bgClass: 'from-amber-50 to-orange-50',
    isAvailable: true,
    isPreOrder: false,
    minPoDays: 0,
    variants: [],
  },
  {
    id: 'prod-donat-gula',
    categoryId: 'donat',
    name: 'Donat Kentang Gula Halus',
    description: 'Donat kentang empuk mengembang, taburan gula dingin klasik favorit keluarga.',
    price: 18000,
    emoji: '🍩',
    bgClass: 'from-orange-50 to-yellow-50',
    isAvailable: true,
    isPreOrder: false,
    minPoDays: 0,
    variants: [
      { id: 'v1', name: 'Box Isi 6', price: 18000 },
      { id: 'v2', name: 'Box Isi 12', price: 34000 },
    ],
  },
  {
    id: 'prod-donat-glaze',
    categoryId: 'donat',
    name: 'Donat Cokelat Meses & Keju',
    description: 'Donat kentang lembut dengan topping glaze cokelat lumer, meses, dan keju parut.',
    price: 22000,
    emoji: '🍫',
    bgClass: 'from-rose-50 to-orange-50',
    isAvailable: false,
    isPreOrder: false,
    minPoDays: 0,
    variants: [
      { id: 'v1', name: 'Box Isi 6', price: 22000 },
      { id: 'v2', name: 'Box Isi 12', price: 42000 },
    ],
  },
  {
    id: 'prod-cake-dimsum',
    categoryId: 'custom',
    name: 'Cake Ultah Dimsum (Custom)',
    description: 'Susunan dimsum bertingkat ala kue ulang tahun! Free topper "Happy Birthday", lilin & saus mentai/chili oil.',
    price: 75000,
    emoji: '🎂',
    bgClass: 'from-red-100 to-rose-50',
    isAvailable: true,
    isPreOrder: true,
    minPoDays: 1,
    variants: [
      { id: 'v1', name: 'Mini (15 pcs)', price: 75000 },
      { id: 'v2', name: 'Medium (25 pcs)', price: 120000 },
      { id: 'v3', name: 'Large (40 pcs)', price: 185000 },
    ],
  },
  {
    id: 'prod-tampah-dimsum',
    categoryId: 'custom',
    name: 'Paket Dimsum Tampah Hajatan',
    description: 'Cocok untuk arisan, pengajian, atau kumpul keluarga. Bisa campur varian ayam, udang & nori.',
    price: 140000,
    emoji: '🍱',
    bgClass: 'from-amber-50 to-red-50',
    isAvailable: true,
    isPreOrder: true,
    minPoDays: 2,
    variants: [
      { id: 'v1', name: 'Tampah 50 pcs', price: 140000 },
      { id: 'v2', name: 'Tampah 100 pcs', price: 270000 },
    ],
  },
];

const now = Date.now();
const defaultOrders = [
  {
    id: 'ord-101',
    orderCode: '#PSN-001',
    customerName: 'Mbak Rina',
    customerWa: '081398765432',
    deliveryType: 'delivery',
    addressDetail: 'Dusun Krajan RT 02 / RW 01',
    addressLandmark: 'Rumah cat hijau sebelah Mushola Al-Ikhlas',
    scheduleType: 'scheduled',
    scheduledAt: 'Besok, 16:00 WIB',
    paymentMethod: 'Transfer / QRIS',
    subtotal: 120000,
    deliveryFee: 0,
    totalAmount: 120000,
    notes: 'Tolong kasih topper tulisan: HBD Mas Dimas ke-24 ya mbak',
    status: 'pending',
    createdAt: new Date(now - 15 * 60 * 1000).toISOString(),
    items: [
      {
        productId: 'prod-cake-dimsum',
        productName: 'Cake Ultah Dimsum (Custom)',
        variantName: 'Medium (25 pcs)',
        unitPrice: 120000,
        qty: 1,
        notes: 'Saus mentai + chili oil dipisah',
      },
    ],
  },
];

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        backendMode: 'checking', // 'checking' | 'cloud' | 'demo'
        storeLoading: false,
        ownerAuthenticated: false,
        ownerLoading: false,
        ownerError: '',
        ordersLoading: false,
        store: { ...defaultStoreSettings, ...(parsed.store || {}) },
        categories: parsed.categories?.length ? parsed.categories : defaultCategories,
        products: parsed.products?.length ? parsed.products : defaultProducts,
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        recentOrders: Array.isArray(parsed.recentOrders) ? parsed.recentOrders : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : defaultOrders,
        orderSeq: parsed.orderSeq || 2,
      };
    }
  } catch (err) {
    console.warn('Gagal membaca state Pesany dari localStorage:', err);
  }
  return {
    backendMode: 'checking',
    storeLoading: false,
    ownerAuthenticated: false,
    ownerLoading: false,
    ownerError: '',
    ordersLoading: false,
    store: { ...defaultStoreSettings },
    categories: [...defaultCategories],
    products: [...defaultProducts],
    cart: [],
    recentOrders: [],
    orders: [...defaultOrders],
    orderSeq: 2,
  };
}

const state = reactive(loadInitialState());

watch(
  () => ({
    cart: state.cart,
    recentOrders: state.recentOrders,
    store: state.store,
    categories: state.categories,
    products: state.products,
    orders: state.orders,
    orderSeq: state.orderSeq,
  }),
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
    } catch (err) {
      console.warn('Gagal menyimpan state Pesany:', err);
    }
  },
  { deep: true }
);

export function usePesanyStore() {
  const cartCount = computed(() =>
    state.cart.reduce((sum, item) => sum + item.qty, 0)
  );

  const cartSubtotal = computed(() =>
    state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0)
  );

  const hasPreOrderInCart = computed(() =>
    state.cart.some((item) => item.isPreOrder)
  );

  const ownerCategories = computed(() =>
    state.categories.filter((c) => c.id !== 'all')
  );

  async function loadStorefront(slug = DEFAULT_SLUG) {
    state.storeLoading = true;
    try {
      const data = await api.getStore(slug);
      state.store = { ...defaultStoreSettings, ...data.store };
      state.categories = data.categories;
      state.products = data.products;
      state.backendMode = 'cloud';
    } catch (err) {
      // Fallback gracefully when running Vite-only without Wrangler D1
      if (!err.status || err.status >= 500 || err.status === 404) {
        state.backendMode = 'demo';
      }
    } finally {
      state.storeLoading = false;
    }
  }

  async function checkOwnerSession() {
    state.ownerLoading = true;
    state.ownerError = '';
    try {
      const data = await api.getOwnerMe();
      state.store = { ...defaultStoreSettings, ...data.store };
      if (Array.isArray(data.categories)) {
        state.categories = [{ id: 'all', name: 'Semua' }, ...data.categories];
      }
      state.products = data.products;
      state.ownerAuthenticated = true;
      state.backendMode = 'cloud';
      await refreshOwnerOrders();
    } catch (err) {
      if (err.status === 401) {
        state.ownerAuthenticated = false;
        state.backendMode = 'cloud';
      } else {
        state.backendMode = 'demo';
      }
    } finally {
      state.ownerLoading = false;
    }
  }

  async function loginOwner(pin, slug = state.store.slug || DEFAULT_SLUG) {
    state.ownerLoading = true;
    state.ownerError = '';
    try {
      if (state.backendMode === 'demo') {
        if (pin !== '123456') {
          state.ownerError = 'PIN salah (mode lokal gunakan 123456).';
          return false;
        }
        state.ownerAuthenticated = true;
        return true;
      }

      const data = await api.ownerLogin(slug, pin);
      state.store = { ...defaultStoreSettings, ...data.store };
      state.ownerAuthenticated = true;
      await checkOwnerSession();
      return true;
    } catch (err) {
      if (!err.status || err.status >= 500) {
        state.backendMode = 'demo';
        if (pin === '123456') {
          state.ownerAuthenticated = true;
          return true;
        }
      }
      state.ownerError = err.message || 'PIN salah. Coba lagi.';
      return false;
    } finally {
      state.ownerLoading = false;
    }
  }

  async function logoutOwner() {
    if (state.backendMode === 'cloud') {
      await api.ownerLogout().catch(() => {});
    }
    state.ownerAuthenticated = false;
  }

  async function refreshOwnerOrders(status = 'all') {
    if (state.backendMode !== 'cloud' || !state.ownerAuthenticated) return;
    state.ordersLoading = true;
    try {
      const data = await api.getOwnerOrders(status);
      state.orders = data.orders || [];
    } finally {
      state.ordersLoading = false;
    }
  }

  function addToCart({ product, variant, qty = 1, notes = '' }) {
    const variantId = variant?.id || 'default';
    const variantName = variant?.name || '';
    const unitPrice = variant?.price ?? product.price;
    const cleanNotes = notes.trim();

    const existing = state.cart.find(
      (item) =>
        item.productId === product.id &&
        item.variantId === variantId &&
        item.notes === cleanNotes
    );

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key: `${product.id}-${variantId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: product.id,
        productName: product.name,
        emoji: product.emoji || '🍽️',
        variantId,
        variantName,
        unitPrice,
        qty,
        notes: cleanNotes,
        isPreOrder: Boolean(product.isPreOrder),
      });
    }
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((item) => item.key === key);
    if (idx === -1) return;
    const nextQty = state.cart[idx].qty + delta;
    if (nextQty <= 0) {
      state.cart.splice(idx, 1);
    } else {
      state.cart[idx].qty = nextQty;
    }
  }

  function removeFromCart(key) {
    const idx = state.cart.findIndex((item) => item.key === key);
    if (idx !== -1) state.cart.splice(idx, 1);
  }

  function clearCart() {
    state.cart.splice(0, state.cart.length);
  }

  function saveRecentOrder(order) {
    const last4 = String(order.customerWa || '').replace(/\D/g, '').slice(-4);
    const entry = {
      orderCode: order.orderCode,
      last4,
      totalAmount: order.totalAmount,
      createdAt: order.createdAt,
    };
    state.recentOrders = [
      entry,
      ...state.recentOrders.filter((r) => r.orderCode !== entry.orderCode),
    ].slice(0, 5);
  }

  function generateDemoOrderCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    return `#PSN-${suffix}`;
  }

  async function placeOrder(checkoutData) {
    const payload = {
      customerName: checkoutData.customerName.trim(),
      customerWa: checkoutData.customerWa.trim(),
      deliveryType: checkoutData.deliveryType,
      addressDetail:
        checkoutData.deliveryType === 'delivery'
          ? checkoutData.addressDetail.trim()
          : '',
      addressLandmark:
        checkoutData.deliveryType === 'delivery'
          ? checkoutData.addressLandmark.trim()
          : '',
      scheduleType: checkoutData.scheduleType,
      scheduledAt:
        checkoutData.scheduleType === 'scheduled'
          ? checkoutData.scheduledAt.trim()
          : '',
      paymentMethod: checkoutData.paymentMethod,
      notes: checkoutData.notes.trim(),
      items: state.cart.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        variantId: item.variantId,
        variantName: item.variantName,
        unitPrice: item.unitPrice,
        qty: item.qty,
        notes: item.notes,
      })),
    };

    if (state.backendMode === 'cloud') {
      const data = await api.createOrder(state.store.slug || DEFAULT_SLUG, payload);
      clearCart();
      saveRecentOrder(data.order);
      return data.order;
    }

    // Demo fallback
    const deliveryFee =
      payload.deliveryType === 'delivery' && state.store.deliveryMode === 'flat'
        ? Number(state.store.flatDeliveryFee || 0)
        : 0;
    const subtotal = cartSubtotal.value;
    const newOrder = {
      id: `ord-${Date.now()}`,
      orderCode: generateDemoOrderCode(),
      ...payload,
      subtotal,
      deliveryFee,
      totalAmount: subtotal + deliveryFee,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    state.orders.unshift(newOrder);
    clearCart();
    saveRecentOrder(newOrder);
    return newOrder;
  }

  async function updateOrderStatus(orderId, newStatus) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const prev = order.status;
    order.status = newStatus;
    if (state.backendMode === 'cloud') {
      try {
        await api.updateOrderStatus(orderId, newStatus);
      } catch (err) {
        order.status = prev;
        throw err;
      }
    }
  }

  async function toggleProductAvailability(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    prod.isAvailable = !prod.isAvailable;
    if (state.backendMode === 'cloud') {
      try {
        await api.updateProduct(productId, { isAvailable: prod.isAvailable });
      } catch (err) {
        prod.isAvailable = !prod.isAvailable;
        throw err;
      }
    }
  }

  async function addProduct(productInput) {
    const cleanVariants = Array.isArray(productInput.variants)
      ? productInput.variants
          .filter((v) => v && String(v.name || '').trim() && Number(v.price) > 0)
          .map((v, idx) => ({
            id: v.id || `v${idx + 1}`,
            name: String(v.name).trim(),
            price: Number(v.price),
          }))
      : [];

    if (state.backendMode === 'cloud') {
      const data = await api.createProduct({
        name: productInput.name.trim(),
        categoryId: productInput.categoryId || 'dimsum',
        price: Number(productInput.price) || 0,
        description: productInput.description.trim(),
        emoji: productInput.emoji || '🥟',
        imageUrl: productInput.imageUrl || '',
        isPreOrder: Boolean(productInput.isPreOrder),
        minPoDays: Number(productInput.minPoDays || 1),
        variants: cleanVariants,
      });
      state.products.unshift(data.product);
      return;
    }

    state.products.unshift({
      id: `prod-${Date.now()}`,
      categoryId: productInput.categoryId || 'dimsum',
      name: productInput.name.trim(),
      description: productInput.description.trim(),
      price: Number(productInput.price) || 0,
      emoji: productInput.emoji || '🥟',
      bgClass: 'from-red-50 to-orange-50',
      imageUrl: productInput.imageUrl || '',
      isAvailable: true,
      isPreOrder: Boolean(productInput.isPreOrder),
      minPoDays: Number(productInput.minPoDays || 1),
      variants: cleanVariants,
    });
  }

  async function uploadProductImage(file) {
    const compressed = await compressImageToWebP(file);
    if (state.backendMode === 'cloud') {
      const data = await api.uploadImage(compressed);
      return data.url;
    }
    return fileToDataUrl(compressed);
  }

  async function updateProduct(productId, updates) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    const prev = { ...prod };
    Object.assign(prod, updates);
    if (state.backendMode === 'cloud') {
      try {
        await api.updateProduct(productId, updates);
      } catch (err) {
        Object.assign(prod, prev);
        throw err;
      }
    }
  }

  async function changeOwnerPin(currentPin, newPin) {
    if (state.backendMode === 'cloud') {
      await api.changeOwnerPin(currentPin, newPin);
    }
  }

  async function addCategory(name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Nama kategori wajib diisi.');
    if (state.backendMode === 'cloud') {
      const data = await api.createCategory(cleanName);
      state.categories.push(data.category);
      return data.category;
    }
    const cat = { id: `cat-${Date.now()}`, name: cleanName };
    state.categories.push(cat);
    return cat;
  }

  async function updateCategory(categoryId, name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Nama kategori wajib diisi.');
    const cat = state.categories.find((c) => c.id === categoryId);
    if (!cat) return;
    const prev = cat.name;
    cat.name = cleanName;
    if (state.backendMode === 'cloud') {
      try {
        await api.updateCategory(categoryId, cleanName);
      } catch (err) {
        cat.name = prev;
        throw err;
      }
    }
  }

  async function deleteCategory(categoryId) {
    if (state.backendMode === 'cloud') {
      await api.deleteCategory(categoryId);
    } else {
      const used = state.products.some((p) => p.categoryId === categoryId);
      if (used) {
        throw new Error(
          'Masih ada menu di kategori ini. Pindahkan atau hapus menunya terlebih dahulu.'
        );
      }
    }
    const idx = state.categories.findIndex((c) => c.id === categoryId);
    if (idx !== -1) state.categories.splice(idx, 1);
  }

  async function updateProductImage(productId, imageUrl) {
    return updateProduct(productId, { imageUrl });
  }

  async function trackOrder(orderCode, last4, slug = state.store.slug || DEFAULT_SLUG) {
    const clean = String(orderCode || '').replace(/^#/, '').trim();
    const cleanLast4 = String(last4 || '').replace(/\D/g, '').slice(-4);
    if (!clean) throw new Error('Kode order wajib diisi.');
    if (cleanLast4.length !== 4) {
      throw new Error('Masukkan 4 digit terakhir nomor WhatsApp pemesan.');
    }

    if (state.backendMode === 'cloud') {
      const data = await api.trackOrder(slug, clean, cleanLast4);
      return data.order;
    }

    const matched = state.orders.find((o) => {
      const codeMatch =
        o.orderCode.replace(/^#/, '').toUpperCase() === clean.toUpperCase();
      const waLast4 = String(o.customerWa || '').replace(/\D/g, '').slice(-4);
      return codeMatch && waLast4 === cleanLast4;
    });
    if (!matched) {
      throw new Error('Kode order atau 4 digit terakhir WA tidak cocok.');
    }
    return {
      orderCode: matched.orderCode,
      customerFirstName: String(matched.customerName || '').split(' ')[0],
      deliveryType: matched.deliveryType,
      scheduleType: matched.scheduleType,
      scheduledAt: matched.scheduledAt,
      totalAmount: matched.totalAmount,
      status: matched.status,
      createdAt: matched.createdAt,
      storeName: state.store.name,
      storeWaNumber: state.store.waNumber,
      items: matched.items,
    };
  }

  async function deleteProduct(productId) {
    const idx = state.products.findIndex((p) => p.id === productId);
    if (idx === -1) return;
    const removed = state.products.splice(idx, 1)[0];
    if (state.backendMode === 'cloud') {
      try {
        await api.deleteProduct(productId);
      } catch (err) {
        state.products.splice(idx, 0, removed);
        throw err;
      }
    }
  }

  async function saveStoreSettings() {
    if (state.backendMode === 'cloud') {
      await api.updateStore({
        name: state.store.name,
        tagline: state.store.tagline,
        waNumber: state.store.waNumber,
        isOpen: state.store.isOpen,
        openHours: state.store.openHours,
        areaNote: state.store.areaNote,
        deliveryMode: state.store.deliveryMode,
        flatDeliveryFee: state.store.flatDeliveryFee,
        paymentNote: state.store.paymentNote,
        bankName: state.store.bankName,
        bankAccountNumber: state.store.bankAccountNumber,
        bankAccountName: state.store.bankAccountName,
        qrisImageUrl: state.store.qrisImageUrl,
      });
    }
  }

  function resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = loadInitialState();
    state.store = fresh.store;
    state.categories = fresh.categories;
    state.products = fresh.products;
    state.cart = fresh.cart;
    state.orders = fresh.orders;
    state.orderSeq = fresh.orderSeq;
  }

  return {
    state,
    cartCount,
    cartSubtotal,
    hasPreOrderInCart,
    ownerCategories,
    loadStorefront,
    checkOwnerSession,
    loginOwner,
    logoutOwner,
    refreshOwnerOrders,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    updateOrderStatus,
    toggleProductAvailability,
    addProduct,
    updateProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    uploadProductImage,
    updateProductImage,
    changeOwnerPin,
    trackOrder,
    deleteProduct,
    saveStoreSettings,
    resetDemoData,
  };
}
