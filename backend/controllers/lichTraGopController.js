'use strict';

const { HopDongTraGop, LichTraGop, DonHang, CongNoTraGop } = require('../models');

const getByContract = async (req, res) => {
  try {
    const id = Number(req.params.ma_hop_dong);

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

    if (req.roleName !== 'admin') {
      const order = await DonHang.findByPk(contract.ma_don_hang);

      if (!order ||
          String(order.ma_tai_khoan) !==
          String(req.account.ma_tai_khoan)) {
        return res.status(404).json({
          success: false,
          message: 'Khong tim thay hop dong'
        });
      }
    }

    const [schedule, congNo] = await Promise.all([
      LichTraGop.findAll({
        where: {
          ma_hop_dong: id,
          ma_don_hang: contract.ma_don_hang
        },
        order: [['so_ky', 'ASC']]
      }),
      CongNoTraGop.findOne({
        where: { ma_hop_dong: id }
      })
    ]);

    return res.json({
      success: true,
      ma_hop_dong: id,
      ma_don_hang: contract.ma_don_hang,
      tong_so_ky: contract.tong_so_ky,
      cong_no: congNo || null,
      total: schedule.length,
      data: schedule
    });

  } catch (error) {
    console.error('Get installment schedule error:', error);

    return res.status(500).json({
      success: false,
      message: 'Loi lay lich tra gop'
    });
  }
};

module.exports = { getByContract };
