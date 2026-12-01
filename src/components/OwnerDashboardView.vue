<script setup>
import { ref, computed, reactive } from 'vue';
import {
  MessageCircle,
  MapPin,
  Clock,
  Check,
  Truck,
  ChefHat,
  XCircle,
  Plus,
  Trash2,
  RotateCcw,
  Store,
  RefreshCw,
  Save,
  Camera,
  Pencil,
  KeyRound,
  LogOut,
  Copy,
  X,
  Tags,
} from '@lucide/vue';
import { usePesanyStore } from '../store/usePesanyStore';
import { formatRupiah, formatDateTime, buildCustomerChatUrl } from '../utils/format';
import QrisCropModal from './QrisCropModal.vue';

const props = defineProps({
  activeTab: { type: String, default: 'orders' },
});

const emit = defineEmits(['notify', 'logout']);

const {
  state,
  ownerCategories,
  refreshOwnerOrders,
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
  deleteProduct,
  saveStoreSettings,
  resetDemoData,
} = usePesanyStore();

const statusFilter = ref('all');
const showAddProduct = ref(false);
const showCategories = ref(false);
const editingProductId = ref(null);
const confirmDeleteId = ref(null);
const uploadingPhoto = ref(false);
const pendingQrisFile = ref(null);
const newCategoryName = ref('');
const editingCatId = ref(null);
const editingCatName = ref('');
const categoryError = ref('');

const pinForm = reactive({
  currentPin: '',
  newPin: '',
  error: '',
  saving: false,
});

const newProduct = reactive({
  name: '',
  categoryId: 'dimsum',
  price: '',
  description: '',
  emoji: '🥟',
  imageUrl: '',
  isPreOrder: false,
  minPoDays: 1,
  variants: [],
});

const statusMeta = {
  pending: { label: 'Menunggu', badge: 'bg-amber-100 text-amber-800' },
  processing: { label: 'Diproses', badge: 'bg-blue-100 text-blue-800' },
  delivering: { label: 'Diantar', badge: 'bg-purple-100 text-purple-800' },
  completed: { label: 'Selesai', badge: 'bg-green-100 text-green-800' },
  cancelled: { label: 'Dibatalkan', badge: 'bg-stone-200 text-stone-600' },
};

const nextStatusAction = {
  pending: { next: 'processing', label: 'Terima & Proses', icon: ChefHat },
  processing: { next: 'delivering', label: 'Antar Sekarang', icon: Truck },
  delivering: { next: 'completed', label: 'Tandai Selesai', icon: Check },
};

const filteredOrders = computed(() => {
  if (statusFilter.value === 'all') return state.orders;
  return state.orders.filter((o) => o.status === statusFilter.value);
});

const stats = computed(() => {
  const activeCount = state.orders.filter((o) =>
    ['pending', 'processing', 'delivering'].includes(o.status)
  ).length;
  const completedOrders = state.orders.filter((o) => o.status === 'completed');
  const revenue = completedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  return {
    total: state.orders.length,
    activeCount,
    completedCount: completedOrders.length,
    revenue,
  };
});

function addVariantRow() {
  newProduct.variants.push({
    id: `v${Date.now()}-${newProduct.variants.length + 1}`,
    name: '',
    price: '',
  });
}

function removeVariantRow(idx) {
  newProduct.variants.splice(idx, 1);
}

async function copyOrderAddress(order) {
  const text = [
    `${order.customerName} (${order.customerWa})`,
    order.addressDetail,
    order.addressLandmark ? `Patokan: ${order.addressLandmark}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  try {
    await navigator.clipboard.writeText(text);
    emit('notify', 'Alamat & patokan disalin');
  } catch {
    emit('notify', 'Gagal menyalin alamat');
  }
}

function resetProductForm() {
  editingProductId.value = null;
  newProduct.name = '';
  newProduct.categoryId = ownerCategories.value[0]?.id || 'dimsum';
  newProduct.price = '';
  newProduct.description = '';
  newProduct.emoji = '🥟';
  newProduct.imageUrl = '';
  newProduct.isPreOrder = false;
  newProduct.variants = [];
  showAddProduct.value = false;
}

async function handleAddCategory() {
  categoryError.value = '';
  if (!newCategoryName.value.trim()) return;
  try {
    await addCategory(newCategoryName.value);
    newCategoryName.value = '';
    emit('notify', 'Kategori baru ditambahkan');
  } catch (err) {
    categoryError.value = err.message || 'Gagal menambah kategori.';
  }
}

async function handleSaveCategory(catId) {
  categoryError.value = '';
  if (!editingCatName.value.trim()) return;
  try {
    await updateCategory(catId, editingCatName.value);
    editingCatId.value = null;
    editingCatName.value = '';
    emit('notify', 'Nama kategori diperbarui');
  } catch (err) {
    categoryError.value = err.message || 'Gagal memperbarui kategori.';
  }
}

async function handleDeleteCategory(catId) {
  categoryError.value = '';
  try {
    await deleteCategory(catId);
    emit('notify', 'Kategori dihapus');
  } catch (err) {
    categoryError.value = err.message || 'Gagal menghapus kategori.';
  }
}

function startEditProduct(prod) {
  editingProductId.value = prod.id;
  newProduct.name = prod.name;
  newProduct.categoryId = prod.categoryId || 'dimsum';
  newProduct.price = String(prod.price || '');
  newProduct.description = prod.description || '';
  newProduct.emoji = prod.emoji || '🥟';
  newProduct.imageUrl = prod.imageUrl || '';
  newProduct.isPreOrder = Boolean(prod.isPreOrder);
  newProduct.variants = (prod.variants || []).map((v) => ({
    id: v.id,
    name: v.name,
    price: String(v.price),
  }));
  showAddProduct.value = true;
}

async function handleCreateProduct() {
  if (!newProduct.name.trim() || !newProduct.price) return;
  const cleanVariants = newProduct.variants
    .filter((v) => v.name.trim() && Number(v.price) > 0)
    .map((v, idx) => ({
      id: v.id || `v${idx + 1}`,
      name: v.name.trim(),
      price: Number(v.price),
    }));

  if (editingProductId.value) {
    await updateProduct(editingProductId.value, {
      name: newProduct.name.trim(),
      categoryId: newProduct.categoryId,
      price: Number(newProduct.price) || 0,
      description: newProduct.description.trim(),
      emoji: newProduct.emoji || '🥟',
      imageUrl: newProduct.imageUrl || '',
      isPreOrder: Boolean(newProduct.isPreOrder),
      minPoDays: newProduct.isPreOrder ? 1 : 0,
      variants: cleanVariants,
    });
    resetProductForm();
    emit('notify', 'Perubahan menu disimpan');
    return;
  }
  await addProduct({ ...newProduct, variants: cleanVariants });
  resetProductForm();
  emit('notify', 'Menu baru disimpan');
}

async function handleChangePin() {
  pinForm.error = '';
  if (!pinForm.currentPin.trim() || pinForm.newPin.trim().length < 6) {
    pinForm.error = 'PIN lama wajib diisi dan PIN baru minimal 6 karakter.';
    return;
  }
  pinForm.saving = true;
  try {
    await changeOwnerPin(pinForm.currentPin.trim(), pinForm.newPin.trim());
    pinForm.currentPin = '';
    pinForm.newPin = '';
    emit('notify', 'PIN pemilik berhasil diubah');
  } catch (err) {
    pinForm.error = err.message || 'Gagal mengubah PIN.';
  } finally {
    pinForm.saving = false;
  }
}

async function handleNewProductPhoto(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  uploadingPhoto.value = true;
  try {
    newProduct.imageUrl = await uploadProductImage(file);
    emit('notify', 'Foto menu berhasil dikompres & diunggah');
  } catch (err) {
    emit('notify', err.message || 'Gagal mengunggah foto');
  } finally {
    uploadingPhoto.value = false;
    event.target.value = '';
  }
}

async function handleExistingProductPhoto(productId, event) {
  const file = event.target.files?.[0];
  if (!file) return;
  uploadingPhoto.value = true;
  try {
    const url = await uploadProductImage(file);
    await updateProductImage(productId, url);
    emit('notify', 'Foto menu diperbarui');
  } catch (err) {
    emit('notify', err.message || 'Gagal memperbarui foto');
  } finally {
    uploadingPhoto.value = false;
    event.target.value = '';
  }
}

async function handleSaveSettings() {
  await saveStoreSettings();
  emit('notify', 'Pengaturan toko disimpan');
}

async function handleToggleOpen() {
  state.store.isOpen = !state.store.isOpen;
  await saveStoreSettings();
  emit('notify', state.store.isOpen ? 'Toko dibuka' : 'Toko ditutup');
}

function handleQrisPhoto(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  pendingQrisFile.value = file;
  event.target.value = '';
}

async function handleCroppedQris(croppedFile) {
  uploadingPhoto.value = true;
  try {
    state.store.qrisImageUrl = await uploadProductImage(croppedFile);
    await saveStoreSettings();
    emit('notify', 'Gambar QRIS berhasil dipotong & diperbarui');
  } catch (err) {
    emit('notify', err.message || 'Gagal mengunggah QRIS');
  } finally {
    uploadingPhoto.value = false;
    pendingQrisFile.value = null;
  }
}

async function handleRemoveQris() {
  state.store.qrisImageUrl = '';
  await saveStoreSettings();
  emit('notify', 'Gambar QRIS dihapus');
}
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-5 space-y-5 pb-16">
    <!-- Top Summary -->
    <div class="grid grid-cols-3 gap-3">
      <div class="rounded-2xl bg-white border border-stone-200 p-3.5 shadow-xs">
        <p class="text-xs font-medium text-stone-500">Total Pesanan</p>
        <p class="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900 tabular-nums">
          {{ stats.total }}
        </p>
      </div>
      <div class="rounded-2xl bg-red-50 border border-red-200 p-3.5 shadow-xs">
        <p class="text-xs font-medium text-red-700">Perlu Diproses</p>
        <p class="mt-1 text-xl sm:text-2xl font-extrabold text-red-600 tabular-nums">
          {{ stats.activeCount }}
        </p>
      </div>
      <div class="rounded-2xl bg-white border border-stone-200 p-3.5 shadow-xs">
        <p class="text-xs font-medium text-stone-500">Omzet Selesai ({{ stats.completedCount }})</p>
        <p class="mt-1 text-base sm:text-xl font-extrabold text-green-700 tabular-nums truncate">
          {{ formatRupiah(stats.revenue) }}
        </p>
      </div>
    </div>

    <!-- TAB 1: ORDERS -->
    <section v-if="props.activeTab === 'orders'" class="space-y-4">
      <!-- Status Filter Pills & Manual Refresh -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            v-for="tab in [
              { id: 'all', label: 'Semua' },
              { id: 'pending', label: 'Menunggu' },
              { id: 'processing', label: 'Diproses' },
              { id: 'delivering', label: 'Diantar' },
              { id: 'completed', label: 'Selesai' },
            ]"
            :key="tab.id"
            type="button"
            class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
            :class="
              statusFilter === tab.id
                ? 'bg-red-600 text-white'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            "
            @click="statusFilter = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <button
          type="button"
          aria-label="Muat ulang pesanan"
          :disabled="state.ordersLoading"
          class="shrink-0 flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          @click="refreshOwnerOrders()"
        >
          <RefreshCw
            class="w-3.5 h-3.5"
            :class="{ 'animate-spin': state.ordersLoading }"
            aria-hidden="true"
          />
          <span class="hidden sm:inline">Refresh</span>
        </button>
      </div>

      <div
        v-if="filteredOrders.length === 0"
        class="rounded-2xl bg-white border border-stone-200 p-10 text-center text-sm text-stone-500"
      >
        Belum ada pesanan pada filter ini.
      </div>

      <div v-else class="space-y-3.5">
        <article
          v-for="order in filteredOrders"
          :key="order.id"
          class="rounded-2xl bg-white border border-stone-200 p-4 shadow-xs space-y-3.5"
        >
          <!-- Order Header -->
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-extrabold text-sm text-red-600">{{ order.orderCode }}</span>
                <span class="text-xs text-stone-400">•</span>
                <span class="text-xs text-stone-500">{{ formatDateTime(order.createdAt) }}</span>
              </div>
              <h2 class="text-base font-bold text-stone-900 mt-0.5">
                {{ order.customerName }}
                <span class="text-xs font-normal text-stone-500">({{ order.customerWa }})</span>
              </h2>
            </div>

            <span
              class="rounded-full px-3 py-1 text-xs font-bold"
              :class="statusMeta[order.status]?.badge || 'bg-stone-100 text-stone-700'"
            >
              {{ statusMeta[order.status]?.label || order.status }}
            </span>
          </div>

          <!-- Delivery & Schedule Info -->
          <div class="rounded-xl bg-stone-50 border border-stone-200/80 p-3 text-xs space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2">
                <MapPin class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p v-if="order.deliveryType === 'pickup'" class="font-bold text-stone-800">
                    Ambil Sendiri di Toko
                  </p>
                  <template v-else>
                    <p class="font-bold text-stone-800">{{ order.addressDetail }}</p>
                    <p v-if="order.addressLandmark" class="text-stone-600">
                      Patokan: <span class="font-semibold text-stone-800">{{ order.addressLandmark }}</span>
                    </p>
                  </template>
                </div>
              </div>
              <button
                v-if="order.deliveryType === 'delivery'"
                type="button"
                class="shrink-0 inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] font-bold text-stone-600 hover:bg-stone-100 cursor-pointer"
                @click="copyOrderAddress(order)"
              >
                <Copy class="w-3 h-3" aria-hidden="true" />
                Salin
              </button>
            </div>

            <div class="flex items-center gap-2 text-stone-600">
              <Clock class="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Jadwal:
                <strong class="text-stone-800">
                  {{ order.scheduleType === 'scheduled' ? order.scheduledAt : 'Kirim Sekarang' }}
                </strong>
                • {{ order.paymentMethod }}
              </span>
            </div>
          </div>

          <!-- Order Items -->
          <ul class="space-y-1.5 text-sm border-t border-stone-100 pt-2.5">
            <li
              v-for="(item, idx) in order.items"
              :key="idx"
              class="flex items-start justify-between gap-2"
            >
              <div>
                <span class="font-bold text-stone-800">{{ item.qty }}x</span>
                <span class="font-medium text-stone-800"> {{ item.productName }}</span>
                <span v-if="item.variantName" class="text-xs text-stone-500"> ({{ item.variantName }})</span>
                <p v-if="item.notes" class="text-xs text-amber-700">Catatan: {{ item.notes }}</p>
              </div>
              <span class="font-semibold text-stone-800 tabular-nums shrink-0">
                {{ formatRupiah(item.unitPrice * item.qty) }}
              </span>
            </li>
          </ul>

          <p
            v-if="order.notes"
            class="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900"
          >
            <strong>Catatan Pelanggan:</strong> {{ order.notes }}
          </p>

          <!-- Total & Actions -->
          <div class="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <p class="text-xs text-stone-500">Total Tagihan</p>
              <p class="text-base font-extrabold text-red-600 tabular-nums">
                {{ formatRupiah(order.totalAmount) }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <a
                :href="buildCustomerChatUrl(order, state.store)"
                target="_blank"
                rel="noopener noreferrer"
                class="min-h-10 inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700 transition"
              >
                <MessageCircle class="w-4 h-4" />
                Chat WA
              </a>

              <button
                v-if="nextStatusAction[order.status]"
                type="button"
                class="min-h-10 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
                @click="updateOrderStatus(order.id, nextStatusAction[order.status].next)"
              >
                <component :is="nextStatusAction[order.status].icon" class="w-4 h-4" />
                {{ nextStatusAction[order.status].label }}
              </button>

              <button
                v-if="['pending', 'processing'].includes(order.status)"
                type="button"
                aria-label="Batalkan pesanan"
                class="min-h-10 inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
                @click="updateOrderStatus(order.id, 'cancelled')"
              >
                <XCircle class="w-4 h-4" />
                Batal
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- TAB 2: KELOLA MENU -->
    <section v-else-if="props.activeTab === 'menu'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-base font-bold text-stone-900">Daftar Menu ({{ state.products.length }})</h2>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="min-h-10 inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            @click="showCategories = !showCategories; categoryError = ''"
          >
            <Tags class="w-4 h-4 text-red-600" aria-hidden="true" />
            Kategori ({{ ownerCategories.length }})
          </button>
          <button
            type="button"
            class="min-h-10 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
            @click="showAddProduct ? resetProductForm() : (showAddProduct = true)"
          >
            <X v-if="showAddProduct" class="w-4 h-4" aria-hidden="true" />
            <Plus v-else class="w-4 h-4" aria-hidden="true" />
            {{ showAddProduct ? 'Tutup Form' : 'Tambah Menu' }}
          </button>
        </div>
      </div>

      <!-- Kelola Kategori Panel -->
      <div
        v-if="showCategories"
        class="rounded-2xl bg-white border border-stone-200 p-4 space-y-3 shadow-xs"
      >
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-stone-900">Kelola Kategori Menu</h3>
          <button
            type="button"
            aria-label="Tutup panel kategori"
            class="text-stone-400 hover:text-stone-700 cursor-pointer"
            @click="showCategories = false"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <form class="flex gap-2" @submit.prevent="handleAddCategory">
          <label for="new-cat-name" class="sr-only">Nama kategori baru</label>
          <input
            id="new-cat-name"
            v-model="newCategoryName"
            type="text"
            required
            placeholder="Tambah kategori (mis. Minuman)"
            class="flex-1 min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            class="min-h-10 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            Tambah
          </button>
        </form>

        <p v-if="categoryError" role="alert" class="text-xs font-semibold text-red-600">
          {{ categoryError }}
        </p>

        <ul class="divide-y divide-stone-100">
          <li
            v-for="cat in ownerCategories"
            :key="cat.id"
            class="py-2 flex items-center justify-between gap-2"
          >
            <div v-if="editingCatId === cat.id" class="flex-1 flex items-center gap-2">
              <input
                v-model="editingCatName"
                type="text"
                class="flex-1 min-h-9 rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                class="min-h-9 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                @click="handleSaveCategory(cat.id)"
              >
                Simpan
              </button>
              <button
                type="button"
                class="min-h-9 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 cursor-pointer"
                @click="editingCatId = null"
              >
                Batal
              </button>
            </div>
            <template v-else>
              <span class="text-sm font-semibold text-stone-800">{{ cat.name }}</span>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Ubah nama kategori"
                  class="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                  @click="editingCatId = cat.id; editingCatName = cat.name"
                >
                  <Pencil class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus kategori"
                  class="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  @click="handleDeleteCategory(cat.id)"
                >
                  <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </template>
          </li>
        </ul>
      </div>

      <!-- Form Tambah / Edit Menu -->
      <form
        v-if="showAddProduct"
        class="rounded-2xl bg-white border border-red-200 p-4 space-y-3 shadow-xs"
        @submit.prevent="handleCreateProduct"
      >
        <h3 class="text-sm font-bold text-stone-900">
          {{ editingProductId ? 'Edit Menu' : 'Menu Baru' }}
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="new-name" class="block text-xs font-semibold text-stone-700 mb-1">Nama Menu</label>
            <input
              id="new-name"
              v-model="newProduct.name"
              type="text"
              required
              placeholder="Contoh: Dimsum Nori"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label for="new-price" class="block text-xs font-semibold text-stone-700 mb-1">Harga (Rp)</label>
            <input
              id="new-price"
              v-model="newProduct.price"
              type="text"
              inputmode="numeric"
              required
              placeholder="15000"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label for="new-cat" class="block text-xs font-semibold text-stone-700 mb-1">Kategori</label>
            <select
              id="new-cat"
              v-model="newProduct.categoryId"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
            >
              <option v-for="cat in ownerCategories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>
          <div>
            <label for="new-emoji" class="block text-xs font-semibold text-stone-700 mb-1">Ikon Emoji</label>
            <input
              id="new-emoji"
              v-model="newProduct.emoji"
              type="text"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label for="new-desc" class="block text-xs font-semibold text-stone-700 mb-1">Deskripsi Singkat</label>
          <input
            id="new-desc"
            v-model="newProduct.description"
            type="text"
            placeholder="Isi ayam udang dibalut rumput laut..."
            class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label for="new-photo" class="block text-xs font-semibold text-stone-700 mb-1">
            Foto Menu (Opsional — otomatis dikompres WebP)
          </label>
          <div class="flex items-center gap-3">
            <input
              id="new-photo"
              type="file"
              accept="image/*"
              :disabled="uploadingPhoto"
              class="w-full max-w-full overflow-hidden text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-red-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-red-700 hover:file:bg-red-100 cursor-pointer"
              @change="handleNewProductPhoto"
            />
            <img
              v-if="newProduct.imageUrl"
              :src="newProduct.imageUrl"
              alt="Preview menu"
              class="h-10 w-10 rounded-lg object-cover border border-stone-200"
            />
          </div>
        </div>
        <!-- Varian / Ukuran Opsional -->
        <div class="space-y-2 rounded-xl bg-stone-50 border border-stone-200 p-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-stone-700">Varian / Ukuran (Opsional)</span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 cursor-pointer"
              @click="addVariantRow"
            >
              <Plus class="w-3 h-3" aria-hidden="true" />
              Tambah Varian
            </button>
          </div>
          <p v-if="newProduct.variants.length === 0" class="text-[11px] text-stone-500">
            Kosongkan jika menu hanya punya satu harga.
          </p>
          <div v-else class="space-y-2">
            <div
              v-for="(v, idx) in newProduct.variants"
              :key="v.id || idx"
              class="flex items-center gap-2"
            >
              <input
                v-model="v.name"
                type="text"
                placeholder="Mis. Isi 10 pcs / Medium"
                class="flex-1 min-h-9 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                v-model="v.price"
                type="text"
                inputmode="numeric"
                placeholder="Harga"
                class="w-24 min-h-9 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                aria-label="Hapus varian"
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                @click="removeVariantRow(idx)"
              >
                <X class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <label class="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
          <input v-model="newProduct.isPreOrder" type="checkbox" class="accent-red-600 w-4 h-4" />
          Menu Pre-Order (PO / Custom)
        </label>
        <div class="pt-1">
          <button
            type="submit"
            class="min-h-10 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            Simpan Menu
          </button>
        </div>
      </form>

      <!-- Product List -->
      <div class="space-y-2.5">
        <div
          v-for="prod in state.products"
          :key="prod.id"
          class="flex items-center justify-between gap-3 rounded-2xl bg-white border border-stone-200 p-3.5"
        >
          <div class="flex items-center gap-3 min-w-0">
            <label
              class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 overflow-hidden cursor-pointer group"
              title="Ubah foto menu"
            >
              <img
                v-if="prod.imageUrl"
                :src="prod.imageUrl"
                :alt="prod.name"
                class="h-full w-full object-cover"
              />
              <span v-else class="text-2xl" aria-hidden="true">{{ prod.emoji }}</span>
              <span class="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition">
                <Camera class="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                type="file"
                accept="image/*"
                class="sr-only"
                @change="handleExistingProductPhoto(prod.id, $event)"
              />
            </label>
            <div class="min-w-0">
              <p class="font-bold text-sm text-stone-900 truncate">{{ prod.name }}</p>
              <p class="text-xs text-stone-500 tabular-nums">
                {{ formatRupiah(prod.price) }}
                <span v-if="prod.isPreOrder" class="ml-1 text-amber-700 font-semibold">• PO</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="min-h-9 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer"
              :class="
                prod.isAvailable
                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                  : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
              "
              @click="toggleProductAvailability(prod.id)"
            >
              {{ prod.isAvailable ? 'Tersedia' : 'Habis' }}
            </button>
            <button
              type="button"
              aria-label="Edit menu"
              class="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition cursor-pointer"
              @click="startEditProduct(prod)"
            >
              <Pencil class="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              v-if="confirmDeleteId !== prod.id"
              type="button"
              aria-label="Hapus menu"
              class="flex h-9 w-9 items-center justify-center rounded-xl text-stone-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
              @click="confirmDeleteId = prod.id"
            >
              <Trash2 class="w-4 h-4" aria-hidden="true" />
            </button>
            <div v-else class="flex items-center gap-1">
              <button
                type="button"
                class="min-h-9 rounded-xl bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                @click="deleteProduct(prod.id); confirmDeleteId = null"
              >
                Hapus
              </button>
              <button
                type="button"
                class="min-h-9 rounded-xl border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                @click="confirmDeleteId = null"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 3: PENGATURAN TOKO -->
    <section v-else class="space-y-4">
      <div class="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
        <div class="flex items-center justify-between gap-4 pb-3 border-b border-stone-100">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Store class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-sm font-bold text-stone-900">Status Operasional Toko</h2>
              <p class="text-xs text-stone-500">Matikan sementara jika sedang libur atau kehabisan bahan</p>
            </div>
          </div>

          <button
            type="button"
            class="min-h-10 rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            :class="
              state.store.isOpen
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-stone-300 text-stone-800 hover:bg-stone-400'
            "
            @click="handleToggleOpen"
          >
            {{ state.store.isOpen ? 'TOKO BUKA' : 'TOKO TUTUP' }}
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1">
            <label for="set-name" class="block text-xs font-bold text-stone-700">Nama Usaha</label>
            <input
              id="set-name"
              v-model="state.store.name"
              type="text"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div class="space-y-1">
            <label for="set-wa" class="block text-xs font-bold text-stone-700">Nomor WA Penerima Order</label>
            <input
              id="set-wa"
              v-model="state.store.waNumber"
              type="tel"
              inputmode="tel"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div class="space-y-1">
            <label for="set-hours" class="block text-xs font-bold text-stone-700">Jam Buka</label>
            <input
              id="set-hours"
              v-model="state.store.openHours"
              type="text"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div class="space-y-1">
            <label for="set-delivery" class="block text-xs font-bold text-stone-700">Skema Ongkos Kirim</label>
            <select
              id="set-delivery"
              v-model="state.store.deliveryMode"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
            >
              <option value="included">Gratis / Sudah Termasuk di Harga</option>
              <option value="flat">Ongkir Flat</option>
              <option value="wa_confirm">Konfirmasi Ongkir via WA</option>
            </select>
          </div>
        </div>

        <div v-if="state.store.deliveryMode === 'flat'" class="space-y-1 max-w-xs">
          <label for="set-fee" class="block text-xs font-bold text-stone-700">Nominal Ongkir Flat (Rp)</label>
          <input
            id="set-fee"
            v-model.number="state.store.flatDeliveryFee"
            type="text"
            inputmode="numeric"
            class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <!-- Pengaturan Pembayaran Transfer & QRIS -->
        <div class="pt-3 border-t border-stone-100 space-y-3">
          <h3 class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Pengaturan Transfer & QRIS
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label for="set-bank" class="block text-xs font-bold text-stone-700">Bank / E-Wallet</label>
              <input
                id="set-bank"
                v-model="state.store.bankName"
                type="text"
                placeholder="Mis. BRI / DANA"
                class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div class="space-y-1">
              <label for="set-acc-num" class="block text-xs font-bold text-stone-700">No. Rekening / HP</label>
              <input
                id="set-acc-num"
                v-model="state.store.bankAccountNumber"
                type="text"
                inputmode="numeric"
                placeholder="1234-5678-9012"
                class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div class="space-y-1">
              <label for="set-acc-name" class="block text-xs font-bold text-stone-700">Atas Nama</label>
              <input
                id="set-acc-name"
                v-model="state.store.bankAccountName"
                type="text"
                placeholder="Sari Rahayu"
                class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label for="set-pay" class="block text-xs font-bold text-stone-700">Catatan Pembayaran (Opsional)</label>
            <input
              id="set-pay"
              v-model="state.store.paymentNote"
              type="text"
              placeholder="Mis. Kirim bukti transfer saat konfirmasi WA"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div class="space-y-2">
            <label for="set-qris" class="block text-xs font-bold text-stone-700">
              Gambar QRIS Toko (Opsional — otomatis dikompres WebP)
            </label>
            <div class="flex flex-wrap items-center gap-3">
              <input
                id="set-qris"
                type="file"
                accept="image/*"
                :disabled="uploadingPhoto"
                class="w-full max-w-full overflow-hidden text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-red-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-red-700 hover:file:bg-red-100 cursor-pointer"
                @change="handleQrisPhoto"
              />
              <div v-if="state.store.qrisImageUrl" class="flex items-center gap-3">
                <img
                  :src="state.store.qrisImageUrl"
                  alt="QRIS Toko"
                  class="h-28 w-28 rounded-xl object-contain border border-stone-200 bg-white p-1 shadow-xs"
                />
                <button
                  type="button"
                  class="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  @click="handleRemoveQris"
                >
                  Hapus QRIS
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="pt-2">
          <button
            type="button"
            class="min-h-11 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
            @click="handleSaveSettings"
          >
            <Save class="w-4 h-4" aria-hidden="true" />
            Simpan Pengaturan Toko
          </button>
        </div>
      </div>

      <!-- Ganti PIN Login Owner -->
      <form
        class="rounded-2xl bg-white border border-stone-200 p-5 space-y-4"
        @submit.prevent="handleChangePin"
      >
        <div class="flex items-center gap-3 pb-3 border-b border-stone-100">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
            <KeyRound class="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 class="text-sm font-bold text-stone-900">Keamanan & PIN Login</h2>
            <p class="text-xs text-stone-500">Ganti PIN default (123456) agar dashboard aman</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1">
            <label for="pin-current" class="block text-xs font-bold text-stone-700">PIN Lama</label>
            <input
              id="pin-current"
              v-model="pinForm.currentPin"
              type="password"
              inputmode="numeric"
              required
              placeholder="••••••"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div class="space-y-1">
            <label for="pin-new" class="block text-xs font-bold text-stone-700">PIN Baru (Min. 6 digit)</label>
            <input
              id="pin-new"
              v-model="pinForm.newPin"
              type="password"
              inputmode="numeric"
              minlength="6"
              required
              placeholder="••••••"
              class="w-full min-h-10 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <p v-if="pinForm.error" role="alert" class="text-xs text-red-600 font-semibold">
          {{ pinForm.error }}
        </p>

        <button
          type="submit"
          :disabled="pinForm.saving"
          class="min-h-10 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 disabled:bg-stone-300 transition cursor-pointer"
        >
          {{ pinForm.saving ? 'Menyimpan...' : 'Ubah PIN' }}
        </button>
      </form>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          class="min-h-11 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 transition cursor-pointer"
          @click="emit('logout')"
        >
          <LogOut class="w-4 h-4" aria-hidden="true" />
          Keluar dari Dashboard
        </button>

        <button
          v-if="state.backendMode === 'demo'"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          @click="resetDemoData"
        >
          <RotateCcw class="w-4 h-4" />
          Reset Data Demo ke Awal
        </button>
      </div>
    </section>
    <!-- QRIS Cropper Modal -->
    <QrisCropModal
      :file="pendingQrisFile"
      @close="pendingQrisFile = null"
      @cropped="handleCroppedQris"
    />
  </div>
</template>
