
const { Op } = require('sequelize');
const { DongXe, HangXe } = require('../models');

const fields = ['ma_hang', 'ten_dong', 'phan_khuc', 'mo_ta'];

exports.getAll = async (req, res, next) => {
  try {
    const where = {};
    const q = String(req.query.q || '').trim();

    if (q) {
      where.ten_dong = { [Op.like]: `%${q}%` };
    }

    if (req.query.ma_hang !== undefined) {
      const maHang = Number(req.query.ma_hang);
      if (!Number.isSafeInteger(maHang) || maHang <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Ma hang khong hop le'
        });
      }
      where.ma_hang = maHang;
    }

    const data = await DongXe.findAll({
      where,
      order: [['ma_dong', 'DESC']]
    });

    return res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await DongXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Dong xe khong ton tai'
      });
    }

    return res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { ma_hang, ten_dong, phan_khuc, mo_ta } = req.body;

    if (!Number.isSafeInteger(Number(ma_hang)) || Number(ma_hang) <= 0 ||
        typeof ten_dong !== 'string' || !ten_dong.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ma hang hoac ten dong xe khong hop le'
      });
    }

    const hang = await HangXe.findByPk(ma_hang);

    if (!hang) {
      return res.status(404).json({
        success: false,
        message: 'Hang xe khong ton tai'
      });
    }

    const data = await DongXe.create({
      ma_hang: Number(ma_hang),
      ten_dong: ten_dong.trim(),
      phan_khuc,
      mo_ta
    });

    return res.status(201).json({
      success: true,
      message: 'Them dong xe thanh cong',
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await DongXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Dong xe khong ton tai'
      });
    }

    const changes = {};

    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        changes[field] = req.body[field];
      }
    }

    if ('ten_dong' in changes) {
      if (typeof changes.ten_dong !== 'string' ||
          !changes.ten_dong.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Ten dong xe khong hop le'
        });
      }
      changes.ten_dong = changes.ten_dong.trim();
    }

    if ('ma_hang' in changes) {
      const maHang = Number(changes.ma_hang);
      if (!Number.isSafeInteger(maHang) || maHang <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Ma hang khong hop le'
        });
      }

      const hang = await HangXe.findByPk(maHang);
      if (!hang) {
        return res.status(404).json({
          success: false,
          message: 'Hang xe khong ton tai'
        });
      }

      changes.ma_hang = maHang;
    }

    await data.update(changes);

    return res.json({
      success: true,
      message: 'Cap nhat dong xe thanh cong',
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const data = await DongXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Dong xe khong ton tai'
      });
    }

    await data.destroy();

    return res.json({
      success: true,
      message: 'Xoa dong xe thanh cong'
    });
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'Dong xe dang co xe may, khong the xoa'
      });
    }

    next(error);
  }
};
