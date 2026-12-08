'use strict';

const express = require('express');
const {
  DonHang,
  DatCoc,
  HopDongTraGop,
  LichTraGop,
  CongNoTraGop,
  ThanhToan,
  XeMay,
  XeCuThe,
  CuaHang,
  TaiKhoan,
  CaiDat
} = require('../models');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const {
  generateInvoicePdf,
  generateDepositPdf,
  generateContractPdf,
  generateRevenueWorkbook,
  generateInventoryWorkbook,
  generateDebtWorkbook
} = require('../services/exportService');

const router = express.Router();
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const idOK = v => /^[1-9]\d*$/.test(String(v ?? ''));

async function getBrandInfo() {
  const rows = await CaiDat.findAll();
  const s = Object.fromEntries(rows.map(r => [r.khoa, r.gia_tri]));
  return {
    ten: s.ten_thuong_hieu || 'MotoVN',
    hotline: s.so_hotline || '1900 6868',
    dia_chi: s.dia_chi_tru_so || 'Hệ thống Showroom MotoVN'
  };
}

function canAccessRecord(req, ownerId, storeId) {
  if (req.roleName === 'admin') return true;
  if (req.roleName === 'nhan_vien') {
    return Boolean(req.account.ma_cua_hang) && Number(storeId) === Number(req.account.ma_cua_hang);
  }
  return Number(ownerId) === Number(req.account.ma_tai_khoan);
}

// 1. PDF Hoa don / Don hang
router.get('/pdf/hoa-don/:ma_don_hang', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  if (!idOK(req.params.ma_don_hang)) return fail(res, 400, 'Ma don hang khong hop le');
  const order = await DonHang.findByPk(req.params.ma_don_hang);
  if (!order) return fail(res, 404, 'Khong tim thay don hang');
  if (!canAccessRecord(req, order.ma_tai_khoan, order.ma_cua_hang)) {
    return fail(res, 403, 'Khong co quyen xuat chung tu don hang nay');
  }

  const [brand, customer, bike, unit, store, payments] = await Promise.all([
    getBrandInfo(),
    TaiKhoan.findByPk(order.ma_tai_khoan, { attributes: ['ma_tai_khoan', 'ho_ten', 'email', 'so_dien_thoai'] }),
    XeMay.findByPk(order.ma_xe),
    XeCuThe.findByPk(order.ma_xe_cu_the),
    order.ma_cua_hang ? CuaHang.findByPk(order.ma_cua_hang) : null,
    ThanhToan.findAll({ where: { ma_don_hang: order.ma_don_hang }, order: [['ma_thanh_toan', 'ASC']] })
  ]);

  const pdfBuf = await generateInvoicePdf({ brand, order, customer, bike, unit, store, payments });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="hoa-don-DH-${order.ma_don_hang}.pdf"`);
  return res.send(pdfBuf);
}));

// 2. PDF Phieu dat coc 10%
router.get('/pdf/phieu-coc/:ma_dat_coc', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  if (!idOK(req.params.ma_dat_coc)) return fail(res, 400, 'Ma dat coc khong hop le');
  const deposit = await DatCoc.findByPk(req.params.ma_dat_coc);
  if (!deposit) return fail(res, 404, 'Khong tim thay phieu dat coc');
  if (!canAccessRecord(req, deposit.ma_tai_khoan, deposit.ma_cua_hang)) {
    return fail(res, 403, 'Khong co quyen xuat phieu dat coc nay');
  }

  const [brand, customer, bike, unit, store, payments] = await Promise.all([
    getBrandInfo(),
    TaiKhoan.findByPk(deposit.ma_tai_khoan, { attributes: ['ma_tai_khoan', 'ho_ten', 'email', 'so_dien_thoai'] }),
    XeMay.findByPk(deposit.ma_xe),
    XeCuThe.findByPk(deposit.ma_xe_cu_the),
    deposit.ma_cua_hang ? CuaHang.findByPk(deposit.ma_cua_hang) : null,
    ThanhToan.findAll({ where: { ma_dat_coc: deposit.ma_dat_coc }, order: [['ma_thanh_toan', 'ASC']] })
  ]);

  const pdfBuf = await generateDepositPdf({ brand, deposit, customer, bike, unit, store, payments });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="phieu-coc-DC-${deposit.ma_dat_coc}.pdf"`);
  return res.send(pdfBuf);
}));

// 3. PDF Hop dong tra gop & Lich thanh toan
router.get('/pdf/hop-dong/:ma_hop_dong', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  if (!idOK(req.params.ma_hop_dong)) return fail(res, 400, 'Ma hop dong khong hop le');
  const contract = await HopDongTraGop.findByPk(req.params.ma_hop_dong);
  if (!contract) return fail(res, 404, 'Khong tim thay hop dong tra gop');
  const order = await DonHang.findByPk(contract.ma_don_hang);
  if (!order) return fail(res, 404, 'Khong tim thay don hang');
  if (!canAccessRecord(req, order.ma_tai_khoan, order.ma_cua_hang)) {
    return fail(res, 403, 'Khong co quyen xuat hop dong nay');
  }

  const [brand, customer, bike, unit, store, schedule, debt] = await Promise.all([
    getBrandInfo(),
    TaiKhoan.findByPk(order.ma_tai_khoan, { attributes: ['ma_tai_khoan', 'ho_ten', 'email', 'so_dien_thoai'] }),
    XeMay.findByPk(order.ma_xe),
    XeCuThe.findByPk(order.ma_xe_cu_the),
    order.ma_cua_hang ? CuaHang.findByPk(order.ma_cua_hang) : null,
    LichTraGop.findAll({ where: { ma_hop_dong: contract.ma_hop_dong }, order: [['so_ky', 'ASC']] }),
    CongNoTraGop.findOne({ where: { ma_hop_dong: contract.ma_hop_dong } })
  ]);

  const pdfBuf = await generateContractPdf({ brand, contract, order, customer, bike, unit, store, schedule, debt });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="hop-dong-${contract.so_hop_dong}.pdf"`);
  return res.send(pdfBuf);
}));

// 4. Excel Bao cao Doanh thu (Admin)
router.get('/excel/doanh-thu', requireAuth, requireRole('admin'), wrap(async (req, res) => {
  const [orders, payments, bikes, stores, users] = await Promise.all([
    DonHang.findAll({ order: [['ma_don_hang', 'DESC']] }),
    ThanhToan.findAll({ order: [['ma_thanh_toan', 'DESC']] }),
    XeMay.findAll(),
    CuaHang.findAll(),
    TaiKhoan.findAll({ attributes: ['ma_tai_khoan', 'ho_ten', 'email'] })
  ]);
  const buf = await generateRevenueWorkbook({
    orders,
    payments,
    bikeMap: new Map(bikes.map(b => [Number(b.ma_xe), b])),
    storeMap: new Map(stores.map(s => [Number(s.ma_cua_hang), s])),
    userMap: new Map(users.map(u => [Number(u.ma_tai_khoan), u]))
  });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="bao-cao-doanh-thu.xlsx"');
  return res.send(Buffer.from(buf));
}));

// 5. Excel Bao cao Ton kho (Admin)
router.get('/excel/ton-kho', requireAuth, requireRole('admin'), wrap(async (req, res) => {
  const [bikes, units, stores] = await Promise.all([
    XeMay.findAll({ order: [['ma_xe', 'ASC']] }),
    XeCuThe.findAll({ order: [['ma_xe_cu_the', 'DESC']] }),
    CuaHang.findAll()
  ]);
  const buf = await generateInventoryWorkbook({
    bikes,
    units,
    storeMap: new Map(stores.map(s => [Number(s.ma_cua_hang), s]))
  });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="bao-cao-ton-kho.xlsx"');
  return res.send(Buffer.from(buf));
}));

// 6. Excel Bao cao Cong no tra gop (Admin)
router.get('/excel/cong-no', requireAuth, requireRole('admin'), wrap(async (req, res) => {
  const [contracts, debts, schedules, orders, users] = await Promise.all([
    HopDongTraGop.findAll({ order: [['ma_hop_dong', 'DESC']] }),
    CongNoTraGop.findAll(),
    LichTraGop.findAll({ order: [['ma_hop_dong', 'DESC'], ['so_ky', 'ASC']] }),
    DonHang.findAll({ attributes: ['ma_don_hang', 'ma_tai_khoan'] }),
    TaiKhoan.findAll({ attributes: ['ma_tai_khoan', 'ho_ten'] })
  ]);
  const buf = await generateDebtWorkbook({
    contracts,
    debts,
    schedules,
    orderMap: new Map(orders.map(o => [Number(o.ma_don_hang), o])),
    userMap: new Map(users.map(u => [Number(u.ma_tai_khoan), u]))
  });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="bao-cao-cong-no.xlsx"');
  return res.send(Buffer.from(buf));
}));

module.exports = router;
