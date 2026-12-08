import { getAuthUser } from './api.js';

const GUEST_CART_KEY = 'motovn_guest_cart_v2';

function getCartStorageKey() {
  const user = getAuthUser();
  return user && user.ma_tai_khoan
    ? `motovn_user_cart_${user.ma_tai_khoan}`
    : GUEST_CART_KEY;
}

function readRaw(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRaw(key, items) {
  localStorage.setItem(key, JSON.stringify(items));
}

export function getCart() {
  return readRaw(getCartStorageKey());
}

export function saveCart(items) {
  writeRaw(getCartStorageKey(), items);
}

export function addToCart(newItem) {
  const items = getCart();
  const item = {
    uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ma_xe: Number(newItem.ma_xe),
    ten_phien_ban: newItem.ten_phien_ban,
    anh_dai_dien: newItem.anh_dai_dien,
    gia_niem_yet: Number(newItem.gia_niem_yet),
    loai_xe: newItem.loai_xe || null,
    dung_tich_xi_lanh_cc: newItem.dung_tich_xi_lanh_cc ?? null,
    ma_cua_hang: Number(newItem.ma_cua_hang),
    ten_cua_hang: newItem.ten_cua_hang || '',
    mode: ['dat_coc', 'mot_lan', 'tra_gop'].includes(newItem.mode) ? newItem.mode : 'dat_coc',
    ty_le_tra_truoc: Number(newItem.ty_le_tra_truoc || 20),
    tong_so_ky: Number(newItem.tong_so_ky || 12)
  };
  items.push(item);
  saveCart(items);
  return items;
}

export function updateCartItem(uid, patch) {
  const items = getCart().map((it) => (it.uid === uid ? { ...it, ...patch } : it));
  saveCart(items);
  return items;
}

export function removeCartItem(uid) {
  const items = getCart().filter((it) => it.uid !== uid);
  saveCart(items);
  return items;
}

export function clearCart() {
  saveCart([]);
}

export function mergeGuestCartToUser(userId) {
  if (!userId) return [];
  const guestItems = readRaw(GUEST_CART_KEY);
  const userKey = `motovn_user_cart_${userId}`;
  const userItems = readRaw(userKey);
  if (guestItems.length > 0) {
    const merged = [...userItems, ...guestItems];
    writeRaw(userKey, merged);
    localStorage.removeItem(GUEST_CART_KEY);
    return merged;
  }
  return userItems;
}

export function getItemDueNow(item) {
  const price = Number(item.gia_niem_yet || 0);
  if (item.mode === 'dat_coc') return Math.round(price * 0.10);
  if (item.mode === 'tra_gop') return Math.round((price * Number(item.ty_le_tra_truoc || 20)) / 100);
  return price;
}

export function getCartTotals(items = getCart()) {
  const totalVehiclePrice = items.reduce((s, it) => s + Number(it.gia_niem_yet || 0), 0);
  const totalDueNow = items.reduce((s, it) => s + getItemDueNow(it), 0);
  return { count: items.length, totalVehiclePrice, totalDueNow };
}
