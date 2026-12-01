<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';
import { X, Minus, Plus, Clock, ShoppingBag } from '@lucide/vue';
import { formatRupiah } from '../utils/format';
import { attachDialogLightDismiss } from '../utils/dialog';

const props = defineProps({
  product: { type: Object, default: null },
  isStoreOpen: { type: Boolean, default: true },
});

const emit = defineEmits(['close', 'add-to-cart']);

const dialogRef = ref(null);
const selectedVariantId = ref('');
const qty = ref(1);
const notes = ref('');
let cleanupDismiss = () => {};

onMounted(() => {
  if (dialogRef.value) {
    cleanupDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  cleanupDismiss();
});

watch(
  () => props.product,
  (prod) => {
    if (prod) {
      selectedVariantId.value = prod.variants?.[0]?.id || '';
      qty.value = 1;
      notes.value = '';
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } else if (dialogRef.value?.open) {
      dialogRef.value.close();
    }
  }
);

const activeVariant = computed(() => {
  if (!props.product?.variants?.length) return null;
  return (
    props.product.variants.find((v) => v.id === selectedVariantId.value) ||
    props.product.variants[0]
  );
});

const unitPrice = computed(() => {
  return activeVariant.value ? activeVariant.value.price : props.product?.price || 0;
});

const totalPrice = computed(() => unitPrice.value * qty.value);

function handleClose() {
  if (dialogRef.value?.open) {
    dialogRef.value.close();
  }
  emit('close');
}

function handleAdd() {
  if (!props.product || !props.product.isAvailable || !props.isStoreOpen) return;
  emit('add-to-cart', {
    product: props.product,
    variant: activeVariant.value,
    qty: qty.value,
    notes: notes.value,
  });
  handleClose();
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="product-modal-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-white p-0 text-stone-900 shadow-2xl border border-stone-200 overflow-hidden"
    @close="emit('close')"
  >
    <div v-if="product" class="flex flex-col max-h-[90dvh]">
      <!-- Visual Header -->
      <div
        class="relative flex items-center justify-center h-44 bg-gradient-to-br overflow-hidden"
        :class="product.bgClass || 'from-red-50 to-orange-50'"
      >
        <img
          v-if="product.imageUrl"
          :src="product.imageUrl"
          :alt="product.name"
          class="h-full w-full object-cover"
        />
        <span v-else class="text-7xl select-none" aria-hidden="true">{{ product.emoji || '🍽️' }}</span>

        <button
          type="button"
          aria-label="Tutup detail menu"
          class="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow-sm hover:bg-white transition cursor-pointer"
          @click="handleClose"
        >
          <X class="w-5 h-5" />
        </button>

        <span
          v-if="product.isPreOrder"
          class="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-sm"
        >
          <Clock class="w-3.5 h-3.5" />
          Pre-Order Min. H-{{ product.minPoDays || 1 }}
        </span>
      </div>

      <!-- Content -->
      <div class="p-5 overflow-y-auto space-y-4">
        <div>
          <h1 id="product-modal-title" class="text-lg font-bold text-stone-900 leading-snug">
            {{ product.name }}
          </h1>
          <p class="mt-1 text-sm text-stone-600 leading-relaxed">
            {{ product.description }}
          </p>
          <p class="mt-2 text-lg font-extrabold text-red-600 tabular-nums">
            {{ formatRupiah(unitPrice) }}
          </p>
        </div>

        <!-- Variants (Radio Pills) -->
        <fieldset v-if="product.variants?.length" class="space-y-2">
          <legend class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Pilih Varian / Ukuran
          </legend>
          <div class="grid grid-cols-1 gap-2">
            <label
              v-for="variant in product.variants"
              :key="variant.id"
              class="flex items-center justify-between rounded-xl border px-3.5 py-2.5 cursor-pointer transition"
              :class="
                selectedVariantId === variant.id
                  ? 'border-red-600 bg-red-50/70 text-red-900'
                  : 'border-stone-200 hover:border-stone-300 bg-white'
              "
            >
              <span class="flex items-center gap-2.5">
                <input
                  v-model="selectedVariantId"
                  type="radio"
                  name="product_variant"
                  :value="variant.id"
                  class="accent-red-600 w-4 h-4"
                />
                <span class="text-sm font-semibold">{{ variant.name }}</span>
              </span>
              <span class="text-sm font-bold tabular-nums text-stone-800">
                {{ formatRupiah(variant.price) }}
              </span>
            </label>
          </div>
        </fieldset>

        <!-- Custom Note -->
        <div class="space-y-1.5">
          <label for="item-notes" class="block text-xs font-bold uppercase tracking-wider text-stone-500">
            {{ product.isPreOrder ? 'Catatan Custom / Ucapan (Opsional)' : 'Catatan Menu (Opsional)' }}
          </label>
          <textarea
            id="item-notes"
            v-model="notes"
            rows="2"
            :placeholder="
              product.isPreOrder
                ? 'Contoh: Tulisan HBD Budi ke-25, saus mentai dipisah...'
                : 'Contoh: Saus dipisah, tanpa daun bawang...'
            "
            class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
          />
        </div>
      </div>

      <!-- Footer Action -->
      <div class="border-t border-stone-200 bg-stone-50 p-4 flex items-center gap-3">
        <div class="flex items-center rounded-xl border border-stone-300 bg-white">
          <button
            type="button"
            aria-label="Kurangi jumlah"
            class="flex h-11 w-10 items-center justify-center text-stone-700 hover:bg-stone-100 rounded-l-xl transition cursor-pointer"
            @click="qty = Math.max(1, qty - 1)"
          >
            <Minus class="w-4 h-4" />
          </button>
          <span class="w-8 text-center text-sm font-bold tabular-nums">{{ qty }}</span>
          <button
            type="button"
            aria-label="Tambah jumlah"
            class="flex h-11 w-10 items-center justify-center text-stone-700 hover:bg-stone-100 rounded-r-xl transition cursor-pointer"
            @click="qty += 1"
          >
            <Plus class="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          :disabled="!product.isAvailable || !isStoreOpen"
          class="flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:bg-stone-300 disabled:cursor-not-allowed transition cursor-pointer"
          @click="handleAdd"
        >
          <ShoppingBag class="w-4 h-4" />
          <span v-if="!isStoreOpen">Toko Tutup</span>
          <span v-else-if="!product.isAvailable">Stok Habis</span>
          <span v-else>Tambah • {{ formatRupiah(totalPrice) }}</span>
        </button>
      </div>
    </div>
  </dialog>
</template>
