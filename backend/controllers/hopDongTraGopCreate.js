'use strict';

const { sequelize, DonHang, HopDongTraGop, LichTraGop, CongNoTraGop } = require('../models');
const { tinhLichTraGop } = require('../services/traGopService');

const create = async (req, res) => {
  const body = req.body || {};
  const maDonHang = Number(body.ma_don_hang);

  if (!Number.isSafeInteger(maDonHang) || maDonHang <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Ma don hang khong hop le'
    });
  }

  // Khong cho client tu quyet dinh tien, lai suat, so ky.
  const allowedKeys = ['ma_don_hang'];
  const unexpected = Object.keys(body).filter(k => !allowedKeys.includes(k));

  if (unexpected.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Chi duoc gui ma_don_hang'
    });
  }

  try {
    const result = await sequelize.transaction(async transaction => {
      const order = await DonHang.findByPk(maDonHang, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!order) {
        const error = new Error('Khong tim thay don hang');
        error.status = 404;
        throw error;
      }

      if (order.hinh_thuc_thanh_toan !== 'tra_gop') {
        const error = new Error('Don hang khong phai tra gop');
        error.status = 409;
        throw error;
      }

      if (['hoan_thanh', 'da_huy'].includes(order.trang_thai)) {
        const error = new Error('Don hang da ket thuc');
        error.status = 409;
        throw error;
      }

      const existing = await HopDongTraGop.findOne({
        where: { ma_don_hang: maDonHang },
        transaction
      });

      if (existing) {
        const error = new Error('Don hang da co hop dong tra gop');
        error.status = 409;
        throw error;
      }

      const ngayBatDau = new Date().toISOString().slice(0, 10);

      const tyLeTraTruoc = Number(order.ty_le_tra_truoc);

      if (!Number.isInteger(tyLeTraTruoc) ||
          tyLeTraTruoc < 10 ||
          tyLeTraTruoc > 50) {
        const error = new Error(
          'Don hang phai co ty le tra truoc tu 10 den 50%'
        );
        error.status = 409;
        throw error;
      }

      const tinhToan = tinhLichTraGop({
        tongTien: Number(order.tong_tien),
        tongSoKy: Number(order.tong_so_ky),
        ngayBatDau,
        tyLeTraTruoc
      });

      const soHopDong = `TG-${maDonHang}`;

      const contract = await HopDongTraGop.create({
        ma_don_hang: maDonHang,
        so_hop_dong: soHopDong,
        so_tien_tra_truoc: tinhToan.so_tien_tra_truoc,
        so_tien_con_lai: tinhToan.so_tien_con_lai,
        tong_so_ky: tinhToan.tong_so_ky,
        lai_suat_nam: 8,
        phuong_phap_tinh_lai: 'du_no_giam_dan',
        trang_thai: 'cho_ky',
        ngay_ky: null
      }, { transaction });

      const scheduleRows = tinhToan.lich.map(item => ({
        ma_don_hang: maDonHang,
        ma_hop_dong: contract.ma_hop_dong,
        ...item,
        trang_thai: 'chua_thanh_toan'
      }));

      await LichTraGop.bulkCreate(scheduleRows, {
        transaction,
        validate: true
      });

      // Khoi tao cong no goc trong cung transaction voi hop dong.
      await CongNoTraGop.create({
        ma_hop_dong: contract.ma_hop_dong,
        tong_goc_phai_tra: tinhToan.so_tien_con_lai,
        tong_goc_da_tra: 0,
        tong_lai_da_tra: 0,
        du_no_goc: tinhToan.so_tien_con_lai
      }, { transaction });

      return {
        contract,
        tong_so_ky: scheduleRows.length
      };
    });

    return res.status(201).json({
      success: true,
      message: 'Tao hop dong va lich tra gop thanh cong',
      data: result
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'Hop dong hoac lich tra gop da ton tai'
      });
    }

    if (error.message &&
        (error.message.includes('So ky') ||
         error.message.includes('Tong tien') ||
         error.message.includes('Ngay bat dau'))) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error('Create installment contract error:', error);

    return res.status(500).json({
      success: false,
      message: 'Khong the tao hop dong tra gop'
    });
  }
};

module.exports = { create };
