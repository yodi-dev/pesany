<script setup>
import { ref } from 'vue';
import { Lock, Eye, EyeOff, ArrowRight, AlertCircle } from '@lucide/vue';

const props = defineProps({
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  isDemoFallback: { type: Boolean, default: false },
});

const emit = defineEmits(['login']);

const pin = ref('');
const showPin = ref(false);

function handleSubmit() {
  if (!pin.value.trim()) return;
  emit('login', pin.value.trim());
}
</script>

<template>
  <div class="mx-auto max-w-sm px-4 py-12">
    <div class="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm space-y-5">
      <div class="text-center space-y-2">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <Lock class="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 class="text-lg font-extrabold text-stone-900">Masuk Dashboard Owner</h1>
        <p class="text-xs text-stone-500">
          Masukkan PIN toko untuk melihat pesanan masuk dan mengelola menu.
        </p>
      </div>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div class="space-y-1.5">
          <label for="owner-pin" class="block text-sm font-semibold text-stone-800">
            PIN Pemilik
          </label>
          <div class="relative">
            <input
              id="owner-pin"
              v-model="pin"
              :type="showPin ? 'text' : 'password'"
              inputmode="numeric"
              autocomplete="current-password"
              required
              minlength="4"
              placeholder="••••••"
              class="field-input w-full min-h-12 rounded-xl border border-stone-300 pl-4 pr-11 text-stone-900 tracking-widest focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
            <button
              type="button"
              :aria-pressed="showPin"
              :aria-label="showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'"
              class="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              @click="showPin = !showPin"
            >
              <EyeOff v-if="showPin" class="w-4 h-4" aria-hidden="true" />
              <Eye v-else class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p class="text-[11px] text-stone-400">
            PIN default awal: <span class="font-mono font-semibold text-stone-600">123456</span>
          </p>
        </div>

        <div
          v-if="error"
          role="alert"
          class="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700"
        >
          <AlertCircle class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{{ error }}</span>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:bg-stone-300 transition cursor-pointer"
        >
          <span>{{ loading ? 'Memeriksa...' : 'Masuk ke Dashboard' }}</span>
          <ArrowRight class="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      <p v-if="isDemoFallback" class="text-[11px] text-center text-amber-700 bg-amber-50 rounded-xl p-2.5">
        Mode lokal (tanpa Wrangler/D1): gunakan PIN <strong>123456</strong> untuk mencoba dashboard.
      </p>
    </div>
  </div>
</template>
