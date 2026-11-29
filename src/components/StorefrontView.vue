<script setup>
import { ref, computed } from 'vue';
import {
  Search,
  Clock,
  MapPin,
  ShoppingBag,
  Plus,
  Sparkles,
  Store,
} from '@lucide/vue';
import { usePesanyStore } from '../store/usePesanyStore';
import { formatRupiah } from '../utils/format';

const emit = defineEmits(['select-product', 'open-cart', 'item-added']);

const { state, cartCount, cartSubtotal, addToCart } = usePesanyStore();

const activeCategory = ref('all');
const searchQuery = ref('');

const filteredProducts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return state.products.filter((prod) => {
    const matchCategory =
      activeCategory.value === 'all' || prod.categoryId === activeCategory.value;
    const matchSearch =
      !q ||
      prod.name.toLowerCase().includes(q) ||
      prod.description.toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });
});

function quickAdd(product) {
  if (!state.store.isOpen || !product.isAvailable) return;
  if (product.variants?.length || product.isPreOrder) {
    emit('select-product', product);
    return;
  }
  addToCart({ product, variant: null, qty: 1, notes: '' });
  emit('item-added', `${product.name} masuk keranjang`);
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 pt-4 pb-10 space-y-4">
    <!-- Store Hero Card (Chili Red, self-contained without overlapping header or search) -->
    <section class="rounded-2xl bg-gradient-to-br from-red-600 via-red-600 to-rose-700 p-5 text-white shadow-sm">
      <div class="flex items-start justify-between gap-3">
        <div class="space-y-1.5">
          <div class="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <span
              class="h-2 w-2 rounded-full"
              :class="state.store.isOpen ? 'bg-emerald-300 motion-safe:animate-pulse' : 'bg-stone-300'"
            />
            <span>{{ state.store.isOpen ? 'Buka • Siap Terima Pesanan' : 'Toko Sedang Tutup' }}</span>
          </div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">
            {{ state.store.name }}
          </h1>
          <p class="text-sm text-red-100">
            {{ state.store.tagline }}
          </p>
        </div>
        <div class="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
          <Store class="w-6 h-6" aria-hidden="true" />
        </div>
      </div>

      <div class="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-red-50">
        <span class="inline-flex items-center gap-1.5">
          <Clock class="w-3.5 h-3.5 text-red-200" aria-hidden="true" />
          {{ state.store.openHours }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <MapPin class="w-3.5 h-3.5 text-red-200" aria-hidden="true" />
          {{ state.store.areaNote }}
        </span>
      </div>
    </section>

    <!-- Search Bar -->
    <search>
      <div class="relative">
        <Search class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" aria-hidden="true" />
        <label for="menu-search" class="sr-only">Cari menu makanan</label>
        <input
          id="menu-search"
          v-model="searchQuery"
          type="search"
          placeholder="Cari dimsum, mie nyemek, cake ultah..."
          class="w-full min-h-12 rounded-2xl border border-stone-200 bg-white pl-10 pr-4 text-sm text-stone-900 shadow-xs placeholder:text-stone-400 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
        />
      </div>
    </search>

      <!-- Closed Store Notice -->
      <div
        v-if="!state.store.isOpen"
        class="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
      >
        <Store class="w-5 h-5 text-red-600 shrink-0" />
        <p>
          Maaf, toko sedang tutup sementara. Kamu tetap bisa melihat daftar menu untuk pesan nanti saat buka ({{ state.store.openHours }}).
        </p>
      </div>

      <!-- Category Filter Pills -->
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Kategori Menu">
        <button
          v-for="cat in state.categories"
          :key="cat.id"
          type="button"
          role="tab"
          :aria-selected="activeCategory === cat.id"
          class="shrink-0 min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition cursor-pointer"
          :class="
            activeCategory === cat.id
              ? 'bg-red-600 text-white shadow-sm'
              : 'bg-white text-stone-700 border border-stone-200 hover:border-red-300 hover:text-red-700'
          "
          @click="activeCategory = cat.id"
        >
          {{ cat.name }}
        </button>
      </div>

      <!-- Product List -->
      <div v-if="filteredProducts.length === 0" class="rounded-2xl bg-white border border-stone-200 p-10 text-center space-y-2">
        <p class="text-3xl" aria-hidden="true">🍽️</p>
        <p class="font-bold text-stone-800">Menu tidak ditemukan</p>
        <p class="text-sm text-stone-500">Coba kata kunci lain atau pilih kategori "Semua".</p>
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <article
          v-for="product in filteredProducts"
          :key="product.id"
          class="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs hover:border-red-200 hover:shadow-md transition"
          :class="{ 'opacity-65': !product.isAvailable }"
        >
          <div
            class="flex gap-3.5 cursor-pointer"
            @click="emit('select-product', product)"
          >
            <!-- Food Visual -->
            <div
              class="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br overflow-hidden"
              :class="product.bgClass || 'from-red-50 to-orange-50'"
            >
              <span class="text-4xl select-none transition-transform group-hover:scale-110" aria-hidden="true">
                {{ product.emoji || '🍽️' }}
              </span>
              <span
                v-if="!product.isAvailable"
                class="absolute inset-x-0 bottom-0 bg-stone-900/75 py-0.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
              >
                Habis
              </span>
            </div>

            <!-- Info -->
            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  v-if="product.isPreOrder"
                  class="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800"
                >
                  <Sparkles class="w-3 h-3" />
                  PO H-{{ product.minPoDays || 1 }}
                </span>
              </div>

              <h2 class="font-bold text-sm sm:text-base text-stone-900 leading-snug line-clamp-2">
                {{ product.name }}
              </h2>
              <p class="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                {{ product.description }}
              </p>
            </div>
          </div>

          <!-- Bottom Price & Action -->
          <div class="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
            <div>
              <p class="text-xs text-stone-400" v-if="product.variants?.length">Mulai dari</p>
              <p class="text-sm sm:text-base font-extrabold text-red-600 tabular-nums">
                {{ formatRupiah(product.price) }}
              </p>
            </div>

            <button
              type="button"
              :disabled="!product.isAvailable || !state.store.isOpen"
              class="min-h-10 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer"
              :class="
                product.isAvailable && state.store.isOpen
                  ? 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
                  : 'bg-stone-200 text-stone-500 cursor-not-allowed'
              "
              @click="quickAdd(product)"
            >
              <Plus class="w-4 h-4" />
              <span>{{ product.variants?.length || product.isPreOrder ? 'Pilih' : 'Tambah' }}</span>
            </button>
          </div>
        </article>
      </div>

    <!-- Sticky Floating Cart Bar -->
    <div
      v-if="cartCount > 0"
      class="fixed inset-x-0 bottom-0 z-30 p-3 sm:p-4 pointer-events-none"
    >
      <div class="mx-auto max-w-lg pointer-events-auto">
        <button
          type="button"
          class="w-full min-h-14 flex items-center justify-between rounded-2xl bg-red-600 px-5 py-3 text-white shadow-xl shadow-red-600/25 hover:bg-red-700 transition cursor-pointer"
          @click="emit('open-cart')"
        >
          <div class="flex items-center gap-3">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <ShoppingBag class="w-5 h-5" />
            </div>
            <div class="text-left">
              <p class="text-xs text-red-100 font-medium">{{ cartCount }} item di keranjang</p>
              <p class="text-sm font-extrabold tabular-nums">{{ formatRupiah(cartSubtotal) }}</p>
            </div>
          </div>

          <span class="rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-red-600">
            Checkout →
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
