const { Op } = require('sequelize');
const { HopDongTraGop, DonHang } = require('../models');

const isAdmin = (req) => req.roleName === 'admin';

const getAll = async (req, res) => {
  try {
    const { ma_don_hang, so_hop_dong, trang_thai } = req.query;

    const where = {};

    if (ma_don_hang !== undefined) {
      const id = Number(ma_don_hang);
      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Ma don hang khong hop le'
        });
      }
      where.ma_don_hang = id;
    }

    if (so_hop_dong !== undefined) {
      if (typeof so_hop_dong !== 'string' || so_hop_dong.length > 50) {
        return res.status(400).json({
          success: false,
          message: 'So hop dong khong hop le'
        });
      }
      where.so_hop_dong = { [Op.like]: `%${so_hop_dong}%` };
    }

    const allowedStatuses = [
      'cho_ky', 'dang_hieu_luc', 'da_tat_toan', 'da_huy'
    ];

    if (trang_thai !== undefined) {
      if (!allowedStatuses.includes(trang_thai)) {
        return res.status(400).json({
          success: false,
          message: 'Trang thai khong hop le'
        });
      }
      where.trang_thai = trang_thai;
    }

    if (!isAdmin(req)) {
      const orders = await DonHang.findAll({
        attributes: ['ma_don_hang'],
        where: { ma_tai_khoan: req.account.ma_tai_khoan }
      });

      where.ma_don_hang = {
        [Op.in]: orders
          .map(o => o.ma_don_hang)
          .filter(id => ma_don_hang === undefined || Number(id) === Number(ma_don_hang))
      };
    }

    const data = await HopDongTraGop.findAll({
      where,
      order: [['ma_hop_dong', 'DESC']]
    });

    return res.json({
      success: true,
      total: data.length,
      data
    });
  } catch (error) {
    console.error('Get contracts error:', error);
    return res.status(500).json({
      success: false,
      message: 'Loi lay danh sach hop dong'
    });
  }
};

const getById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Ma hop dong khong hop le'
      });
    }

    const contract = await HopDongTraGop.findByPk(id);

    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay hop dong'
      });
    }

    if (!isAdmin(req)) {
      const order = await DonHang.findByPk(contract.ma_don_hang);

      if (!order || String(order.ma_tai_khoan) !== String(req.account.ma_tai_khoan)) {
        return res.status(404).json({
          success: false,
          message: 'Khong tim thay hop dong'
        });
      }
    }

    return res.json({
      success: true,
      data: contract
    });
  } catch (error) {
    console.error('Get contract detail error:', error);
    return res.status(500).json({
      success: false,
      message: 'Loi lay chi tiet hop dong'
    });
  }
};

module.exports = { getAll, getById };
