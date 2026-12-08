
const { Op } = require('sequelize');
const models = require('../models');

const HangXe = models.HangXe;

exports.getAll = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();

    const where = q
      ? { ten_hang: { [Op.like]: `%${q}%` } }
      : {};

    const data = await HangXe.findAll({
      where,
      order: [['ma_hang', 'DESC']]
    });

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await HangXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Hang xe khong ton tai'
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

exports.create = async (req, res, next) => {
  try {
    const { ten_hang, quoc_gia, logo, mo_ta } = req.body;

    if (typeof ten_hang !== 'string' || !ten_hang.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ten hang xe khong hop le'
      });
    }

    const data = await HangXe.create({
      ten_hang: ten_hang.trim(),
      quoc_gia,
      logo,
      mo_ta
    });

    return res.status(201).json({
      success: true,
      message: 'Them hang xe thanh cong',
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await HangXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Hang xe khong ton tai'
      });
    }

    const allowed = ['ten_hang', 'quoc_gia', 'logo', 'mo_ta'];
    const changes = {};

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        changes[key] = req.body[key];
      }
    }

    if (Object.prototype.hasOwnProperty.call(changes, 'ten_hang')) {
      if (
        typeof changes.ten_hang !== 'string' ||
        !changes.ten_hang.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: 'Ten hang xe khong hop le'
        });
      }

      changes.ten_hang = changes.ten_hang.trim();
    }

    await data.update(changes);

    return res.json({
      success: true,
      message: 'Cap nhat hang xe thanh cong',
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const data = await HangXe.findByPk(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Hang xe khong ton tai'
      });
    }

    await data.destroy();

    return res.json({
      success: true,
      message: 'Xoa hang xe thanh cong'
    });
  } catch (error) {
    if (
      error.name === 'SequelizeForeignKeyConstraintError'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Hang xe dang duoc su dung, khong the xoa'
      });
    }

    next(error);
  }
};
