'use strict';

const { DatCoc } = require('../models');

const states = [
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_thanh_toan',
  'da_huy',
  'da_hoan_coc'
];

const validId = value =>
  typeof value === 'string' &&
  /^[1-9]\d*$/.test(value) &&
  BigInt(value) <= 18446744073709551615n;

exports.getAll = async (req, res, next) => {
  try {
    const where = {};

    if (req.roleName !== 'admin') {
      where.ma_tai_khoan = req.account.ma_tai_khoan;
    }

    if (req.query.trang_thai !== undefined) {
      if (!states.includes(req.query.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: 'Trang thai dat coc khong hop le'
        });
      }

      where.trang_thai = req.query.trang_thai;
    }

    if (req.query.q !== undefined) {
      if (!validId(req.query.q)) {
        return res.status(400).json({
          success: false,
          message: 'Ma dat coc tim kiem khong hop le'
        });
      }

      where.ma_dat_coc = req.query.q;
    }

    if (
      req.roleName === 'admin' &&
      req.query.ma_tai_khoan !== undefined
    ) {
      if (!validId(req.query.ma_tai_khoan)) {
        return res.status(400).json({
          success: false,
          message: 'Ma khach hang khong hop le'
        });
      }

      where.ma_tai_khoan = req.query.ma_tai_khoan;
    }

    const data = await DatCoc.findAll({
      where,
      order: [
        ['ngay_dat', 'DESC'],
        ['ma_dat_coc', 'DESC']
      ],
      limit: 100
    });

    return res.json({
      success: true,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma dat coc khong hop le'
      });
    }

    const where = {
      ma_dat_coc: req.params.id
    };

    if (req.roleName !== 'admin') {
      where.ma_tai_khoan = req.account.ma_tai_khoan;
    }

    const data = await DatCoc.findOne({ where });

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay phieu dat coc'
      });
    }

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};
