<script setup>
import { ref, watch, computed, onMounted } from 'vue';
import {
  Search,
  Clock,
  ChefHat,
  Truck,
  CheckCircle2,
  XCircle,
  MessageCircle,
  AlertCircle,
} from '@lucide/vue';
import { usePesanyStore } from '../store/usePesanyStore';
import { formatRupiah, formatDateTime, normalizeWaNumber } from '../utils/format';

const props = defineProps({
  initialCode: { type: String, default: '' },
  initialLast4: { type: String, default: '' },
});

const { state, trackOrder } = usePesanyStore();

const codeInput = ref(props.initialCode || '');
const waLast4Input = ref(props.initialLast4 || '');
const loading = ref(false);
const errorMsg = ref('');
const trackedOrder = ref(null);

const steps = computed(() => [
  { id: 'pending', label: 'Menunggu Konfirmasi', icon: Clock },
  { id: 'processing', label: 'Sedang Diproses', icon: ChefHat },
  {
    id: 'delivering',
    label: trackedOrder.value?.deliveryType === 'pickup' ? 'Siap Diambil' : 'Sedang Diantar',
    icon: Truck,
  },
  { id: 'completed', label: 'Selesai', icon: CheckCircle2 },
]);

const currentStepIndex = computed(() => {
  if (!trackedOrder.value) return -1;
  return steps.value.findIndex((s) => s.id === trackedOrder.value.status);
});

const waHelpUrl = computed(() => {
  if (!trackedOrder.value) return '#';
  const phone = normalizeWaNumber(trackedOrder.value.storeWaNumber);
  const msg = `Halo *${trackedOrder.value.storeName}*, saya mau menanyakan status pesanan *${trackedOrder.value.orderCode}*.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
});

async function handleLookup() {
  const clean = codeInput.value.trim();
  const last4 = waLast4Input.value.replace(/\D/g, '').slice(-4);
  if (!clean || last4.length !== 4) {
    errorMsg.value = 'Masukkan kode order dan 4 digit terakhir nomor WA.';
    return;
  }
  loading.value = true;
  errorMsg.value = '';
  try {
    trackedOrder.value = await trackOrder(clean, last4);
  } catch (err) {
    trackedOrder.value = null;
    errorMsg.value = err.message || 'Kode order atau 4 digit terakhir WA tidak cocok.';
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.initialCode, props.initialLast4],
  ([code, last4]) => {
    if (code) codeInput.value = code;
    if (last4) waLast4Input.value = last4;
    if (code && last4) handleLookup();
  }
);

onMounted(() => {
  if (props.initialCode && props.initialLast4) {
    handleLookup();
  }
});
</script>

<template>
  <div class="mx-auto max-w-lg px-4 py-6 space-y-5">
    <div class="rounded-2xl bg-white border border-stone-200 p-5 shadow-xs space-y-4">
      <div>
        <h1 class="text-lg font-extrabold text-stone-900">Lacak Status Pesanan</h1>
        <p class="text-xs text-stone-500 mt-0.5">
          Masukkan kode order dan 4 digit terakhir nomor WA kamu untuk menjaga privasi pesanan.
        </p>
      </div>

      <form class="space-y-2.5" @submit.prevent="handleLookup">
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <div class="sm:col-span-3">
            <label for="track-code" class="sr-only">Kode Order</label>
            <input
              id="track-code"
              v-model="codeInput"
              type="text"
              required
              placeholder="Kode Order (mis. PSN-7K3M)"
              class="w-full min-h-11 rounded-xl border border-stone-300 px-3.5 py-2 text-sm uppercase font-mono text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>
          <div class="sm:col-span-2">
            <label for="track-last4" class="sr-only">4 Digit Terakhir No. WA</label>
            <input
              id="track-last4"
              v-model="waLast4Input"
              type="text"
              inputmode="numeric"
              maxlength="4"
              pattern="\d{4}"
              required
              placeholder="4 digit akhir WA"
              class="w-full min-h-11 rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-mono text-stone-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>
        </div>
        <button
          type="submit"
          :disabled="loading"
          class="w-full min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:bg-stone-300 cursor-pointer"
        >
          <Search class="w-4 h-4" aria-hidden="true" />
          <span>{{ loading ? 'Memeriksa...' : 'Cek Status Pesanan' }}</span>
        </button>
      </form>

      <div
        v-if="errorMsg"
        role="alert"
        class="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700"
      >
        <AlertCircle class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{{ errorMsg }}</span>
      </div>

      <!-- Recent Orders on This Device -->
      <div v-if="state.recentOrders?.length" class="pt-2 border-t border-stone-100 space-y-2">
        <p class="text-[11px] font-bold uppercase tracking-wider text-stone-400">
          Pesanan Terakhir di HP Ini (Tap untuk cek)
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="recent in state.recentOrders"
            :key="recent.orderCode"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
            @click="codeInput = recent.orderCode; waLast4Input = recent.last4 || ''; handleLookup()"
          >
            <span class="font-mono font-bold text-red-600">{{ recent.orderCode }}</span>
            <span class="text-stone-400">•</span>
            <span class="tabular-nums">{{ formatRupiah(recent.totalAmount) }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Tracked Result -->
    <div
      v-if="trackedOrder"
      class="rounded-2xl bg-white border border-stone-200 p-5 shadow-xs space-y-5"
    >
      <div class="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-red-600">
            {{ trackedOrder.orderCode }}
          </p>
          <h2 class="text-base font-bold text-stone-900 mt-0.5">
            Pesanan Kak {{ trackedOrder.customerFirstName }}
          </h2>
          <p class="text-xs text-stone-500">
            {{ formatDateTime(trackedOrder.createdAt) }} •
            {{ trackedOrder.deliveryType === 'pickup' ? 'Layanan: Ambil di Toko' : 'Layanan: Pesan Antar' }}
          </p>
        </div>
        <span class="text-sm font-extrabold text-red-600 tabular-nums">
          {{ formatRupiah(trackedOrder.totalAmount) }}
        </span>
      </div>

      <!-- Cancelled Notice -->
      <div
        v-if="trackedOrder.status === 'cancelled'"
        class="flex items-center gap-2.5 rounded-xl bg-stone-100 p-3.5 text-sm font-semibold text-stone-700"
      >
        <XCircle class="w-5 h-5 text-stone-500 shrink-0" aria-hidden="true" />
        <span>Pesanan ini dibatalkan. Silakan hubungi penjual via WhatsApp jika ada pertanyaan.</span>
      </div>

      <!-- 4-Step Progress -->
      <ol v-else class="space-y-3">
        <li
          v-for="(step, idx) in steps"
          :key="step.id"
          class="flex items-center gap-3"
        >
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition"
            :class="
              idx <= currentStepIndex
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-stone-200 bg-stone-50 text-stone-400'
            "
          >
            <component :is="step.icon" class="w-4 h-4" aria-hidden="true" />
          </div>
          <span
            class="text-sm"
            :class="
              idx <= currentStepIndex
                ? 'font-bold text-stone-900'
                : 'font-medium text-stone-400'
            "
          >
            {{ step.label }}
          </span>
        </li>
      </ol>

      <!-- Items -->
      <div class="border-t border-stone-100 pt-3 space-y-1.5">
        <p class="text-xs font-bold uppercase tracking-wider text-stone-500">Rincian Menu</p>
        <ul class="space-y-1 text-sm">
          <li
            v-for="(item, idx) in trackedOrder.items"
            :key="idx"
            class="flex justify-between text-stone-700"
          >
            <span>
              <strong>{{ item.qty }}x</strong> {{ item.productName }}
              <span v-if="item.variantName" class="text-xs text-stone-500">({{ item.variantName }})</span>
            </span>
            <span class="font-semibold tabular-nums">
              {{ formatRupiah(item.unitPrice * item.qty) }}
            </span>
          </li>
        </ul>
      </div>

      <a
        :href="waHelpUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-green-700 transition"
      >
        <MessageCircle class="w-4 h-4" aria-hidden="true" />
        Tanya Penjual via WhatsApp
      </a>
    </div>
  </div>
</template>
