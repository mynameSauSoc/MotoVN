'use strict';

const express = require('express');
const { Op, UniqueConstraintError, ValidationError } = require('sequelize');
const { KhuyenMai, XeMay } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const { normalizeVoucherCode, validateVoucherForItems } = require('../services/khuyenMaiService');

const router = express.Router();
const admin = [requireAuth, requireRole('admin')];
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const idOK = v => /^[1-9]\d*$/.test(String(v ?? ''));

function parseVoucherBody(body, isCreate = true) {
  const data = {};
  if (isCreate || body.ma_voucher !== undefined) {
    const code = normalizeVoucherCode(body.ma_voucher);
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
      throw new Error('Ma voucher chi gom chu hoa, so, _ hoac - (3-40 ky tu)');
    }
    data.ma_voucher = code;
  }
  if (isCreate || body.ten_chuong_trinh !== undefined) {
    const name = typeof body.ten_chuong_trinh === 'string' ? body.ten_chuong_trinh.trim() : '';
    if (!name || name.length > 150) {
      throw new Error('Ten chuong trinh khong hop le (1-150 ky tu)');
    }
    data.ten_chuong_trinh = name;
  }
  if (isCreate || body.loai_giam !== undefined) {
    if (!['phan_tram', 'so_tien'].includes(body.loai_giam)) {
      throw new Error('loai_giam phai la phan_tram hoac so_tien');
    }
    data.loai_giam = body.loai_giam;
  }
  if (isCreate || body.gia_tri_giam !== undefined) {
    const v = Number(body.gia_tri_giam);
    const type = data.loai_giam || body.loai_giam;
    if (!Number.isFinite(v) || v <= 0 || (type === 'phan_tram' && v > 80)) {
      throw new Error('Gia tri giam khong hop le (phan tram <= 80% hoac so tien > 0)');
    }
    data.gia_tri_giam = v;
  }
  if (body.giam_toi_da !== undefined) {
    if (body.giam_toi_da === null || String(body.giam_toi_da).trim() === '') {
      data.giam_toi_da = null;
    } else {
      const m = Number(body.giam_toi_da);
      if (!Number.isFinite(m) || m <= 0) throw new Error('giam_toi_da khong hop le');
      data.giam_toi_da = m;
    }
  }
  if (body.don_toi_thieu !== undefined) {
    const min = body.don_toi_thieu === null || String(body.don_toi_thieu).trim() === '' ? 0 : Number(body.don_toi_thieu);
    if (!Number.isFinite(min) || min < 0) throw new Error('don_toi_thieu khong hop le');
    data.don_toi_thieu = min;
  }
  if (body.so_luot_toi_da !== undefined) {
    if (body.so_luot_toi_da === null || String(body.so_luot_toi_da).trim() === '') {
      data.so_luot_toi_da = null;
    } else {
      const lim = Number(body.so_luot_toi_da);
      if (!Number.isInteger(lim) || lim < 1) throw new Error('so_luot_toi_da phai la so nguyen >= 1');
      data.so_luot_toi_da = lim;
    }
  }
  if (isCreate || body.ngay_bat_dau !== undefined) {
    const d1 = new Date(body.ngay_bat_dau);
    if (Number.isNaN(d1.getTime())) throw new Error('ngay_bat_dau khong hop le');
    data.ngay_bat_dau = d1;
  }
  if (isCreate || body.ngay_ket_thuc !== undefined) {
    const d2 = new Date(body.ngay_ket_thuc);
    if (Number.isNaN(d2.getTime())) throw new Error('ngay_ket_thuc khong hop le');
    data.ngay_ket_thuc = d2;
  }
  if (data.ngay_bat_dau && data.ngay_ket_thuc && data.ngay_ket_thuc <= data.ngay_bat_dau) {
    throw new Error('ngay_ket_thuc phai sau ngay_bat_dau');
  }
  if (body.trang_thai !== undefined) {
    if (!['hoat_dong', 'tam_dung'].includes(body.trang_thai)) {
      throw new Error('trang_thai khong hop le');
    }
    data.trang_thai = body.trang_thai;
  }
  if (body.mo_ta !== undefined) {
    data.mo_ta = body.mo_ta ? String(body.mo_ta).trim().slice(0, 255) : null;
  }
  return data;
}

// Public: danh sach voucher dang hoat dong & con hieu luc
router.get('/cong-khai', wrap(async (req, res) => {
  const now = new Date();
  const rows = await KhuyenMai.findAll({
    where: {
      trang_thai: 'hoat_dong',
      ngay_bat_dau: { [Op.lte]: now },
      ngay_ket_thuc: { [Op.gte]: now }
    },
    order: [['ma_khuyen_mai', 'DESC']]
  });
  const active = rows.filter(v => v.so_luot_toi_da === null || Number(v.da_su_dung) < Number(v.so_luot_toi_da));
  return res.json({ success: true, data: active });
}));

// Public/Customer: kiem tra & tinh so tien giam theo gio hang thuc te tu DB
router.post('/kiem-tra', wrap(async (req, res) => {
  const { ma_voucher, items } = req.body || {};
  const code = normalizeVoucherCode(ma_voucher);
  if (!code) {
    return res.status(400).json({ success: false, message: 'Vui long nhap ma voucher' });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 10) {
    return res.status(400).json({ success: false, message: 'Gio hang khong hop le' });
  }

  const bikeIds = [...new Set(items.map(it => Number(it.ma_xe)).filter(id => Number.isSafeInteger(id) && id > 0))];
  if (bikeIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Danh sach ma xe khong hop le' });
  }
  const bikes = await XeMay.findAll({ where: { ma_xe: bikeIds } });
  if (bikes.length !== bikeIds.length) {
    return res.status(404).json({ success: false, message: 'Co mau xe khong ton tai trong he thong' });
  }
  const bikeMap = new Map(bikes.map(b => [Number(b.ma_xe), b]));

  const resolvedItems = items.map(it => {
    const bike = bikeMap.get(Number(it.ma_xe));
    if (!bike) {
      return { ma_xe: Number(it.ma_xe), mode: 'dat_coc', gia_niem_yet: 0 };
    }
    return {
      ma_xe: Number(it.ma_xe),
      mode: ['dat_coc', 'mot_lan', 'tra_gop'].includes(it.mode) ? it.mode : 'dat_coc',
      gia_niem_yet: Number(bike.gia_niem_yet)
    };
  });

  const voucher = await KhuyenMai.findOne({ where: { ma_voucher: code } });
  try {
    const result = validateVoucherForItems(voucher, resolvedItems);
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(err.status || 400).json({ success: false, message: err.message });
  }
}));

// Admin CRUD
router.get('/', ...admin, wrap(async (req, res) => {
  const rows = await KhuyenMai.findAll({ order: [['ma_khuyen_mai', 'DESC']] });
  return res.json({ success: true, data: rows });
}));

router.post('/', ...admin, wrap(async (req, res) => {
  let payload;
  try {
    payload = parseVoucherBody(req.body || {}, true);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  try {
    const created = await KhuyenMai.create(payload);
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ success: false, message: 'Ma voucher da ton tai' });
    }
    if (err instanceof ValidationError) {
      return res.status(400).json({ success: false, message: 'Du lieu khong hop le' });
    }
    throw err;
  }
}));

router.put('/:id', ...admin, wrap(async (req, res) => {
  if (!idOK(req.params.id)) {
    return res.status(400).json({ success: false, message: 'ID khong hop le' });
  }
  const existing = await KhuyenMai.findByPk(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Khong tim thay voucher' });
  }
  let payload;
  try {
    const merged = {
      loai_giam: existing.loai_giam,
      gia_tri_giam: existing.gia_tri_giam,
      ngay_bat_dau: existing.ngay_bat_dau,
      ngay_ket_thuc: existing.ngay_ket_thuc,
      ...(req.body || {})
    };
    payload = parseVoucherBody(merged, false);
    const finalType = payload.loai_giam ?? existing.loai_giam;
    const finalVal = Number(payload.gia_tri_giam ?? existing.gia_tri_giam);
    if (finalType === 'phan_tram' && finalVal > 80) {
      throw new Error('Gia tri giam phan tram toi da 80%');
    }
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  try {
    await existing.update(payload);
    return res.json({ success: true, data: existing });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ success: false, message: 'Ma voucher da ton tai' });
    }
    throw err;
  }
}));

router.delete('/:id', ...admin, wrap(async (req, res) => {
  if (!idOK(req.params.id)) {
    return res.status(400).json({ success: false, message: 'ID khong hop le' });
  }
  const existing = await KhuyenMai.findByPk(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Khong tim thay voucher' });
  }
  await existing.destroy();
  return res.json({ success: true, message: 'Da xoa voucher' });
}));

module.exports = router;
