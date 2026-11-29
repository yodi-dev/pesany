<script setup>
import { ref, computed } from 'vue';
import { Utensils, LayoutDashboard, ShoppingBag, Heart } from '@lucide/vue';
import StorefrontView from './components/StorefrontView.vue';
import OwnerDashboardView from './components/OwnerDashboardView.vue';
import ProductDetailModal from './components/ProductDetailModal.vue';
import CartCheckoutModal from './components/CartCheckoutModal.vue';
import { usePesanyStore } from './store/usePesanyStore';

const { state, cartCount, addToCart } = usePesanyStore();
const appVersion = __APP_VERSION__;

const mode = ref('storefront'); // 'storefront' | 'owner'
const selectedProduct = ref(null);
const isCartOpen = ref(false);
const toastMessage = ref('');
let toastTimer = null;

const pendingCount = computed(() =>
  state.orders.filter((o) => ['pending', 'processing'].includes(o.status)).length
);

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
</script>

<template>
  <div class="min-h-dvh flex flex-col bg-stone-50 text-stone-900">
    <!-- Single-row Top Bar (unbreakable on 320px-375px mobile) -->
    <header class="sticky top-0 z-40 border-b border-stone-200 bg-white">
      <div class="mx-auto max-w-4xl px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <!-- Brand -->
        <div class="flex items-center gap-2 min-w-0">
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
              by Awanbeo
            </span>
          </div>
        </div>

        <!-- Controls -->
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <nav aria-label="Mode Tampilan" class="inline-flex items-center rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold whitespace-nowrap transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              :class="
                mode === 'storefront'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              "
              @click="mode = 'storefront'"
            >
              <Utensils class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Menu</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold whitespace-nowrap transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              :class="
                mode === 'owner'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              "
              @click="mode = 'owner'"
            >
              <LayoutDashboard class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Owner</span>
              <span
                v-if="pendingCount > 0"
                class="rounded-full px-1.5 py-0.5 text-[10px] leading-none font-extrabold tabular-nums"
                :class="mode === 'owner' ? 'bg-white text-red-600' : 'bg-red-600 text-white'"
              >
                {{ pendingCount }}
              </span>
            </button>
          </nav>

          <button
            v-if="mode === 'storefront'"
            type="button"
            aria-label="Buka keranjang belanja"
            class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:border-red-300 hover:text-red-600 active:scale-95 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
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
      </div>
    </header>

    <!-- Main View -->
    <main class="flex-1">
      <StorefrontView
        v-if="mode === 'storefront'"
        @select-product="selectedProduct = $event"
        @open-cart="isCartOpen = true"
        @item-added="showToast"
      />
      <OwnerDashboardView v-else />
    </main>

    <!-- Footer -->
    <footer
      class="border-t border-stone-200 bg-white py-5 px-4 text-center text-xs text-stone-500"
      :class="mode === 'storefront' && cartCount > 0 ? 'pb-24' : 'pb-6'"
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
    </footer>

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
    />
  </div>
</template>
