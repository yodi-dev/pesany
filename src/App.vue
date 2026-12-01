<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { ShoppingBag, Heart, Store, LogOut, UtensilsCrossed, ClipboardList } from '@lucide/vue';
import StorefrontView from './components/StorefrontView.vue';
import OwnerDashboardView from './components/OwnerDashboardView.vue';
import OwnerLoginView from './components/OwnerLoginView.vue';
import OrderTrackView from './components/OrderTrackView.vue';
import ProductDetailModal from './components/ProductDetailModal.vue';
import CartCheckoutModal from './components/CartCheckoutModal.vue';
import { usePesanyStore } from './store/usePesanyStore';

const {
  state,
  cartCount,
  loadStorefront,
  checkOwnerSession,
  loginOwner,
  logoutOwner,
  refreshOwnerOrders,
  addToCart,
} = usePesanyStore();

const appVersion = __APP_VERSION__;
const currentPath = ref(window.location.pathname);
const currentSearch = ref(window.location.search);
const selectedProduct = ref(null);
const isCartOpen = ref(false);
const toastMessage = ref('');
let toastTimer = null;

const isOwnerRoute = computed(() =>
  currentPath.value === '/owner' || currentPath.value.startsWith('/owner/')
);

const isTrackRoute = computed(() =>
  currentPath.value === '/lacak' || currentPath.value.startsWith('/order/')
);

const trackOrderCode = computed(() => {
  if (!currentPath.value.startsWith('/order/')) return '';
  return decodeURIComponent(currentPath.value.replace(/^\/order\//, '').split('/')[0] || '');
});

const trackOrderLast4 = computed(() => {
  const params = new URLSearchParams(currentSearch.value || '');
  return (params.get('v') || '').replace(/\D/g, '').slice(-4);
});

const storeSlug = computed(() => {
  if (isOwnerRoute.value || isTrackRoute.value) return 'dapur-mbak-sari';
  const clean = currentPath.value.replace(/^\/+|\/+$/g, '');
  return clean || 'dapur-mbak-sari';
});

function navigate(path) {
  const targetUrl = new URL(path, window.location.origin);
  if (
    window.location.pathname === targetUrl.pathname &&
    window.location.search === targetUrl.search
  ) {
    return;
  }
  window.history.pushState({}, '', targetUrl.pathname + targetUrl.search);
  currentPath.value = targetUrl.pathname;
  currentSearch.value = targetUrl.search;
  initRouteData();
}

function handlePopState() {
  currentPath.value = window.location.pathname;
  currentSearch.value = window.location.search;
  initRouteData();
}

function handleVisibilityChange() {
  if (
    document.visibilityState === 'visible' &&
    isOwnerRoute.value &&
    state.ownerAuthenticated
  ) {
    refreshOwnerOrders();
  }
}

async function initRouteData() {
  if (isOwnerRoute.value) {
    await checkOwnerSession();
  } else {
    await loadStorefront(storeSlug.value);
  }
}

onMounted(() => {
  window.addEventListener('popstate', handlePopState);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  initRouteData();
});

onBeforeUnmount(() => {
  window.removeEventListener('popstate', handlePopState);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});

function showToast(msg) {
  toastMessage.value = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.value = '';
  }, 2400);
}

function handleAddToCart(payload) {
  addToCart(payload);
  showToast(`${payload.product.name} masuk keranjang`);
}

async function handleOwnerLogin(pin) {
  await loginOwner(pin, storeSlug.value);
}

async function handleOwnerLogout() {
  await logoutOwner();
  showToast('Berhasil keluar dari dashboard');
}
</script>

<template>
  <div class="min-h-dvh flex flex-col bg-stone-50 text-stone-900">
    <!-- Top Bar -->
    <header class="sticky top-0 z-40 border-b border-stone-200 bg-white">
      <div class="mx-auto max-w-4xl px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <!-- Brand -->
        <a
          href="/"
          class="flex items-center gap-2 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 rounded-xl"
          @click.prevent="navigate('/')"
        >
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white font-extrabold text-sm shadow-xs"
            aria-hidden="true"
          >
            P
          </span>
          <div class="min-w-0 leading-tight">
            <span class="block font-extrabold text-sm sm:text-base tracking-tight text-stone-900 truncate">
              Pesany
            </span>
            <span class="block text-[10px] font-semibold text-stone-500 truncate">
              {{ isOwnerRoute ? 'Dashboard Owner' : 'by Awanbeo' }}
            </span>
          </div>
        </a>

        <!-- Public Storefront Right Controls -->
        <div v-if="!isOwnerRoute" class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Buka keranjang belanja"
            class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:border-red-300 hover:text-red-600 active:scale-95 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            @click="isCartOpen = true"
          >
            <ShoppingBag class="w-4 h-4" aria-hidden="true" />
            <span
              v-if="cartCount > 0"
              class="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white tabular-nums"
            >
              {{ cartCount }}
            </span>
          </button>
        </div>

        <!-- Owner Right Controls -->
        <div v-else class="flex items-center gap-2 shrink-0">
          <a
            href="/"
            class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
            @click.prevent="navigate('/')"
          >
            <Store class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lihat Toko</span>
          </a>
          <button
            v-if="state.ownerAuthenticated"
            type="button"
            class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-stone-100 px-3 text-xs font-bold text-stone-700 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            @click="handleOwnerLogout"
          >
            <LogOut class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Main View -->
    <main class="flex-1">
      <template v-if="isOwnerRoute">
        <OwnerLoginView
          v-if="!state.ownerAuthenticated"
          :loading="state.ownerLoading"
          :error="state.ownerError"
          :is-demo-fallback="state.backendMode === 'demo'"
          @login="handleOwnerLogin"
        />
        <OwnerDashboardView
          v-else
          @notify="showToast"
        />
      </template>

      <OrderTrackView
        v-else-if="isTrackRoute"
        :initial-code="trackOrderCode"
        :initial-last4="trackOrderLast4"
      />

      <StorefrontView
        v-else
        @select-product="selectedProduct = $event"
        @open-cart="isCartOpen = true"
        @item-added="showToast"
      />
    </main>

    <!-- Footer -->
    <footer
      class="border-t border-stone-200 bg-white pt-5 px-4 text-center text-xs text-stone-500 space-y-1.5"
      :class="
        isOwnerRoute
          ? 'pb-6'
          : !isTrackRoute && cartCount > 0
            ? 'pb-40'
            : 'pb-24'
      "
    >
      <p class="inline-flex flex-wrap items-center justify-center gap-1">
        <span>Crafted with</span>
        <Heart class="w-3.5 h-3.5 text-red-600 fill-red-600 inline" aria-label="love" />
        <span>by</span>
        <a
          href="https://awanbeo.my.id"
          target="_blank"
          rel="noopener noreferrer"
          class="font-bold text-red-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 rounded"
        >
          Awanbeo
        </a>
        <span class="text-stone-400">• v{{ appVersion }}</span>
      </p>
      <div v-if="!isOwnerRoute">
        <a
          href="/owner"
          class="text-[11px] font-medium text-stone-400 hover:text-red-600 transition"
          @click.prevent="navigate('/owner')"
        >
          Masuk Dashboard Owner
        </a>
      </div>
    </footer>

    <!-- Mobile-First Bottom Navigation (Customer Views) -->
    <nav
      v-if="!isOwnerRoute"
      aria-label="Navigasi Utama"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div class="mx-auto max-w-lg grid grid-cols-2 h-16">
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-1 text-xs font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-600"
          :class="!isTrackRoute ? 'text-red-600' : 'text-stone-500 hover:text-stone-900'"
          @click="navigate('/')"
        >
          <UtensilsCrossed class="w-5 h-5" aria-hidden="true" />
          <span>Order</span>
        </button>

        <button
          type="button"
          class="relative flex flex-col items-center justify-center gap-1 text-xs font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-600"
          :class="isTrackRoute ? 'text-red-600' : 'text-stone-500 hover:text-stone-900'"
          @click="navigate('/lacak')"
        >
          <div class="relative">
            <ClipboardList class="w-5 h-5" aria-hidden="true" />
            <span
              v-if="state.recentOrders?.length"
              class="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-extrabold text-white"
            >
              {{ state.recentOrders.length }}
            </span>
          </div>
          <span>Lacak</span>
        </button>
      </div>
    </nav>

    <!-- Toast Feedback -->
    <div
      v-if="toastMessage"
      role="status"
      aria-live="polite"
      class="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-lg pointer-events-none"
    >
      {{ toastMessage }}
    </div>

    <!-- Modals -->
    <ProductDetailModal
      :product="selectedProduct"
      :is-store-open="state.store.isOpen"
      @close="selectedProduct = null"
      @add-to-cart="handleAddToCart"
    />

    <CartCheckoutModal
      :open="isCartOpen"
      @close="isCartOpen = false"
      @track-order="({ orderCode, customerWa }) => {
        const cleanCode = encodeURIComponent(String(orderCode || '').replace(/^#/, ''));
        const last4 = String(customerWa || '').replace(/\D/g, '').slice(-4);
        navigate(`/order/${cleanCode}${last4 ? `?v=${last4}` : ''}`);
      }"
    />
  </div>
</template>
