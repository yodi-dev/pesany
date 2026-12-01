export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export function normalizeWaNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function buildOrderWhatsAppUrl(order, store) {
  const targetPhone = normalizeWaNumber(store.waNumber);
  const itemsText = order.items
    .map((item) => {
      const variantLabel = item.variantName ? ` (${item.variantName})` : '';
      const noteLabel = item.notes ? `\n   _Catatan: ${item.notes}_` : '';
      return `- ${item.qty}x ${item.productName}${variantLabel} = ${formatRupiah(item.unitPrice * item.qty)}${noteLabel}`;
    })
    .join('\n');

  const deliveryLabel =
    order.deliveryType === 'pickup'
      ? 'Ambil Sendiri di Toko'
      : `Diantar ke Alamat\nAlamat: ${order.addressDetail}\nPatokan: ${order.addressLandmark || '-'}`;

  const scheduleLabel =
    order.scheduleType === 'scheduled' && order.scheduledAt
      ? `Terjadwal (${order.scheduledAt})`
      : 'Kirim Sekarang';

  const feeLabel =
    store.deliveryMode === 'flat' && order.deliveryType === 'delivery'
      ? `\nOngkir: ${formatRupiah(order.deliveryFee)}`
      : store.deliveryMode === 'wa_confirm' && order.deliveryType === 'delivery'
        ? '\nOngkir: Konfirmasi via WA'
        : '';

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://pesany.awanbeo.my.id';
  const last4 = String(order.customerWa || '').replace(/\D/g, '').slice(-4);
  const codeParam = encodeURIComponent(String(order.orderCode || '').replace(/^#/, ''));
  const trackUrl = last4
    ? `${origin}/order/${codeParam}?v=${encodeURIComponent(last4)}`
    : `${origin}/order/${codeParam}`;

  const message = [
    `Halo *${store.name}*, saya mau konfirmasi pesanan:`,
    '',
    `*Kode Order:* ${order.orderCode}`,
    `*Pemesan:* ${order.customerName} (${order.customerWa})`,
    `*Pengiriman:* ${deliveryLabel}`,
    `*Jadwal:* ${scheduleLabel}`,
    `*Pembayaran:* ${order.paymentMethod}`,
    '',
    '*Daftar Pesanan:*',
    itemsText,
    feeLabel,
    `*Total:* ${formatRupiah(order.totalAmount)}`,
    order.notes ? `*Catatan Tambahan:* ${order.notes}` : '',
    '',
    `Lacak status: ${trackUrl}`,
    'Mohon diproses ya kak, terima kasih!',
  ]
    .filter((line) => line !== undefined && line !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerChatUrl(order, store) {
  const customerPhone = normalizeWaNumber(order.customerWa);
  const statusMap = {
    pending: 'sudah kami terima dan sedang kami cek ya',
    processing: 'sedang kami siapkan/masak ya',
    delivering: 'sedang dalam perjalanan ke lokasi kakak ya',
    completed: 'sudah selesai. Terima kasih sudah memesan!',
    cancelled: 'mohon maaf harus kami batalkan',
  };
  const statusText = statusMap[order.status] || 'sedang kami proses';
  const msg = `Halo Kak ${order.customerName}, pesanan *${order.orderCode}* di *${store.name}* ${statusText}.`;
  return `https://wa.me/${customerPhone}?text=${encodeURIComponent(msg)}`;
}
