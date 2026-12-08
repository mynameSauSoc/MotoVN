'use strict';

const { Op } = require('sequelize');
const { DonHang, LichTraGop, HopDongTraGop, ThanhToan } = require('../models');
const { normalizeRecipientEmail } = require('../services/emailService');

const create = async (req, res) => {
  const body = req.body || {};
  const allowed = ['ma_ky', 'phuong_thuc', 'email_nhan'];

  if (Object.keys(body).some(k => !allowed.includes(k))) {
    return res.status(400).json({
      success: false,
      message: 'Chi duoc gui ma_ky, phuong_thuc va email_nhan'
    });
  }

  let explicitEmailNhan = null;
  if (body.email_nhan !== undefined && body.email_nhan !== null && String(body.email_nhan).trim() !== '') {
    explicitEmailNhan = normalizeRecipientEmail(String(body.email_nhan));
    if (!explicitEmailNhan) {
      return res.status(400).json({
        success: false,
        message: 'Email nhan thong bao khong hop le'
      });
    }
  }

  const id = Number(body.ma_ky);
  const method = body.phuong_thuc;

  if (!Number.isSafeInteger(id) || id <= 0 ||
      !['chuyen_khoan', 'tien_mat', 'cong_thanh_toan'].includes(method)) {
    return res.status(400).json({
      success: false,
      message: 'Du lieu thanh toan khong hop le'
    });
  }

  try {
    const result = await ThanhToan.sequelize.transaction(async transaction => {
      const period = await LichTraGop.findByPk(id, {
        transaction
      });

      if (!period) {
        return { status: 404, message: 'Khong tim thay ky tra gop' };
      }

      // Khoa don hang de tranh hai yeu cau dong thoi.
      const order = await DonHang.findByPk(period.ma_don_hang, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!order) {
        return { status: 404, message: 'Khong tim thay don hang' };
      }

      if (req.roleName !== 'admin' &&
          String(order.ma_tai_khoan) !== String(req.account.ma_tai_khoan)) {
        return { status: 404, message: 'Khong tim thay ky tra gop' };
      }

      if (order.hinh_thuc_thanh_toan !== 'tra_gop' ||
          ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
        return { status: 409, message: 'Don hang khong du dieu kien' };
      }

      const contract = await HopDongTraGop.findByPk(period.ma_hop_dong, {
        transaction
      });

      if (!contract ||
          String(contract.ma_don_hang) !== String(order.ma_don_hang) ||
          contract.trang_thai !== 'dang_hieu_luc') {
        return { status: 409, message: 'Hop dong chua co hieu luc' };
      }

      if (period.trang_thai === 'da_thanh_toan') {
        return { status: 409, message: 'Ky nay da thanh toan' };
      }

      const existing = await ThanhToan.findOne({
        where: {
          ma_ky: id,
          loai_thanh_toan: 'tra_gop',
          trang_thai: {
            [Op.in]: ['cho_thanh_toan', 'thanh_cong']
          }
        },
        transaction
      });

      if (existing) {
        return {
          status: 409,
          message: 'Ky nay da co giao dich cho xu ly hoac thanh cong'
        };
      }

      const payment = await ThanhToan.create({
        ma_don_hang: order.ma_don_hang,
        ma_ky: period.ma_ky,
        so_ky: period.so_ky,
        han_thanh_toan: period.han_thanh_toan,
        so_tien: period.so_tien_phai_tra,
        tien_goc_thanh_toan: period.tien_goc,
        tien_lai_thanh_toan: period.tien_lai,
        phuong_thuc: method,
        loai_thanh_toan: 'tra_gop',
        trang_thai: 'cho_thanh_toan',
        email_nhan: explicitEmailNhan || normalizeRecipientEmail(order.email_nhan) || normalizeRecipientEmail(req.account?.email)
      }, { transaction });

      return { status: 201, data: payment };
    });

    if (result.status !== 201) {
      return res.status(result.status).json({
        success: false,
        message: result.message
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Da tao yeu cau thanh toan ky tra gop',
      data: result.data
    });
  } catch (error) {
    console.error('Create installment payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Khong the tao yeu cau thanh toan'
    });
  }
};

module.exports = { create };
