<script setup>
import { ref, reactive, watch, onMounted, onBeforeUnmount } from 'vue';
import { X, ZoomIn, Check, Move, RotateCcw } from '@lucide/vue';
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
const baseSize = reactive({ w: 0, h: 0 });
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
      baseSize.w = 0;
      baseSize.h = 0;
      resetTransform();
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } else if (dialogRef.value?.open) {
      dialogRef.value.close();
    }
  }
);

function resetTransform() {
  zoom.value = 1;
  offsetX.value = 0;
  offsetY.value = 0;
}

function onImageLoad(e) {
  const nw = e.target.naturalWidth || 1;
  const nh = e.target.naturalHeight || 1;
  // Fit whole image inside VIEW_SIZE at zoom = 1 so tall screenshots are fully visible
  const baseScale = Math.min(VIEW_SIZE / nw, VIEW_SIZE / nh);
  baseSize.w = nw * baseScale;
  baseSize.h = nh * baseScale;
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
  if (!imgEl.value || !baseSize.w) return;

  const OUT_SIZE = 800;
  const ratio = OUT_SIZE / VIEW_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = OUT_SIZE;
  canvas.height = OUT_SIZE;
  const ctx = canvas.getContext('2d');

  // White background so transparent or padded areas stay clean for QR scanners
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, OUT_SIZE, OUT_SIZE);

  // Exact 1:1 match with CSS transform
  const drawW = baseSize.w * zoom.value * ratio;
  const drawH = baseSize.h * zoom.value * ratio;
  const centerX = OUT_SIZE / 2 + offsetX.value * ratio;
  const centerY = OUT_SIZE / 2 + offsetY.value * ratio;

  ctx.drawImage(imgEl.value, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);

  const blob = await new Promise((resolve) => {
    canvas.toBlob(
      (b) => {
        if (b) return resolve(b);
        canvas.toBlob((jpg) => resolve(jpg), 'image/jpeg', 0.92);
      },
      'image/webp',
      0.92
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
      <div class="flex items-center justify-between text-xs text-stone-500">
        <span class="inline-flex items-center gap-1.5">
          <Move class="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
          Geser & zoom agar pas di kotak QR
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 hover:text-red-600 cursor-pointer"
          @click="resetTransform"
        >
          <RotateCcw class="w-3 h-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      <!-- Square Crop Viewport -->
      <div
        class="relative mx-auto overflow-hidden rounded-2xl border-2 border-red-600 bg-white touch-none select-none cursor-grab active:cursor-grabbing"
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
          class="pointer-events-none absolute top-1/2 left-1/2 max-w-none origin-center"
          :style="
            baseSize.w
              ? {
                  width: `${baseSize.w}px`,
                  height: `${baseSize.h}px`,
                  transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${zoom})`,
                }
              : { opacity: 0 }
          "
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
          max="5"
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
