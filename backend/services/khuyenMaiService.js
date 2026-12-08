'use strict';

function normalizeVoucherCode(code) {
  return String(code || '').trim().toUpperCase();
}

function validateVoucherForItems(voucher, items = []) {
  if (!voucher) {
    const err = new Error('Ma voucher khong ton tai');
    err.status = 404;
    throw err;
  }
  if (voucher.trang_thai !== 'hoat_dong') {
    const err = new Error('Ma voucher dang tam dung');
    err.status = 400;
    throw err;
  }

  const now = new Date();
  if (new Date(voucher.ngay_bat_dau) > now) {
    const err = new Error('Ma voucher chua den thoi gian ap dung');
    err.status = 400;
    throw err;
  }
  if (new Date(voucher.ngay_ket_thuc) < now) {
    const err = new Error('Ma voucher da het han');
    err.status = 400;
    throw err;
  }
  if (voucher.so_luot_toi_da !== null && voucher.so_luot_toi_da !== undefined && Number(voucher.da_su_dung) >= Number(voucher.so_luot_toi_da)) {
    const err = new Error('Ma voucher da het luot su dung');
    err.status = 400;
    throw err;
  }

  // Voucher ap dung cho don mua xe (mot_lan / tra_gop); dat_coc giu cho 10% theo gia niem yet do trigger MySQL quy dinh
  const eligible = items
    .map((it, idx) => ({
      idx,
      mode: it.mode,
      price: Math.round(Number(it.gia_niem_yet || 0))
    }))
    .filter(x => (x.mode === 'mot_lan' || x.mode === 'tra_gop') && x.price > 0);

  if (eligible.length === 0) {
    const err = new Error('Voucher chi ap dung cho xe chon Mua 1 lan hoac Tra gop (khong giam tien dat coc 10%)');
    err.status = 400;
    throw err;
  }

  const eligibleSubtotal = eligible.reduce((s, x) => s + x.price, 0);
  const minOrder = Number(voucher.don_toi_thieu || 0);
  if (eligibleSubtotal < minOrder) {
    const err = new Error(`Don mua xe toi thieu ${Math.round(minOrder).toLocaleString('vi-VN')} d de ap dung ma nay`);
    err.status = 400;
    throw err;
  }

  const val = Number(voucher.gia_tri_giam || 0);
  let rawDiscount = 0;
  if (voucher.loai_giam === 'phan_tram') {
    rawDiscount = Math.round((eligibleSubtotal * val) / 100);
    if (voucher.giam_toi_da !== null && voucher.giam_toi_da !== undefined) {
      rawDiscount = Math.min(rawDiscount, Math.round(Number(voucher.giam_toi_da)));
    }
  } else {
    rawDiscount = Math.round(val);
  }

  // Dam bao moi don hang van giu toi thieu 100.000 d
  const maxSafeDiscount = eligible.reduce((s, x) => s + Math.max(0, x.price - 100000), 0);
  const totalDiscount = Math.max(0, Math.min(rawDiscount, maxSafeDiscount));

  const itemDiscounts = new Map();
  let allocated = 0;
  for (let i = 0; i < eligible.length; i++) {
    const item = eligible[i];
    const maxItemDisc = Math.max(0, item.price - 100000);
    let d;
    if (i === eligible.length - 1) {
      d = Math.min(maxItemDisc, totalDiscount - allocated);
    } else {
      d = Math.min(maxItemDisc, Math.floor((totalDiscount * item.price) / eligibleSubtotal));
    }
    allocated += d;
    itemDiscounts.set(item.idx, d);
  }

  const perItemArray = items.map((_, idx) => itemDiscounts.get(idx) || 0);
  const actualTotalDiscount = perItemArray.reduce((s, d) => s + d, 0);

  return {
    ma_khuyen_mai: voucher.ma_khuyen_mai,
    ma_voucher: voucher.ma_voucher,
    ten_chuong_trinh: voucher.ten_chuong_trinh,
    loai_giam: voucher.loai_giam,
    gia_tri_giam: Number(voucher.gia_tri_giam),
    giam_toi_da: voucher.giam_toi_da !== null ? Number(voucher.giam_toi_da) : null,
    don_toi_thieu: minOrder,
    eligible_subtotal: eligibleSubtotal,
    so_tien_giam: actualTotalDiscount,
    tong_sau_giam: eligibleSubtotal - actualTotalDiscount,
    per_item_discounts: perItemArray,
    itemDiscounts
  };
}

module.exports = { normalizeVoucherCode, validateVoucherForItems };
