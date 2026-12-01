<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { X, ZoomIn, Check, Move } from '@lucide/vue';
import { attachDialogLightDismiss } from '../utils/dialog';

const props = defineProps({
  file: { type: Object, default: null },
});

const emit = defineEmits(['close', 'cropped']);

const dialogRef = ref(null);
const imgEl = ref(null);
const imgUrl = ref('');
const zoom = ref(1);
const offsetX = ref(0);
const offsetY = ref(0);
const isDragging = ref(false);
const dragStart = { x: 0, y: 0, ox: 0, oy: 0 };
const naturalSize = { w: 0, h: 0 };
let cleanupDismiss = () => {};

const VIEW_SIZE = 280; // px square crop viewport

onMounted(() => {
  if (dialogRef.value) {
    cleanupDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  cleanupDismiss();
  if (imgUrl.value) URL.revokeObjectURL(imgUrl.value);
});

watch(
  () => props.file,
  (newFile) => {
    if (imgUrl.value) {
      URL.revokeObjectURL(imgUrl.value);
      imgUrl.value = '';
    }
    if (newFile) {
      imgUrl.value = URL.createObjectURL(newFile);
      zoom.value = 1;
      offsetX.value = 0;
      offsetY.value = 0;
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } else if (dialogRef.value?.open) {
      dialogRef.value.close();
    }
  }
);

function onImageLoad(e) {
  naturalSize.w = e.target.naturalWidth || 1;
  naturalSize.h = e.target.naturalHeight || 1;
}

function onPointerDown(e) {
  isDragging.value = true;
  dragStart.x = e.clientX;
  dragStart.y = e.clientY;
  dragStart.ox = offsetX.value;
  dragStart.oy = offsetY.value;
  e.currentTarget.setPointerCapture?.(e.pointerId);
}

function onPointerMove(e) {
  if (!isDragging.value) return;
  offsetX.value = dragStart.ox + (e.clientX - dragStart.x);
  offsetY.value = dragStart.oy + (e.clientY - dragStart.y);
}

function onPointerUp() {
  isDragging.value = false;
}

async function handleConfirmCrop() {
  if (!imgEl.value || !naturalSize.w) return;

  const OUT_SIZE = 800;
  const canvas = document.createElement('canvas');
  canvas.width = OUT_SIZE;
  canvas.height = OUT_SIZE;
  const ctx = canvas.getContext('2d');

  // White background so transparent PNGs stay readable
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, OUT_SIZE, OUT_SIZE);

  // Base scale: fit shorter side or cover square viewport
  const baseScale = Math.max(VIEW_SIZE / naturalSize.w, VIEW_SIZE / naturalSize.h);
  const effectiveScale = baseScale * zoom.value;
  const drawW = naturalSize.w * effectiveScale * (OUT_SIZE / VIEW_SIZE);
  const drawH = naturalSize.h * effectiveScale * (OUT_SIZE / VIEW_SIZE);

  const centerX = OUT_SIZE / 2 + offsetX.value * (OUT_SIZE / VIEW_SIZE);
  const centerY = OUT_SIZE / 2 + offsetY.value * (OUT_SIZE / VIEW_SIZE);

  ctx.drawImage(imgEl.value, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);

  const blob = await new Promise((resolve) => {
    canvas.toBlob(
      (b) => {
        if (b) return resolve(b);
        canvas.toBlob((jpg) => resolve(jpg), 'image/jpeg', 0.9);
      },
      'image/webp',
      0.9
    );
  });

  if (blob) {
    const croppedFile = new File([blob], 'qris-cropped.webp', {
      type: blob.type || 'image/webp',
    });
    emit('cropped', croppedFile);
  }
  handleClose();
}

function handleClose() {
  if (dialogRef.value?.open) {
    dialogRef.value.close();
  }
  emit('close');
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="qris-crop-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-white p-0 text-stone-900 shadow-2xl border border-stone-200 overflow-hidden"
    @close="emit('close')"
  >
    <div class="flex items-center justify-between border-b border-stone-200 px-4 py-3">
      <h1 id="qris-crop-title" class="text-sm font-bold text-stone-900">
        Potong (Crop) Gambar QRIS
      </h1>
      <button
        type="button"
        aria-label="Tutup cropper"
        class="flex h-8 w-8 items-center justify-center rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
        @click="handleClose"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <div class="p-4 space-y-4">
      <p class="flex items-center justify-center gap-1.5 text-xs text-stone-500">
        <Move class="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
        Geser dan perbesar agar pas di kotak kode QR
      </p>

      <!-- Square Crop Viewport -->
      <div
        class="relative mx-auto overflow-hidden rounded-2xl border-2 border-red-600 bg-stone-100 touch-none select-none cursor-grab active:cursor-grabbing"
        :style="{ width: `${VIEW_SIZE}px`, height: `${VIEW_SIZE}px` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <img
          v-if="imgUrl"
          ref="imgEl"
          :src="imgUrl"
          alt="Preview crop QRIS"
          draggable="false"
          class="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
          :style="{
            minWidth: '100%',
            minHeight: '100%',
            transform: `translate(-50%, -50%) translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
          }"
          @load="onImageLoad"
        />
      </div>

      <!-- Zoom Slider -->
      <div class="flex items-center gap-3 px-2">
        <ZoomIn class="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
        <label for="qris-zoom" class="sr-only">Perbesar gambar</label>
        <input
          id="qris-zoom"
          v-model.number="zoom"
          type="range"
          min="1"
          max="3"
          step="0.05"
          class="w-full accent-red-600 cursor-pointer"
        />
        <span class="text-xs font-mono font-bold text-stone-600 w-10 text-right">
          {{ zoom.toFixed(1) }}x
        </span>
      </div>
    </div>

    <div class="border-t border-stone-200 bg-stone-50 p-3.5 flex items-center gap-2.5">
      <button
        type="button"
        class="flex-1 min-h-10 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
        @click="handleClose"
      >
        Batal
      </button>
      <button
        type="button"
        class="flex-1 min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
        @click="handleConfirmCrop"
      >
        <Check class="w-4 h-4" aria-hidden="true" />
        Gunakan QRIS Ini
      </button>
    </div>
  </dialog>
</template>
