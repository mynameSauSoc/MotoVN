'use strict';

const {
  sequelize,
  DatCoc,
  DonHang,
  XeCuThe,
  XeMay,
  ThanhToan,
  CuaHang,
  ThongBao
} = require('../models');
const { sendOrderEmail, normalizeRecipientEmail } = require('../services/emailService');
const { computeDepositDeadline } = require('../services/depositExpiryService');

const validId = v =>
  typeof v === 'string' &&
  /^[1-9]\d*$/.test(v) &&
  BigInt(v) <= 18446744073709551615n;

function bad(message, status = 409) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function tenPercent(price) {
  const s = String(price);
  if (!/^\d+(\.\d{1,2})?$/.test(s)) {
    throw bad('Gia xe khong hop le');
  }
  const [whole, fraction = ''] = s.split('.');
  const cents = BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, '0'));
  const depositCents = (cents + 5n) / 10n;
  return (
    (depositCents / 100n).toString() + '.' +
    (depositCents % 100n).toString().padStart(2, '0')
  );
}

function handleError(error, res, next) {
  const db = error.parent || error.original || error;

  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message
    });
  }

  if (db.sqlState === '45000' ||
      db.code === 'ER_DUP_ENTRY' ||
      db.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(409).json({
      success: false,
      message: 'Thao tac vi pham rang buoc dat coc'
    });
  }

  next(error);
}

// POST /api/dat-coc
exports.create = async (req, res, next) => {
  try {
    if (req.roleName !== 'khach_hang') {
      return res.status(403).json({
        success: false,
        message: 'Chi khach hang duoc dat coc'
      });
    }

    const { ma_xe_cu_the, ghi_chu, email_nhan } = req.body || {};

    if (!validId(String(ma_xe_cu_the ?? ''))) {
      throw bad('Ma xe cu the khong hop le', 400);
    }

    if (ghi_chu !== undefined &&
        (typeof ghi_chu !== 'string' ||
         ghi_chu.length > 2000)) {
      throw bad('Ghi chu khong hop le', 400);
    }

    let recipientEmail = normalizeRecipientEmail(req.account?.email);
    if (email_nhan !== undefined && email_nhan !== null && String(email_nhan).trim() !== '') {
      const parsedEmail = normalizeRecipientEmail(String(email_nhan));
      if (!parsedEmail) {
        throw bad('Email nhan thong bao khong hop le', 400);
      }
      recipientEmail = parsedEmail;
    }

    const hanGiuXe = await computeDepositDeadline();

    const data = await sequelize.transaction(async transaction => {
      const xe = await XeCuThe.findByPk(ma_xe_cu_the, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!xe) throw bad('Khong tim thay xe', 404);

      if (xe.trang_thai !== 'con_ban') {
        throw bad('Xe khong con de dat coc');
      }

      if (!xe.ma_cua_hang) {
        throw bad('Xe chua thuoc cua hang');
      }

      const phienBan = await XeMay.findByPk(xe.ma_xe, {
        transaction
      });

      if (!phienBan ||
          phienBan.trang_thai !== 'dang_ban') {
        throw bad('Phien ban xe khong duoc ban');
      }

      const donDangCo = await DonHang.findOne({
        where: {
          ma_xe_cu_the: xe.ma_xe_cu_the,
          trang_thai: ['cho_xac_nhan', 'da_xac_nhan',
                       'dang_xu_ly', 'hoan_thanh']
        },
        transaction
      });

      if (donDangCo) {
        throw bad('Xe da co don hang hieu luc');
      }

      const tienCoc = tenPercent(phienBan.gia_niem_yet);

      return DatCoc.create({
        ma_tai_khoan: req.account.ma_tai_khoan,
        ma_xe: xe.ma_xe,
        ma_xe_cu_the: xe.ma_xe_cu_the,
        ma_cua_hang: xe.ma_cua_hang,
        so_tien_coc: tienCoc,
        trang_thai: 'cho_xac_nhan',
        ghi_chu: ghi_chu || null,
        email_nhan: recipientEmail,
        han_giu_xe: hanGiuXe
      }, { transaction });
    });

    let emailResult = null;
    try {
      const [xeInfo, unitInfo, storeInfo] = await Promise.all([
        XeMay.findByPk(data.ma_xe),
        XeCuThe.findByPk(data.ma_xe_cu_the),
        CuaHang.findByPk(data.ma_cua_hang)
      ]);
      await ThongBao.create({
        ma_tai_khoan: req.account.ma_tai_khoan,
        tieu_de: `Đặt cọc giữ xe #${data.ma_dat_coc} thành công`,
        noi_dung: `Đã giữ xe ${xeInfo?.ten_phien_ban || ''} (Số khung: ${unitInfo?.so_khung || ''}). Tiền cọc 10%: ${Number(data.so_tien_coc).toLocaleString('vi-VN')} ₫.`
      });
      emailResult = await sendOrderEmail({
        to: recipientEmail || req.account.email,
        userId: req.account.ma_tai_khoan,
        customerName: req.account.ho_ten,
        subject: `Xác nhận giữ xe đặt cọc #DC-${data.ma_dat_coc}`,
        title: 'Xác nhận phiếu đặt cọc giữ xe',
        badge: 'ĐẶT CỌC GIỮ XE 10%',
        intro: 'Cảm ơn quý khách đã đặt cọc giữ xe. Hệ thống đã tạm khóa đúng số khung xe riêng cho quý khách.',
        items: [{
          ref_code: `DC-${data.ma_dat_coc}`,
          ten_xe: xeInfo?.ten_phien_ban || `Mẫu xe #${data.ma_xe}`,
          so_khung: unitInfo?.so_khung || '',
          cua_hang: storeInfo ? `${storeInfo.ten_cua_hang} (${storeInfo.dia_chi})` : '',
          hinh_thuc_label: 'Đặt cọc giữ xe 10%',
          so_tien_can_thanh_toan: Number(data.so_tien_coc),
          gia_niem_yet: Number(data.gia_xe_khi_coc || xeInfo?.gia_niem_yet || 0)
        }],
        summaryRows: [
          { label: 'Tiền cọc giữ xe (10%)', value: `${Number(data.so_tien_coc).toLocaleString('vi-VN')} ₫`, highlight: true }
        ],
        nextSteps: [
          'Quý khách vui lòng hoàn tất thanh toán tiền cọc theo hướng dẫn trong mục Đơn & Cọc của tôi.',
          'Admin showroom sẽ xác nhận giao dịch và giữ xe để quý khách đến nhận xe hoặc chuyển sang đơn mua.'
        ]
      });
    } catch (mailErr) {
      console.error('Deposit email error:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Tao phieu dat coc thanh cong',
      data,
      email: emailResult
    });
  } catch (error) {
    return handleError(error, res, next);
  }
};

// PATCH /api/dat-coc/:id/xac-nhan
exports.confirm = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      throw bad('Ma dat coc khong hop le', 400);
    }

    const data = await sequelize.transaction(async transaction => {
      const coc = await DatCoc.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!coc) throw bad('Khong tim thay phieu coc', 404);

      if (coc.trang_thai !== 'cho_xac_nhan') {
        throw bad('Chi xac nhan phieu dang cho');
      }

      coc.trang_thai = 'da_xac_nhan';
      await coc.save({ transaction });
      return coc;
    });

    return res.json({
      success: true,
      message: 'Da xac nhan phieu dat coc',
      data
    });
  } catch (error) {
    return handleError(error, res, next);
  }
};

// PATCH /api/dat-coc/:id/huy
exports.cancel = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      throw bad('Ma dat coc khong hop le', 400);
    }

    const data = await sequelize.transaction(async transaction => {
      const coc = await DatCoc.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!coc) throw bad('Khong tim thay phieu coc', 404);

      const isAdmin = req.roleName === 'admin';

      if (!isAdmin &&
          String(coc.ma_tai_khoan) !==
          String(req.account.ma_tai_khoan)) {
        throw bad('Khong tim thay phieu coc', 404);
      }

      if (!['cho_xac_nhan', 'da_xac_nhan']
          .includes(coc.trang_thai)) {
        throw bad('Phieu coc khong the huy truc tiep');
      }

      const don = await DonHang.findOne({
        where: { ma_dat_coc: coc.ma_dat_coc },
        transaction
      });

      if (don && don.trang_thai !== 'da_huy') {
        throw bad('Can huy don hang truoc');
      }

      const payment = await ThanhToan.findOne({
        where: {
          ma_dat_coc: coc.ma_dat_coc,
          trang_thai: ['cho_thanh_toan', 'thanh_cong']
        },
        transaction
      });

      if (payment) {
        throw bad('Phieu coc co giao dich, can doi soat truoc');
      }

      coc.trang_thai = 'da_huy';
      await coc.save({ transaction });
      return coc;
    });

    return res.json({
      success: true,
      message: 'Da huy phieu dat coc',
      data
    });
  } catch (error) {
    return handleError(error, res, next);
  }
};
