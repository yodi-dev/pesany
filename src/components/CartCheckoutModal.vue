<script setup>
import { ref, watch, computed, reactive, onMounted, onBeforeUnmount } from 'vue';
import {
  X,
  Minus,
  Plus,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  MapPin,
  Store,
  CalendarClock,
  AlertCircle,
  Copy,
  Check,
  Landmark,
  Maximize2,
} from '@lucide/vue';
import { usePesanyStore } from '../store/usePesanyStore';
import { formatRupiah, buildOrderWhatsAppUrl } from '../utils/format';
import { attachDialogLightDismiss } from '../utils/dialog';

const props = defineProps({
  open: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'track-order']);

const {
  state,
  cartSubtotal,
  hasPreOrderInCart,
  updateCartQty,
  removeFromCart,
  placeOrder,
} = usePesanyStore();

const dialogRef = ref(null);
const qrisZoomDialogRef = ref(null);
const step = ref('cart'); // 'cart' | 'checkout' | 'success'
const createdOrder = ref(null);
const isSubmitting = ref(false);
const submitError = ref('');
const copiedAccount = ref(false);
let cleanupDismiss = () => {};
let cleanupQrisDismiss = () => {};

function openQrisZoom() {
  if (qrisZoomDialogRef.value && !qrisZoomDialogRef.value.open) {
    qrisZoomDialogRef.value.showModal();
  }
}

function closeQrisZoom() {
  if (qrisZoomDialogRef.value?.open) {
    qrisZoomDialogRef.value.close();
  }
}

async function copyBankAccount() {
  const acc = String(state.store.bankAccountNumber || '').trim();
  if (!acc) return;
  try {
    await navigator.clipboard.writeText(acc);
    copiedAccount.value = true;
    setTimeout(() => {
      copiedAccount.value = false;
    }, 2000);
  } catch {
    // Ignore clipboard error
  }
}

const form = reactive({
  customerName: '',
  customerWa: '',
  deliveryType: 'delivery',
  addressDetail: '',
  addressLandmark: '',
  scheduleType: 'now',
  scheduledAt: '',
  paymentMethod: 'COD (Bayar di Tempat)',
  notes: '',
});

onMounted(() => {
  if (dialogRef.value) {
    cleanupDismiss = attachDialogLightDismiss(dialogRef.value);
  }
  if (qrisZoomDialogRef.value) {
    cleanupQrisDismiss = attachDialogLightDismiss(qrisZoomDialogRef.value);
  }
});

onBeforeUnmount(() => {
  cleanupDismiss();
  cleanupQrisDismiss();
});

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      step.value = state.cart.length > 0 ? 'cart' : 'cart';
      createdOrder.value = null;
      if (hasPreOrderInCart.value) {
        form.scheduleType = 'scheduled';
      }
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } else if (dialogRef.value?.open) {
      dialogRef.value.close();
    }
  }
);

const deliveryFee = computed(() => {
  if (form.deliveryType !== 'delivery') return 0;
  if (state.store.deliveryMode === 'flat') return Number(state.store.flatDeliveryFee || 0);
  return 0;
});

const grandTotal = computed(() => cartSubtotal.value + deliveryFee.value);

const whatsappUrl = computed(() => {
  if (!createdOrder.value) return '#';
  return buildOrderWhatsAppUrl(createdOrder.value, state.store);
});

function handleClose() {
  if (dialogRef.value?.open) {
    dialogRef.value.close();
  }
  emit('close');
}

async function submitCheckout() {
  if (state.cart.length === 0 || isSubmitting.value) return;
  isSubmitting.value = true;
  submitError.value = '';
  try {
    const order = await placeOrder(form);
    createdOrder.value = order;
    step.value = 'success';
  } catch (err) {
    submitError.value = err.message || 'Gagal membuat pesanan. Coba lagi.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="cart-modal-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl bg-white p-0 text-stone-900 shadow-2xl border border-stone-200 overflow-hidden"
    @close="emit('close')"
  >
    <div class="flex flex-col max-h-[92dvh]">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-stone-200 px-5 py-4 bg-white">
        <div class="flex items-center gap-2.5">
          <button
            v-if="step === 'checkout'"
            type="button"
            aria-label="Kembali ke keranjang"
            class="flex h-9 w-9 items-center justify-center rounded-full hover:bg-stone-100 text-stone-700 cursor-pointer"
            @click="step = 'cart'"
          >
            <ArrowLeft class="w-5 h-5" />
          </button>
          <h1 id="cart-modal-title" class="text-base font-bold text-stone-900">
            <span v-if="step === 'cart'">Keranjang Belanja</span>
            <span v-else-if="step === 'checkout'">Data Pengiriman & Bayar</span>
            <span v-else>Pesanan Tercatat!</span>
          </h1>
        </div>
        <button
          type="button"
          aria-label="Tutup keranjang"
          class="flex h-9 w-9 items-center justify-center rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
          @click="handleClose"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- STEP 1: CART -->
      <div v-if="step === 'cart'" class="flex-1 overflow-y-auto p-5 space-y-4">
        <div v-if="state.cart.length === 0" class="py-12 text-center space-y-2">
          <p class="text-4xl" aria-hidden="true">🛒</p>
          <p class="font-semibold text-stone-800">Keranjang masih kosong</p>
          <p class="text-sm text-stone-500">Yuk pilih dimsum, mie, atau donat favoritmu dulu!</p>
        </div>

        <ul v-else class="divide-y divide-stone-100">
          <li
            v-for="item in state.cart"
            :key="item.key"
            class="py-3.5 flex items-start justify-between gap-3"
          >
            <div class="flex items-start gap-3 min-w-0">
              <span class="text-2xl shrink-0 mt-0.5" aria-hidden="true">{{ item.emoji }}</span>
              <div class="min-w-0">
                <p class="font-semibold text-sm text-stone-900 leading-snug">
                  {{ item.productName }}
                </p>
                <p v-if="item.variantName" class="text-xs text-stone-500 mt-0.5">
                  {{ item.variantName }}
                </p>
                <p v-if="item.notes" class="text-xs text-amber-700 bg-amber-50 rounded-md px-2 py-0.5 mt-1 inline-block">
                  Catatan: {{ item.notes }}
                </p>
                <p class="text-sm font-bold text-red-600 mt-1 tabular-nums">
                  {{ formatRupiah(item.unitPrice * item.qty) }}
                </p>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Hapus item"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                @click="removeFromCart(item.key)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
              <div class="flex items-center rounded-lg border border-stone-200 bg-stone-50">
                <button
                  type="button"
                  aria-label="Kurangi jumlah"
                  class="flex h-8 w-8 items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-l-lg cursor-pointer"
                  @click="updateCartQty(item.key, -1)"
                >
                  <Minus class="w-3.5 h-3.5" />
                </button>
                <span class="w-6 text-center text-xs font-bold tabular-nums">{{ item.qty }}</span>
                <button
                  type="button"
                  aria-label="Tambah jumlah"
                  class="flex h-8 w-8 items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-r-lg cursor-pointer"
                  @click="updateCartQty(item.key, 1)"
                >
                  <Plus class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <!-- STEP 2: CHECKOUT FORM -->
      <form
        v-else-if="step === 'checkout'"
        id="checkout-form"
        class="flex-1 overflow-y-auto p-5 space-y-4"
        @submit.prevent="submitCheckout"
      >
        <div
          v-if="hasPreOrderInCart"
          class="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900"
        >
          <CalendarClock class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            Keranjangmu berisi menu <strong>Pre-Order / Custom</strong>. Jangan lupa pilih jadwal pengiriman & tulis detail ucapannya ya!
          </p>
        </div>

        <!-- Nama & No WA -->
        <div class="space-y-1">
          <label for="cust-name" class="block text-sm font-semibold text-stone-800">
            Nama Pemesan <span class="text-red-600" aria-hidden="true">*</span>
          </label>
          <input
            id="cust-name"
            v-model="form.customerName"
            type="text"
            name="name"
            autocomplete="name"
            required
            placeholder="Contoh: Kak Rina"
            class="field-input w-full min-h-11 rounded-xl border border-stone-300 px-3.5 py-2.5 text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
          />
          <p class="field-error items-center gap-1 text-xs text-red-600 mt-1">
            <AlertCircle class="w-3.5 h-3.5" /> Nama pemesan wajib diisi.
          </p>
        </div>

        <div class="space-y-1">
          <label for="cust-wa" class="block text-sm font-semibold text-stone-800">
            Nomor WhatsApp Aktif <span class="text-red-600" aria-hidden="true">*</span>
          </label>
          <input
            id="cust-wa"
            v-model="form.customerWa"
            type="tel"
            name="tel"
            autocomplete="tel"
            inputmode="tel"
            required
            pattern="[0-9+\-\s]{9,16}"
            placeholder="Contoh: 081234567890"
            class="field-input w-full min-h-11 rounded-xl border border-stone-300 px-3.5 py-2.5 text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
          />
          <p class="field-error items-center gap-1 text-xs text-red-600 mt-1">
            <AlertCircle class="w-3.5 h-3.5" /> Masukkan nomor WhatsApp yang valid (9–15 digit).
          </p>
        </div>

        <!-- Pengiriman -->
        <fieldset class="space-y-2">
          <legend class="text-sm font-semibold text-stone-800">Metode Pengambilan</legend>
          <div class="grid grid-cols-2 gap-2.5">
            <label
              class="flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold cursor-pointer transition"
              :class="
                form.deliveryType === 'delivery'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input v-model="form.deliveryType" type="radio" value="delivery" class="sr-only" />
              <MapPin class="w-4 h-4" />
              Diantar
            </label>
            <label
              class="flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold cursor-pointer transition"
              :class="
                form.deliveryType === 'pickup'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input v-model="form.deliveryType" type="radio" value="pickup" class="sr-only" />
              <Store class="w-4 h-4" />
              Ambil Sendiri
            </label>
          </div>
        </fieldset>

        <!-- Alamat Desa & Patokan -->
        <div v-if="form.deliveryType === 'delivery'" class="space-y-3 rounded-xl bg-stone-50 p-3.5 border border-stone-200">
          <div class="space-y-1">
            <label for="cust-address" class="block text-sm font-semibold text-stone-800">
              Dusun / RT / RW / Jalan <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <input
              id="cust-address"
              v-model="form.addressDetail"
              type="text"
              autocomplete="street-address"
              required
              placeholder="Contoh: Dusun Krajan RT 02 / RW 01"
              class="field-input w-full min-h-11 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
            <p class="field-error items-center gap-1 text-xs text-red-600 mt-1">
              <AlertCircle class="w-3.5 h-3.5" /> Alamat dusun/RT/RW wajib diisi agar mudah diantar.
            </p>
          </div>

          <div class="space-y-1">
            <label for="cust-landmark" class="block text-sm font-semibold text-stone-800">
              Patokan Rumah <span class="text-stone-400 font-normal">(Sangat membantu)</span>
            </label>
            <input
              id="cust-landmark"
              v-model="form.addressLandmark"
              type="text"
              placeholder="Contoh: Sebelah masjid, pagar biru"
              class="w-full min-h-11 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>
        </div>

        <!-- Jadwal -->
        <fieldset class="space-y-2">
          <legend class="text-sm font-semibold text-stone-800">Jadwal Pengiriman</legend>
          <div class="grid grid-cols-2 gap-2.5">
            <label
              class="flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold cursor-pointer transition"
              :class="
                form.scheduleType === 'now'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input v-model="form.scheduleType" type="radio" value="now" class="sr-only" />
              Kirim Sekarang
            </label>
            <label
              class="flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold cursor-pointer transition"
              :class="
                form.scheduleType === 'scheduled'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input v-model="form.scheduleType" type="radio" value="scheduled" class="sr-only" />
              Jadwalkan (PO)
            </label>
          </div>
          <div v-if="form.scheduleType === 'scheduled'" class="pt-1">
            <label for="scheduled-at" class="sr-only">Tanggal dan Jam Pengiriman</label>
            <input
              id="scheduled-at"
              v-model="form.scheduledAt"
              type="text"
              required
              placeholder="Contoh: Besok Minggu, jam 16.00 WIB"
              class="field-input w-full min-h-11 rounded-xl border border-stone-300 px-3.5 py-2.5 text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>
        </fieldset>

        <!-- Metode Bayar -->
        <fieldset class="space-y-2">
          <legend class="text-sm font-semibold text-stone-800">Metode Pembayaran</legend>
          <div class="grid grid-cols-2 gap-2.5">
            <label
              class="flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold cursor-pointer transition"
              :class="
                form.paymentMethod === 'COD (Bayar di Tempat)'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input
                v-model="form.paymentMethod"
                type="radio"
                value="COD (Bayar di Tempat)"
                class="sr-only"
              />
              COD / Tunai
            </label>
            <label
              class="flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold cursor-pointer transition"
              :class="
                form.paymentMethod === 'Transfer / QRIS'
                  ? 'border-red-600 bg-red-50 text-red-700'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50'
              "
            >
              <input
                v-model="form.paymentMethod"
                type="radio"
                value="Transfer / QRIS"
                class="sr-only"
              />
              Transfer / QRIS
            </label>
          </div>
          <div
            v-if="form.paymentMethod === 'Transfer / QRIS'"
            class="rounded-xl bg-stone-50 border border-stone-200 p-3.5 space-y-3"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-stone-600">Total yang ditransfer:</span>
              <span class="font-extrabold text-red-600 text-sm tabular-nums">{{ formatRupiah(grandTotal) }}</span>
            </div>

            <!-- Bank Transfer Info -->
            <div
              v-if="state.store.bankAccountNumber"
              class="flex items-center justify-between gap-2 rounded-xl bg-white border border-stone-200 px-3 py-2.5"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <Landmark class="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <div class="min-w-0">
                  <p class="text-[11px] font-bold text-stone-500 uppercase">
                    {{ state.store.bankName || 'Transfer' }}
                    <span v-if="state.store.bankAccountName">• a.n. {{ state.store.bankAccountName }}</span>
                  </p>
                  <p class="text-sm font-extrabold font-mono text-stone-900 truncate">
                    {{ state.store.bankAccountNumber }}
                  </p>
                </div>
              </div>
              <button
                type="button"
                class="shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                :class="
                  copiedAccount
                    ? 'border-green-300 bg-green-50 text-green-700'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                "
                @click="copyBankAccount"
              >
                <Check v-if="copiedAccount" class="w-3.5 h-3.5" aria-hidden="true" />
                <Copy v-else class="w-3.5 h-3.5" aria-hidden="true" />
                <span>{{ copiedAccount ? 'Tersalin' : 'Salin' }}</span>
              </button>
            </div>

            <!-- QRIS Image -->
            <div v-if="state.store.qrisImageUrl" class="text-center space-y-2 pt-1">
              <p class="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Atau Scan QRIS (Tap untuk perbesar)
              </p>
              <button
                type="button"
                class="mx-auto block rounded-2xl border border-stone-200 bg-white p-2.5 shadow-xs hover:border-red-300 transition cursor-zoom-in"
                @click="openQrisZoom"
              >
                <img
                  :src="state.store.qrisImageUrl"
                  alt="QRIS Pembayaran"
                  class="h-56 w-56 sm:h-64 sm:w-64 object-contain"
                />
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg bg-white border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
                @click="openQrisZoom"
              >
                <Maximize2 class="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                Perbesar QRIS
              </button>
            </div>

            <p v-if="state.store.paymentNote" class="text-xs text-stone-600 leading-relaxed">
              {{ state.store.paymentNote }}
            </p>
          </div>
        </fieldset>

        <!-- Catatan Tambahan -->
        <div class="space-y-1">
          <label for="order-notes" class="block text-sm font-semibold text-stone-800">
            Catatan Tambahan <span class="text-stone-400 font-normal">(Opsional)</span>
          </label>
          <textarea
            id="order-notes"
            v-model="form.notes"
            rows="2"
            placeholder="Misal: Tolong bawa kembalian Rp 50rb..."
            class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
          />
        </div>
      </form>

      <!-- STEP 3: SUCCESS & WA CONFIRMATION -->
      <div v-else-if="step === 'success' && createdOrder" class="flex-1 overflow-y-auto p-6 text-center space-y-5">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
          <CheckCircle2 class="w-9 h-9" />
        </div>

        <div class="space-y-1.5">
          <p class="text-xs font-bold uppercase tracking-widest text-red-600">
            Kode Order {{ createdOrder.orderCode }}
          </p>
          <h2 class="text-xl font-extrabold text-stone-900">
            Pesanan Tersimpan Aman!
          </h2>
          <p class="text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
            Satu langkah lagi: silakan klik tombol di bawah untuk <strong>konfirmasi ke WhatsApp penjual</strong> agar pesananmu langsung diproses.
          </p>
        </div>

        <div class="rounded-xl bg-stone-50 border border-stone-200 p-4 text-left text-sm space-y-1.5">
          <div class="flex justify-between">
            <span class="text-stone-500">Pemesan</span>
            <span class="font-semibold text-stone-900">{{ createdOrder.customerName }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-stone-500">Total Tagihan</span>
            <span class="font-bold text-red-600 tabular-nums">{{ formatRupiah(createdOrder.totalAmount) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-stone-500">Pembayaran</span>
            <span class="font-medium text-stone-800">{{ createdOrder.paymentMethod }}</span>
          </div>
        </div>

        <div class="space-y-2.5 pt-1">
          <a
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-green-700 transition"
          >
            <MessageCircle class="w-5 h-5" />
            Konfirmasi Pesanan ke WhatsApp
          </a>

          <button
            type="button"
            class="w-full min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100 transition cursor-pointer"
            @click="emit('track-order', { orderCode: createdOrder.orderCode, customerWa: createdOrder.customerWa }); handleClose()"
          >
            Lacak Status Pesanan
          </button>

          <button
            type="button"
            class="w-full min-h-11 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            @click="handleClose"
          >
            Kembali ke Halaman Menu
          </button>
        </div>
      </div>

      <!-- Footer Summary (Step 1 & 2) -->
      <div
        v-if="step !== 'success' && state.cart.length > 0"
        class="border-t border-stone-200 bg-stone-50 p-4 space-y-3"
      >
        <div class="space-y-1 text-sm">
          <div class="flex justify-between text-stone-600">
            <span>Subtotal Menu</span>
            <span class="font-semibold tabular-nums">{{ formatRupiah(cartSubtotal) }}</span>
          </div>
          <div v-if="step === 'checkout' && form.deliveryType === 'delivery'" class="flex justify-between text-stone-600">
            <span>Ongkos Kirim</span>
            <span v-if="state.store.deliveryMode === 'included'" class="font-semibold text-green-700">
              Gratis / Termasuk
            </span>
            <span v-else-if="state.store.deliveryMode === 'flat'" class="font-semibold tabular-nums">
              {{ formatRupiah(deliveryFee) }}
            </span>
            <span v-else class="font-semibold text-amber-700">Konfirmasi via WA</span>
          </div>
          <div class="flex justify-between text-base font-extrabold text-stone-900 pt-1 border-t border-stone-200">
            <span>Total</span>
            <span class="text-red-600 tabular-nums">{{ formatRupiah(grandTotal) }}</span>
          </div>
        </div>

        <p
          v-if="submitError && step === 'checkout'"
          role="alert"
          class="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700"
        >
          {{ submitError }}
        </p>

        <button
          v-if="step === 'cart'"
          type="button"
          class="w-full min-h-12 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-700 transition cursor-pointer"
          @click="step = 'checkout'"
        >
          Lanjut Isi Data Pengiriman
        </button>

        <button
          v-else-if="step === 'checkout'"
          type="submit"
          form="checkout-form"
          :disabled="isSubmitting"
          class="w-full min-h-12 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:bg-stone-300 transition cursor-pointer"
        >
          {{ isSubmitting ? 'Menyimpan Pesanan...' : 'Buat Pesanan Sekarang' }}
        </button>
      </div>
    </div>
  </dialog>

  <!-- Fullscreen / Large QRIS Zoom Dialog -->
  <dialog
    ref="qrisZoomDialogRef"
    closedby="any"
    aria-labelledby="qris-zoom-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-white p-0 text-stone-900 shadow-2xl border border-stone-200 overflow-hidden"
  >
    <div class="flex items-center justify-between border-b border-stone-200 px-4 py-3">
      <h2 id="qris-zoom-title" class="text-sm font-bold text-stone-900">
        Scan QRIS • {{ state.store.name }}
      </h2>
      <button
        type="button"
        aria-label="Tutup perbesar QRIS"
        class="flex h-8 w-8 items-center justify-center rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
        @click="closeQrisZoom"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <div class="p-5 text-center space-y-3">
      <img
        v-if="state.store.qrisImageUrl"
        :src="state.store.qrisImageUrl"
        alt="QRIS Pembayaran Ukuran Penuh"
        class="mx-auto w-full max-w-[300px] aspect-square object-contain rounded-2xl border border-stone-200 bg-white p-2"
      />
      <p class="text-sm font-extrabold text-red-600 tabular-nums">
        Total: {{ formatRupiah(grandTotal) }}
      </p>
      <p class="text-xs text-stone-500">
        Screenshot atau scan langsung dari aplikasi e-wallet / mobile banking kamu.
      </p>
    </div>
  </dialog>
</template>
