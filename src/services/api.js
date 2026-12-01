async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request gagal (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getStore(slug) {
    const path = slug ? `/api/store/${encodeURIComponent(slug)}` : '/api/store';
    return request(path);
  },

  createOrder(slug, payload) {
    const path = slug
      ? `/api/store/${encodeURIComponent(slug)}/orders`
      : '/api/store/orders';
    return request(path, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  trackOrder(slug, orderCode, last4) {
    const cleanCode = String(orderCode || '').replace(/^#/, '');
    const query = last4 ? `?v=${encodeURIComponent(last4)}` : '';
    const path = slug
      ? `/api/store/${encodeURIComponent(slug)}/orders/${encodeURIComponent(cleanCode)}${query}`
      : `/api/store/orders/${encodeURIComponent(cleanCode)}${query}`;
    return request(path);
  },

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/owner/upload', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Upload gagal (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  },

  ownerLogin(slug, pin) {
    return request('/api/owner/login', {
      method: 'POST',
      body: JSON.stringify({ slug, pin }),
    });
  },

  ownerLogout() {
    return request('/api/owner/logout', { method: 'POST' });
  },

  getOwnerMe() {
    return request('/api/owner/me');
  },

  getOwnerOrders(status = 'all') {
    return request(`/api/owner/orders?status=${encodeURIComponent(status)}`);
  },

  updateOrderStatus(orderId, status) {
    return request(`/api/owner/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  createCategory(name) {
    return request('/api/owner/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  updateCategory(categoryId, name) {
    return request(`/api/owner/categories/${encodeURIComponent(categoryId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  deleteCategory(categoryId) {
    return request(`/api/owner/categories/${encodeURIComponent(categoryId)}`, {
      method: 'DELETE',
    });
  },

  createProduct(payload) {
    return request('/api/owner/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProduct(productId, payload) {
    return request(`/api/owner/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteProduct(productId) {
    return request(`/api/owner/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
  },

  updateStore(payload) {
    return request('/api/owner/store', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changeOwnerPin(currentPin, newPin) {
    return request('/api/owner/pin', {
      method: 'PATCH',
      body: JSON.stringify({ currentPin, newPin }),
    });
  },
};
