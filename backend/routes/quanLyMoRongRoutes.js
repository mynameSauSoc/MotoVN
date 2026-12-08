'use strict';

const express = require('express');
const {
  TaiKhoan,
  VaiTro,
  CuaHang,
  HoiThoai,
  TinNhan,
  sequelize
} = require('../models');

const { Op } = require('sequelize');
const { requireAuth, requireRole } =
  require('../middlewares/authMiddleware');

const router = express.Router();

const validId = value =>
  /^[1-9]\d*$/.test(String(value)) &&
  BigInt(value) <= 18446744073709551615n;

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const own = (req, id) =>
  req.roleName === 'admin' ||
  req.roleName === 'nhan_vien' ||
  String(req.account.ma_tai_khoan) === String(id);

function handler(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res)).catch(next);
}

const safeAccount = [
  'ma_tai_khoan', 'ma_vai_tro', 'ma_cua_hang', 'ho_ten',
  'email', 'so_dien_thoai', 'dia_chi',
  'trang_thai', 'ngay_tao', 'ngay_cap_nhat'
];

router.get(
  '/vai-tro',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    const roles = await VaiTro.findAll({ order: [['ma_vai_tro', 'ASC']] });
    res.json({ success: true, data: roles });
  })
);

router.patch(
  '/tai-khoan/:id/vai-tro',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) return fail(res, 400, 'ID khong hop le');
    if (String(req.params.id) === String(req.account.ma_tai_khoan)) {
      return fail(res, 400, 'Khong the tu doi vai tro cua chinh minh');
    }

    const { ten_vai_tro, ma_cua_hang } = req.body || {};
    const role = await VaiTro.findOne({ where: { ten_vai_tro: String(ten_vai_tro || '').trim() } });
    if (!role) return fail(res, 400, 'Vai tro khong hop le');

    let storeId = null;
    if (ma_cua_hang !== null && ma_cua_hang !== undefined && ma_cua_hang !== '') {
      if (!validId(ma_cua_hang)) return fail(res, 400, 'Ma cua hang khong hop le');
      const store = await CuaHang.findByPk(ma_cua_hang);
      if (!store) return fail(res, 404, 'Khong tim thay cua hang');
      storeId = store.ma_cua_hang;
    }

    const account = await TaiKhoan.findByPk(req.params.id);
    if (!account) return fail(res, 404, 'Khong tim thay tai khoan');

    account.ma_vai_tro = role.ma_vai_tro;
    account.ma_cua_hang = role.ten_vai_tro === 'nhan_vien' ? storeId : null;
    account.ngay_cap_nhat = new Date();
    await account.save();

    res.json({
      success: true,
      message: 'Da cap nhat vai tro tai khoan',
      data: {
        ma_tai_khoan: account.ma_tai_khoan,
        ma_vai_tro: account.ma_vai_tro,
        ten_vai_tro: role.ten_vai_tro,
        ma_cua_hang: account.ma_cua_hang
      }
    });
  })
);

// ===== TAI KHOAN =====

router.get(
  '/tai-khoan',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    const q = String(req.query.q || '').trim();

    if (q.length > 120) {
      return fail(res, 400, 'Tu khoa qua dai');
    }

    const where = q ? {
      [Op.or]: [
        { ho_ten: { [Op.like]: `%${q}%` } },
        { email: { [Op.like]: `%${q}%` } }
      ]
    } : {};

    const data = await TaiKhoan.findAll({
      attributes: safeAccount,
      where,
      limit: 100,
      order: [['ma_tai_khoan', 'DESC']]
    });

    res.json({ success: true, total: data.length, data });
  })
);

router.get(
  '/tai-khoan/:id',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const data = await TaiKhoan.findByPk(req.params.id, {
      attributes: safeAccount
    });

    if (!data) return fail(res, 404, 'Khong tim thay');

    res.json({ success: true, data });
  })
);

router.patch(
  '/tai-khoan/:id/trang-thai',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const state = req.body?.trang_thai;

    if (!['hoat_dong', 'bi_khoa'].includes(state)) {
      return fail(res, 400, 'Trang thai khong hop le');
    }

    if (String(req.params.id) ===
        String(req.account.ma_tai_khoan)) {
      return fail(res, 409, 'Khong duoc tu khoa tai khoan');
    }

    const result = await TaiKhoan.update(
      { trang_thai: state, ngay_cap_nhat: new Date() },
      { where: { ma_tai_khoan: req.params.id } }
    );

    if (!result[0]) return fail(res, 404, 'Khong tim thay');

    res.json({ success: true, message: 'Da cap nhat' });
  })
);

// ===== CUA HANG =====

router.get('/cua-hang', handler(async (req, res) => {
  const q = String(req.query.q || '').trim();

  if (q.length > 120) {
    return fail(res, 400, 'Tu khoa qua dai');
  }

  const where = q
    ? { ten_cua_hang: { [Op.like]: `%${q}%` } }
    : {};

  const data = await CuaHang.findAll({
    where,
    limit: 100,
    order: [['ma_cua_hang', 'DESC']]
  });

  res.json({ success: true, data });
}));

router.post(
  '/cua-hang',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    const { ten_cua_hang, dia_chi, so_dien_thoai } = req.body || {};

    if (typeof ten_cua_hang !== 'string' ||
        !ten_cua_hang.trim() ||
        ten_cua_hang.length > 150 ||
        typeof dia_chi !== 'string' ||
        !dia_chi.trim() ||
        dia_chi.length > 255 ||
        (so_dien_thoai !== undefined &&
         (typeof so_dien_thoai !== 'string' ||
          so_dien_thoai.length > 20))) {
      return fail(res, 400, 'Du lieu cua hang khong hop le');
    }

    const data = await CuaHang.create({
      ten_cua_hang: ten_cua_hang.trim(),
      dia_chi: dia_chi.trim(),
      so_dien_thoai: so_dien_thoai || null,
      ma_admin: req.account.ma_tai_khoan,
      trang_thai: 'hoat_dong'
    });

    res.status(201).json({ success: true, data });
  })
);

router.patch(
  '/cua-hang/:id',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const allowed = ['ten_cua_hang', 'dia_chi', 'so_dien_thoai'];
    const updates = {};

    for (const key of allowed) {
      if (req.body?.[key] !== undefined) {
        const value = req.body[key];
        const max = key === 'ten_cua_hang' ? 150 :
          key === 'dia_chi' ? 255 : 20;

        if (typeof value !== 'string' ||
            value.length > max ||
            (key !== 'so_dien_thoai' && !value.trim())) {
          return fail(res, 400, 'Du lieu khong hop le');
        }

        updates[key] = value.trim();
      }
    }

    if (!Object.keys(updates).length) {
      return fail(res, 400, 'Khong co truong can sua');
    }

    updates.ngay_cap_nhat = new Date();

    const [count] = await CuaHang.update(updates, {
      where: { ma_cua_hang: req.params.id }
    });

    if (!count) return fail(res, 404, 'Khong tim thay');

    res.json({ success: true, message: 'Da cap nhat' });
  })
);

router.patch(
  '/cua-hang/:id/ngung-hoat-dong',
  requireAuth,
  requireRole('admin'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const [count] = await CuaHang.update({
      trang_thai: 'ngung_hoat_dong',
      ngay_cap_nhat: new Date()
    }, {
      where: { ma_cua_hang: req.params.id }
    });

    if (!count) return fail(res, 404, 'Khong tim thay');

    res.json({ success: true, message: 'Da ngung hoat dong' });
  })
);

// ===== HOI THOAI =====

router.get(
  '/hoi-thoai',
  requireAuth,
  requireRole('admin', 'nhan_vien', 'khach_hang'),
  handler(async (req, res) => {
    const where = (req.roleName === 'admin' || req.roleName === 'nhan_vien')
      ? {}
      : { ma_tai_khoan: req.account.ma_tai_khoan };

    const data = await HoiThoai.findAll({
      where,
      limit: 100,
      order: [['ngay_tao', 'DESC']]
    });

    res.json({ success: true, data });
  })
);

router.post(
  '/hoi-thoai',
  requireAuth,
  requireRole('khach_hang'),
  handler(async (req, res) => {
    const data = await HoiThoai.create({
      ma_tai_khoan: req.account.ma_tai_khoan,
      trang_thai: 'dang_mo'
    });

    res.status(201).json({ success: true, data });
  })
);

router.get(
  '/hoi-thoai/:id',
  requireAuth,
  requireRole('admin', 'nhan_vien', 'khach_hang'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const data = await HoiThoai.findByPk(req.params.id);

    if (!data || !own(req, data.ma_tai_khoan)) {
      return fail(res, 404, 'Khong tim thay hoi thoai');
    }

    res.json({ success: true, data });
  })
);

router.patch(
  '/hoi-thoai/:id/dong',
  requireAuth,
  requireRole('admin', 'nhan_vien'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const [count] = await HoiThoai.update({
      trang_thai: 'da_dong',
      ngay_cap_nhat: new Date()
    }, {
      where: { ma_hoi_thoai: req.params.id }
    });

    if (!count) return fail(res, 404, 'Khong tim thay');

    res.json({ success: true, message: 'Da dong hoi thoai' });
  })
);

// ===== TIN NHAN =====

router.get(
  '/hoi-thoai/:id/tin-nhan',
  requireAuth,
  requireRole('admin', 'nhan_vien', 'khach_hang'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const conversation = await HoiThoai.findByPk(req.params.id);

    if (!conversation ||
        !own(req, conversation.ma_tai_khoan)) {
      return fail(res, 404, 'Khong tim thay hoi thoai');
    }

    const data = await TinNhan.findAll({
      where: { ma_hoi_thoai: req.params.id },
      order: [['ngay_gui', 'ASC'], ['ma_tin_nhan', 'ASC']],
      limit: 200
    });

    res.json({ success: true, data });
  })
);

router.post(
  '/hoi-thoai/:id/tin-nhan',
  requireAuth,
  requireRole('admin', 'nhan_vien', 'khach_hang'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const noiDung = req.body?.noi_dung;

    if (typeof noiDung !== 'string' ||
        !noiDung.trim() ||
        noiDung.length > 5000) {
      return fail(res, 400, 'Noi dung khong hop le');
    }

    const data = await sequelize.transaction(async transaction => {
      const conversation = await HoiThoai.findByPk(
        req.params.id,
        {
          transaction,
          lock: transaction.LOCK.UPDATE
        }
      );

      if (!conversation ||
          !own(req, conversation.ma_tai_khoan)) {
        const error = new Error('Khong tim thay hoi thoai');
        error.status = 404;
        throw error;
      }

      if (conversation.trang_thai !== 'dang_mo') {
        const error = new Error('Hoi thoai da dong');
        error.status = 409;
        throw error;
      }

      const message = await TinNhan.create({
        ma_tai_khoan: conversation.ma_tai_khoan,
        ma_nguoi_gui: req.account.ma_tai_khoan,
        ma_hoi_thoai: conversation.ma_hoi_thoai,
        noi_dung: noiDung.trim(),
        trang_thai: (req.roleName === 'admin' || req.roleName === 'nhan_vien')
          ? 'da_phan_hoi' : 'moi',
        da_doc: false
      }, { transaction });

      conversation.ngay_cap_nhat = new Date();
      await conversation.save({ transaction });

      return message;
    });

    res.status(201).json({ success: true, data });
  })
);

router.patch(
  '/tin-nhan/:id/da-doc',
  requireAuth,
  requireRole('admin', 'nhan_vien', 'khach_hang'),
  handler(async (req, res) => {
    if (!validId(req.params.id)) {
      return fail(res, 400, 'ID khong hop le');
    }

    const message = await TinNhan.findByPk(req.params.id);

    if (!message || !message.ma_hoi_thoai) {
      return fail(res, 404, 'Khong tim thay tin nhan');
    }

    const conversation = await HoiThoai.findByPk(
      message.ma_hoi_thoai
    );

    if (!conversation ||
        !own(req, conversation.ma_tai_khoan)) {
      return fail(res, 404, 'Khong tim thay tin nhan');
    }

    if (String(message.ma_nguoi_gui) ===
        String(req.account.ma_tai_khoan)) {
      return fail(res, 403, 'Khong duoc tu danh dau tin da gui');
    }

    await message.update({ da_doc: true });

    res.json({ success: true, message: 'Da danh dau da doc' });
  })
);

router.use((error, req, res, next) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message
    });
  }
  next(error);
});

module.exports = router;
