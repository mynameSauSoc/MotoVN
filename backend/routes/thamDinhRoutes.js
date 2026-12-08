'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const {
  HoSoThamDinh,
  DonHang,
  XeMay,
  CuaHang,
  TaiKhoan,
  HopDongTraGop,
  ThongBao,
  CaiDat
} = require('../models');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const { tinhLichTraGop } = require('../services/traGopService');

const router = express.Router();
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const idOK = v => /^[1-9]\d*$/.test(String(v ?? ''));

const { Op } = require('sequelize');
const DOC_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', 'docs');
fs.mkdirSync(DOC_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIMES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const docUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      fs.mkdirSync(DOC_UPLOAD_DIR, { recursive: true });
      cb(null, DOC_UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
      const rawExt = path.extname(file.originalname || '').toLowerCase();
      const ext = ALLOWED_EXTS.has(rawExt) ? rawExt : (ALLOWED_MIMES[file.mimetype] || '.jpg');
      cb(null, `doc-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIMES[file.mimetype] || !ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Chi chap nhan anh ho so JPG, JPEG, PNG, WEBP'));
    }
    return cb(null, true);
  }
});

function handleDocUpload(req, res, next) {
  docUpload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return fail(res, 400, err.code === 'LIMIT_FILE_SIZE' ? 'File qua lon (toi da 5MB)' : err.message);
    }
    return fail(res, 400, err.message || 'File ho so khong hop le');
  });
}

function detectImageMime(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (
      bytesRead >= 8 &&
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    ) {
      return 'image/png';
    }
    if (bytesRead >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {}
}

function validDocUrl(u) {
  if (u === undefined || u === null || String(u).trim() === '') return null;
  const s = String(u).trim();
  if (!/^\/api\/tham-dinh\/docs\/doc-\d+-[0-9a-f]{8}\.(jpg|jpeg|png|webp)$/i.test(s)) {
    throw new Error('Duong dan tai lieu khong hop le');
  }
  return s;
}

function computeAppraisalScore(order, monthlyIncome, docCount) {
  let kyDau = 0;
  try {
    const calc = tinhLichTraGop({
      tongTien: Math.round(Number(order.tong_tien)),
      tongSoKy: Number(order.tong_so_ky || 12),
      ngayBatDau: new Date().toISOString().slice(0, 10),
      tyLeTraTruoc: Number(order.ty_le_tra_truoc || 20)
    });
    kyDau = calc.lich[0]?.so_tien_phai_tra || 0;
  } catch {
    kyDau = Math.round(Number(order.tong_tien) / Math.max(1, Number(order.tong_so_ky || 12)));
  }

  const dtiPct = monthlyIncome > 0 ? (kyDau / monthlyIncome) * 100 : 100;
  let score = 35;
  if (dtiPct <= 30) score = 88;
  else if (dtiPct <= 45) score = 74;
  else if (dtiPct <= 60) score = 58;
  score = Math.min(100, score + Math.min(12, docCount * 4));
  return { score, kyDau, dtiPct: Math.round(dtiPct * 10) / 10 };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatVndText(val) {
  return `${Math.round(Number(val || 0)).toLocaleString('vi-VN')} ₫`;
}

function canStaffAccessOrder(req, order) {
  if (req.roleName === 'admin') return true;
  if (req.roleName === 'nhan_vien') {
    return Boolean(req.account.ma_cua_hang) &&
      Number(order.ma_cua_hang) === Number(req.account.ma_cua_hang);
  }
  return false;
}

// 1. Upload 1 file ho so (CCCD / Chung minh thu nhap) - luu rieng tu ngoai public/
router.post('/upload', requireAuth, requireRole('khach_hang', 'admin', 'nhan_vien'), handleDocUpload,
  wrap(async (req, res) => {
    if (!req.file) {
      return fail(res, 400, 'Vui long chon file anh ho so (field: file)');
    }
    const detectedMime = detectImageMime(req.file.path);
    if (!detectedMime || detectedMime !== req.file.mimetype) {
      safeUnlink(req.file.path);
      return fail(res, 400, 'Noi dung file khong khop dinh dang anh JPG/PNG/WEBP hop le');
    }
    return res.status(201).json({
      success: true,
      data: { url: `/api/tham-dinh/docs/${req.file.filename}` }
    });
  })
);

// 1b. Tai file ho so rieng tu (bat buoc xac thuc + phan quyen)
router.get('/docs/:filename', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  const fn = String(req.params.filename || '');
  if (!/^doc-\d+-[0-9a-f]{8}\.(jpg|jpeg|png|webp)$/i.test(fn)) {
    return fail(res, 400, 'Ten file khong hop le');
  }
  const urlPath = `/api/tham-dinh/docs/${fn}`;
  const record = await HoSoThamDinh.findOne({
    where: {
      [Op.or]: [
        { anh_cccd_truoc: urlPath },
        { anh_cccd_sau: urlPath },
        { anh_chung_minh_thu_nhap: urlPath }
      ]
    }
  });
  if (!record) return fail(res, 404, 'Khong tim thay tai lieu');

  if (req.roleName === 'khach_hang' && Number(record.ma_tai_khoan) !== Number(req.account.ma_tai_khoan)) {
    return fail(res, 403, 'Khong co quyen truy cap tai lieu nay');
  }
  if (req.roleName === 'nhan_vien') {
    const order = await DonHang.findByPk(record.ma_don_hang);
    if (!order || !canStaffAccessOrder(req, order)) {
      return fail(res, 403, 'Tai lieu khong thuoc cua hang ban quan ly');
    }
  }

  const diskPath = path.join(DOC_UPLOAD_DIR, fn);
  if (!fs.existsSync(diskPath)) return fail(res, 404, 'File khong ton tai tren may chu');
  return res.sendFile(diskPath);
}));

// 2. Khach hang nop / cap nhat ho so tham dinh cho don tra gop
router.post('/', requireAuth, requireRole('khach_hang'), wrap(async (req, res) => {
  const b = req.body || {};
  const maDon = Number(b.ma_don_hang);
  if (!idOK(maDon)) return fail(res, 400, 'Ma don hang khong hop le');

  const order = await DonHang.findByPk(maDon);
  if (!order || Number(order.ma_tai_khoan) !== Number(req.account.ma_tai_khoan)) {
    return fail(res, 404, 'Khong tim thay don hang');
  }
  if (order.hinh_thuc_thanh_toan !== 'tra_gop') {
    return fail(res, 400, 'Chi ap dung tham dinh ho so cho don hang tra gop');
  }
  if (order.trang_thai === 'da_huy') {
    return fail(res, 409, 'Don hang da bi huy');
  }

  const hoTen = typeof b.ho_ten_nguoi_vay === 'string' ? b.ho_ten_nguoi_vay.trim() : '';
  const cccd = typeof b.so_cccd === 'string' ? b.so_cccd.trim() : '';
  const sdt = typeof b.so_dien_thoai === 'string' ? b.so_dien_thoai.trim() : '';
  const thuNhap = Number(b.thu_nhap_hang_thang);

  if (!hoTen || hoTen.length > 120) return fail(res, 400, 'Ho ten nguoi vay khong hop le');
  if (!/^\d{9,12}$/.test(cccd)) return fail(res, 400, 'So CCCD/CMND phai gom 9-12 chu so');
  if (!/^[0-9+\-\s().]{6,20}$/.test(sdt) || (sdt.match(/\d/g) || []).length < 6) {
    return fail(res, 400, 'So dien thoai khong hop le');
  }
  if (!Number.isFinite(thuNhap) || thuNhap < 1000000 || thuNhap > 10000000000) {
    return fail(res, 400, 'Thu nhap hang thang phai tu 1.000.000 d tro len');
  }

  let docTruoc = null;
  let docSau = null;
  let docThuNhap = null;
  try {
    docTruoc = validDocUrl(b.anh_cccd_truoc);
    docSau = validDocUrl(b.anh_cccd_sau);
    docThuNhap = validDocUrl(b.anh_chung_minh_thu_nhap);
  } catch (err) {
    return fail(res, 400, err.message);
  }

  const existing = await HoSoThamDinh.findOne({ where: { ma_don_hang: maDon } });
  if (existing && existing.trang_thai === 'dat_dieu_kien') {
    return fail(res, 409, 'Ho so da dat dieu kien, khong the sua lai');
  }

  const finalTruoc = docTruoc ?? existing?.anh_cccd_truoc ?? null;
  const finalSau = docSau ?? existing?.anh_cccd_sau ?? null;
  const finalThuNhap = docThuNhap ?? existing?.anh_chung_minh_thu_nhap ?? null;
  const docCount = [finalTruoc, finalSau, finalThuNhap].filter(Boolean).length;
  const { score, kyDau, dtiPct } = computeAppraisalScore(order, thuNhap, docCount);

  const fields = {
    ma_don_hang: maDon,
    ma_tai_khoan: req.account.ma_tai_khoan,
    ho_ten_nguoi_vay: hoTen,
    so_cccd: cccd,
    so_dien_thoai: sdt,
    thu_nhap_hang_thang: Math.round(thuNhap),
    nghe_nghiep: b.nghe_nghiep ? String(b.nghe_nghiep).trim().slice(0, 120) : null,
    noi_lam_viec: b.noi_lam_viec ? String(b.noi_lam_viec).trim().slice(0, 180) : null,
    dia_chi_thuong_tru: b.dia_chi_thuong_tru ? String(b.dia_chi_thuong_tru).trim().slice(0, 255) : null,
    anh_cccd_truoc: finalTruoc,
    anh_cccd_sau: finalSau,
    anh_chung_minh_thu_nhap: finalThuNhap,
    diem_tham_dinh: score,
    trang_thai: 'cho_tham_dinh',
    ghi_chu_khach: b.ghi_chu_khach ? String(b.ghi_chu_khach).trim().slice(0, 500) : null,
    ly_do_tham_dinh: null,
    nguoi_tham_dinh: null,
    ngay_tham_dinh: null,
    ngay_cap_nhat: new Date()
  };

  let saved;
  if (existing) {
    await existing.update(fields);
    saved = existing;
  } else {
    saved = await HoSoThamDinh.create(fields);
  }

  await ThongBao.create({
    ma_tai_khoan: req.account.ma_tai_khoan,
    tieu_de: `Đã tiếp nhận hồ sơ thẩm định trả góp (#DH-${maDon})`,
    noi_dung: `Hồ sơ #HS-${saved.ma_ho_so} đang chờ showroom thẩm định (Điểm tham chiếu: ${score}/100, tỷ lệ góp/thu nhập ~${dtiPct}%).`
  });

  return res.status(existing ? 200 : 201).json({
    success: true,
    data: saved,
    meta: { ky_dau_du_kien: kyDau, dti_pct: dtiPct }
  });
}));

// 3. Danh sach ho so tham dinh (Admin/Nhan vien/Khach hang)
router.get('/', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  const where = {};
  if (req.roleName === 'khach_hang') {
    where.ma_tai_khoan = req.account.ma_tai_khoan;
  }
  if (req.query.ma_don_hang !== undefined) {
    if (!idOK(req.query.ma_don_hang)) return fail(res, 400, 'Ma don hang khong hop le');
    where.ma_don_hang = Number(req.query.ma_don_hang);
  }
  if (req.query.trang_thai !== undefined) {
    if (!['cho_tham_dinh', 'dat_dieu_kien', 'khong_dat', 'bo_sung'].includes(req.query.trang_thai)) {
      return fail(res, 400, 'Trang thai khong hop le');
    }
    where.trang_thai = req.query.trang_thai;
  }

  const rows = await HoSoThamDinh.findAll({
    where,
    include: [
      {
        model: DonHang,
        as: 'ma_don_hang_ref',
        attributes: ['ma_don_hang', 'ma_xe', 'ma_cua_hang', 'tong_tien', 'tong_so_ky', 'ty_le_tra_truoc', 'trang_thai', 'ngay_dat']
      }
    ],
    order: [['ma_ho_so', 'DESC']]
  });

  const filtered = req.roleName === 'nhan_vien'
    ? (req.account.ma_cua_hang
      ? rows.filter(r => Number(r.ma_don_hang_ref?.ma_cua_hang) === Number(req.account.ma_cua_hang))
      : [])
    : rows;

  return res.json({ success: true, data: filtered });
}));

// 4. Chi tiet ho so theo ma_don_hang
router.get('/don-hang/:ma_don_hang', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  if (!idOK(req.params.ma_don_hang)) return fail(res, 400, 'Ma don hang khong hop le');
  const order = await DonHang.findByPk(req.params.ma_don_hang);
  if (!order) return fail(res, 404, 'Khong tim thay don hang');

  if (req.roleName === 'khach_hang' && Number(order.ma_tai_khoan) !== Number(req.account.ma_tai_khoan)) {
    return fail(res, 403, 'Khong co quyen xem ho so nay');
  }
  if (req.roleName === 'nhan_vien' && !canStaffAccessOrder(req, order)) {
    return fail(res, 403, 'Don hang khong thuoc cua hang ban quan ly');
  }

  const row = await HoSoThamDinh.findOne({ where: { ma_don_hang: order.ma_don_hang } });
  return res.json({ success: true, data: row });
}));

// 5. Admin/Nhan vien duyet tham dinh ho so
router.patch('/:id/duyet', requireAuth, requireRole('admin', 'nhan_vien'), wrap(async (req, res) => {
  if (!idOK(req.params.id)) return fail(res, 400, 'Ma ho so khong hop le');
  const record = await HoSoThamDinh.findByPk(req.params.id);
  if (!record) return fail(res, 404, 'Khong tim thay ho so tham dinh');

  const order = await DonHang.findByPk(record.ma_don_hang);
  if (!order) return fail(res, 404, 'Khong tim thay don hang');
  if (order.trang_thai === 'da_huy') return fail(res, 409, 'Don hang da bi huy, khong the duyet tham dinh');
  if (!canStaffAccessOrder(req, order)) {
    return fail(res, 403, 'Ban khong co quyen tham dinh don hang cua cua hang khac');
  }

  const { trang_thai, ly_do_tham_dinh, ngay_hen_nhan_xe } = req.body || {};
  if (!['dat_dieu_kien', 'khong_dat', 'bo_sung'].includes(trang_thai)) {
    return fail(res, 400, 'Trang thai duyet phai la dat_dieu_kien, khong_dat hoac bo_sung');
  }

  const note = ly_do_tham_dinh ? String(ly_do_tham_dinh).trim().slice(0, 500) : null;
  if ((trang_thai === 'khong_dat' || trang_thai === 'bo_sung') && !note) {
    return fail(res, 400, 'Vui long ghi ro ly do khi yeu cau bo sung hoac tu choi');
  }

  let appointmentDate = null;
  if (ngay_hen_nhan_xe !== undefined && ngay_hen_nhan_xe !== null && String(ngay_hen_nhan_xe).trim() !== '') {
    const dStr = String(ngay_hen_nhan_xe).trim();
    const dObj = new Date(`${dStr}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr) || Number.isNaN(dObj.getTime()) || dObj.toISOString().slice(0, 10) !== dStr) {
      return fail(res, 400, 'ngay_hen_nhan_xe phai co dang YYYY-MM-DD hop le');
    }
    appointmentDate = dStr;
  } else if (trang_thai === 'dat_dieu_kien') {
    appointmentDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  }

  await record.update({
    trang_thai,
    ly_do_tham_dinh: note || (trang_thai === 'dat_dieu_kien' ? 'Hồ sơ đạt điều kiện mua xe trả góp' : null),
    ngay_hen_nhan_xe: appointmentDate,
    nguoi_tham_dinh: req.account.ma_tai_khoan,
    ngay_tham_dinh: new Date(),
    ngay_cap_nhat: new Date()
  });

  const statusText = trang_thai === 'dat_dieu_kien'
    ? 'ĐẠT ĐIỀU KIỆN'
    : trang_thai === 'bo_sung'
      ? 'CẦN BỔ SUNG HỒ SƠ'
      : 'CHƯA ĐẠT ĐIỀU KIỆN';
  await ThongBao.create({
    ma_tai_khoan: record.ma_tai_khoan,
    tieu_de: `Kết quả thẩm định trả góp #DH-${order.ma_don_hang}: ${statusText}`,
    noi_dung: `${record.ly_do_tham_dinh || ''}${appointmentDate ? ` • Ngày hẹn ký hợp đồng/nhận xe: ${appointmentDate}. Bạn có thể in Phiếu kết quả thẩm định & Giấy hẹn trong Tài khoản.` : ''}`
  });

  return res.json({ success: true, data: record });
}));

// 6. Xuat du lieu hoac trang HTML in Phieu ket qua tham dinh & Giay hen
router.get('/:id/phieu-in', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), wrap(async (req, res) => {
  if (!idOK(req.params.id)) return fail(res, 400, 'Ma ho so khong hop le');
  const record = await HoSoThamDinh.findByPk(req.params.id);
  if (!record) return fail(res, 404, 'Khong tim thay ho so tham dinh');

  const order = await DonHang.findByPk(record.ma_don_hang);
  if (!order) return fail(res, 404, 'Khong tim thay don hang');

  if (req.roleName === 'khach_hang' && Number(record.ma_tai_khoan) !== Number(req.account.ma_tai_khoan)) {
    return fail(res, 403, 'Khong co quyen truy cap phieu nay');
  }
  if (req.roleName === 'nhan_vien' && !canStaffAccessOrder(req, order)) {
    return fail(res, 403, 'Ho so khong thuoc cua hang ban quan ly');
  }

  const [bike, store, contract, reviewer, settingsRows] = await Promise.all([
    XeMay.findByPk(order.ma_xe),
    order.ma_cua_hang ? CuaHang.findByPk(order.ma_cua_hang) : null,
    HopDongTraGop.findOne({ where: { ma_don_hang: order.ma_don_hang } }),
    record.nguoi_tham_dinh ? TaiKhoan.findByPk(record.nguoi_tham_dinh, { attributes: ['ma_tai_khoan', 'ho_ten'] }) : null,
    CaiDat.findAll()
  ]);

  const settings = Object.fromEntries(settingsRows.map(s => [s.khoa, s.gia_tri]));
  const est = tinhLichTraGop({
    tongTien: Math.round(Number(order.tong_tien)),
    tongSoKy: Number(order.tong_so_ky || 12),
    ngayBatDau: new Date().toISOString().slice(0, 10),
    tyLeTraTruoc: Number(order.ty_le_tra_truoc || 20)
  });

  const payload = {
    ho_so: record,
    don_hang: order,
    xe: bike,
    cua_hang: store,
    hop_dong: contract,
    nguoi_tham_dinh_ten: reviewer?.ho_ten || 'Bộ phận Thẩm định Showroom',
    thuong_hieu: {
      ten: settings.ten_thuong_hieu || 'MotoVN',
      hotline: settings.so_hotline || '1900 6868',
      dia_chi: settings.dia_chi_tru_so || 'Hệ thống Showroom MotoVN'
    },
    du_toan_tra_gop: {
      so_tien_tra_truoc: est.so_tien_tra_truoc,
      so_tien_con_lai: est.so_tien_con_lai,
      ky_dau: est.lich[0]?.so_tien_phai_tra || 0,
      trung_binh_thang: Math.round((est.so_tien_con_lai + est.lich.reduce((s, r) => s + r.tien_lai, 0)) / est.tong_so_ky)
    }
  };

  if (String(req.query.format || '').toLowerCase() === 'json') {
    return res.json({ success: true, data: payload });
  }

  const statusMap = {
    cho_tham_dinh: 'CHỜ THẨM ĐỊNH',
    dat_dieu_kien: 'ĐẠT ĐIỀU KIỆN TRẢ GÓP',
    bo_sung: 'YÊU CẦU BỔ SUNG HỒ SƠ',
    khong_dat: 'KHÔNG ĐẠT ĐIỀU KIỆN'
  };
  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Phiếu kết quả thẩm định &amp; Giấy hẹn #HS-${record.ma_ho_so}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; max-width: 820px; margin: 24px auto; padding: 24px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 14px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; font-size: 13px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 99px; font-weight: bold; font-size: 12px; background: #e2e8f0; }
    .sign { display: grid; grid-template-columns: 1fr 1fr; text-align: center; margin-top: 36px; font-size: 13px; }
    @media print { .no-print { display: none; } body { margin: 0; padding: 12px; } }
  </style>
</head>
<body>
  <div class="no-print" style="text-align:right;margin-bottom:12px;">
    <button onclick="window.print()" style="padding:8px 16px;background:#0f172a;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">In phiếu / Lưu PDF</button>
  </div>
  <div class="header">
    <div>
      <h2 style="margin:0;">${escapeHtml(payload.thuong_hieu.ten)} — PHIẾU THẨM ĐỊNH &amp; GIẤY HẸN</h2>
      <div style="font-size:12px;color:#475569;">${escapeHtml(store?.ten_cua_hang || payload.thuong_hieu.dia_chi)} • Hotline: ${escapeHtml(payload.thuong_hieu.hotline)}</div>
    </div>
    <div style="text-align:right;font-size:12px;">
      <div>Mã hồ sơ: <strong>#HS-${record.ma_ho_so}</strong></div>
      <div>Đơn hàng: <strong>#DH-${order.ma_don_hang}</strong></div>
    </div>
  </div>
  <div class="box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong>1. Kết quả thẩm định hồ sơ</strong>
      <span class="badge">${escapeHtml(statusMap[record.trang_thai] || record.trang_thai)}</span>
    </div>
    <div class="grid">
      <div>Người vay: <strong>${escapeHtml(record.ho_ten_nguoi_vay)}</strong></div>
      <div>Số CCCD: <strong>${escapeHtml(record.so_cccd)}</strong></div>
      <div>Điện thoại: <strong>${escapeHtml(record.so_dien_thoai)}</strong></div>
      <div>Thu nhập/tháng: <strong>${escapeHtml(formatVndText(record.thu_nhap_hang_thang))}</strong></div>
      <div>Nghề nghiệp: ${escapeHtml(record.nghe_nghiep || '—')}</div>
      <div>Điểm thẩm định: <strong>${record.diem_tham_dinh ?? '—'}/100</strong></div>
      <div style="grid-column:span 2;">Nhận xét / Lý do: <strong>${escapeHtml(record.ly_do_tham_dinh || 'Đang xử lý')}</strong></div>
      <div style="grid-column:span 2;">Ngày hẹn ký hợp đồng &amp; nhận xe: <strong>${escapeHtml(record.ngay_hen_nhan_xe || 'Theo lịch thông báo của showroom')}</strong></div>
    </div>
  </div>
  <div class="box">
    <strong>2. Thông tin xe &amp; Phương án trả góp</strong>
    <div class="grid" style="margin-top:8px;">
      <div>Mẫu xe: <strong>${escapeHtml(bike?.ten_phien_ban || `#${order.ma_xe}`)}</strong></div>
      <div>Giá trị đơn hàng: <strong>${escapeHtml(formatVndText(order.tong_tien))}</strong></div>
      <div>Trả trước (${order.ty_le_tra_truoc || 20}%): <strong>${escapeHtml(formatVndText(payload.du_toan_tra_gop.so_tien_tra_truoc))}</strong></div>
      <div>Số tiền vay (${order.tong_so_ky} tháng): <strong>${escapeHtml(formatVndText(payload.du_toan_tra_gop.so_tien_con_lai))}</strong></div>
      <div>Góp dự kiến kỳ đầu: <strong>~${escapeHtml(formatVndText(payload.du_toan_tra_gop.ky_dau))}/tháng</strong></div>
      <div>Hợp đồng: <strong>${escapeHtml(contract?.so_hop_dong || 'Lập khi ký tại quầy')}</strong></div>
    </div>
  </div>
  <div class="sign">
    <div><strong>KHÁCH HÀNG</strong><br/><span style="font-size:11px;color:#64748b;">(Ký, ghi rõ họ tên)</span></div>
    <div><strong>ĐẠI DIỆN SHOWROOM</strong><br/><span style="font-size:11px;color:#64748b;">${escapeHtml(payload.nguoi_tham_dinh_ten)}</span></div>
  </div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
}));

module.exports = router;
