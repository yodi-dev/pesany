import { reactive, computed, watch } from 'vue';

const STORAGE_KEY = 'pesany_prototype_v1';

const defaultStoreSettings = {
  name: 'Dapur Mbak Sari',
  tagline: 'Dimsum, Mie Pedas, Donat & Cake Custom Desa',
  waNumber: '081234567890',
  isOpen: true,
  openHours: '09.00 - 20.00 WIB',
  areaNote: 'Gratis antar area desa & sekitar (±3 km)',
  deliveryMode: 'included', // 'included' | 'flat' | 'wa_confirm'
  flatDeliveryFee: 3000,
  paymentNote: 'BRI 1234-5678-9012 a.n. Sari Rahayu (atau QRIS saat diantar)',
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
  {
    id: 'ord-102',
    orderCode: '#PSN-002',
    customerName: 'Mas Bagus',
    customerWa: '085211223344',
    deliveryType: 'delivery',
    addressDetail: 'Dusun Suka Maju RT 04 / RW 02',
    addressLandmark: 'Depan warung sembako Bu Yanti, pagar hitam',
    scheduleType: 'now',
    scheduledAt: '',
    paymentMethod: 'COD (Bayar di Tempat)',
    subtotal: 42000,
    deliveryFee: 0,
    totalAmount: 42000,
    notes: '',
    status: 'delivering',
    createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
    items: [
      {
        productId: 'prod-dimsum-ori',
        productName: 'Dimsum Ayam Udang Ori',
        variantName: 'Isi 10 pcs',
        unitPrice: 28000,
        qty: 1,
        notes: '',
      },
      {
        productId: 'prod-mie-nyemek',
        productName: 'Mie Nyemek Pedas Manis',
        variantName: 'Level 3 (Pedas)',
        unitPrice: 14000,
        qty: 1,
        notes: 'Tidak pakai sawi',
      },
    ],
  },
  {
    id: 'ord-103',
    orderCode: '#PSN-003',
    customerName: 'Bu Ani',
    customerWa: '087855667788',
    deliveryType: 'pickup',
    addressDetail: '',
    addressLandmark: '',
    scheduleType: 'now',
    scheduledAt: '',
    paymentMethod: 'COD (Bayar di Tempat)',
    subtotal: 34000,
    deliveryFee: 0,
    totalAmount: 34000,
    notes: 'Diambil anak saya pulang sekolah',
    status: 'completed',
    createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
    items: [
      {
        productId: 'prod-donat-gula',
        productName: 'Donat Kentang Gula Halus',
        variantName: 'Box Isi 12',
        unitPrice: 34000,
        qty: 1,
        notes: '',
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
        store: { ...defaultStoreSettings, ...(parsed.store || {}) },
        categories: parsed.categories?.length ? parsed.categories : defaultCategories,
        products: parsed.products?.length ? parsed.products : defaultProducts,
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : defaultOrders,
        orderSeq: parsed.orderSeq || 4,
      };
    }
  } catch (err) {
    console.warn('Gagal membaca state Pesany dari localStorage:', err);
  }
  return {
    store: { ...defaultStoreSettings },
    categories: [...defaultCategories],
    products: [...defaultProducts],
    cart: [],
    orders: [...defaultOrders],
    orderSeq: 4,
  };
}

const state = reactive(loadInitialState());

watch(
  () => state,
  (newVal) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newVal));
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

  function placeOrder(checkoutData) {
    const codeNum = String(state.orderSeq).padStart(3, '0');
    state.orderSeq += 1;

    const deliveryFee =
      checkoutData.deliveryType === 'delivery' && state.store.deliveryMode === 'flat'
        ? Number(state.store.flatDeliveryFee || 0)
        : 0;

    const subtotal = cartSubtotal.value;
    const newOrder = {
      id: `ord-${Date.now()}`,
      orderCode: `#PSN-${codeNum}`,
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
      subtotal,
      deliveryFee,
      totalAmount: subtotal + deliveryFee,
      notes: checkoutData.notes.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      items: state.cart.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        variantName: item.variantName,
        unitPrice: item.unitPrice,
        qty: item.qty,
        notes: item.notes,
      })),
    };

    state.orders.unshift(newOrder);
    clearCart();
    return newOrder;
  }

  function updateOrderStatus(orderId, newStatus) {
    const order = state.orders.find((o) => o.id === orderId);
    if (order) {
      order.status = newStatus;
    }
  }

  function toggleProductAvailability(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (prod) {
      prod.isAvailable = !prod.isAvailable;
    }
  }

  function addProduct(productInput) {
    state.products.unshift({
      id: `prod-${Date.now()}`,
      categoryId: productInput.categoryId || 'dimsum',
      name: productInput.name.trim(),
      description: productInput.description.trim(),
      price: Number(productInput.price) || 0,
      emoji: productInput.emoji || '🥟',
      bgClass: 'from-red-50 to-orange-50',
      isAvailable: true,
      isPreOrder: Boolean(productInput.isPreOrder),
      minPoDays: Number(productInput.minPoDays || 1),
      variants: [],
    });
  }

  function deleteProduct(productId) {
    const idx = state.products.findIndex((p) => p.id === productId);
    if (idx !== -1) state.products.splice(idx, 1);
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
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    updateOrderStatus,
    toggleProductAvailability,
    addProduct,
    deleteProduct,
    resetDemoData,
  };
}
