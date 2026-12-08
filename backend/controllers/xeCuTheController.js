
const { Op } = require('sequelize');
const crypto = require('crypto');
const { XeCuThe, XeMay, CuaHang } = require('../models');

const editableFields = [
  'ma_xe',
  'ma_cua_hang',
  'so_khung',
  'so_may',
  'bien_so',
  'ghi_chu'
];

function pickFields(body) {
  const data = {};

  for (const field of editableFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
  }

  return data;
}

function validId(value) {
  return /^\d+$/.test(String(value)) && BigInt(value) > 0n;
}

function validate(data) {
  if ('ma_xe' in data && !validId(data.ma_xe)) {
    return 'Ma xe khong hop le';
  }

  if (
    'ma_cua_hang' in data &&
    data.ma_cua_hang !== null &&
    !validId(data.ma_cua_hang)
  ) {
    return 'Ma cua hang khong hop le';
  }

  if ('so_khung' in data) {
    if (
      typeof data.so_khung !== 'string' ||
      !data.so_khung.trim() ||
      data.so_khung.trim().length > 17
    ) {
      return 'So khung khong hop le, toi da 17 ky tu';
    }

    data.so_khung = data.so_khung.trim();
  }

  for (const [field, maxLength] of [
    ['so_may', 50],
    ['bien_so', 20]
  ]) {
    if (field in data && data[field] !== null) {
      if (
        typeof data[field] !== 'string' ||
        data[field].trim().length > maxLength
      ) {
        return `${field} khong hop le`;
      }

      data[field] = data[field].trim() || null;
    }
  }

  return null;
}

async function checkReferences(data) {
  if ('ma_xe' in data) {
    const xe = await XeMay.findByPk(data.ma_xe);
    if (!xe) return 'Mau xe khong ton tai';
  }

  if ('ma_cua_hang' in data && data.ma_cua_hang !== null) {
    const cuaHang = await CuaHang.findByPk(data.ma_cua_hang);
    if (!cuaHang) return 'Cua hang khong ton tai';

    if (cuaHang.trang_thai !== 'hoat_dong') {
      return 'Cua hang dang ngung hoat dong';
    }
  }

  return null;
}

// GET: Danh sach, tim kiem, loc
exports.getAll = async (req, res, next) => {
  try {
    const where = {};
    const q = String(req.query.q || '').trim();

    if (q) {
      where[Op.or] = [
        { so_khung: { [Op.like]: `%${q}%` } },
        { so_may: { [Op.like]: `%${q}%` } },
        { bien_so: { [Op.like]: `%${q}%` } }
      ];
    }

    for (const field of ['ma_xe', 'ma_cua_hang']) {
      if (req.query[field] !== undefined) {
        if (!validId(req.query[field])) {
          return res.status(400).json({
            success: false,
            message: `${field} khong hop le`
          });
        }

        where[field] = req.query[field];
      }
    }

    if (req.query.trang_thai !== undefined) {
      const allowed = ['con_ban', 'da_dat_coc', 'da_ban'];

      if (!allowed.includes(req.query.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: 'Trang thai khong hop le'
        });
      }

      where.trang_thai = req.query.trang_thai;
    }

    const data = await XeCuThe.findAll({
      where,
      order: [['ma_xe_cu_the', 'DESC']]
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

// GET: Chi tiet
exports.getById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma xe cu the khong hop le'
      });
    }

    const xe = await XeCuThe.findByPk(req.params.id);

    if (!xe) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay xe cu the'
      });
    }

    return res.json({ success: true, data: xe });
  } catch (error) {
    next(error);
  }
};

// POST: Them xe

function taoMaNgauNhien5() {
  return String(crypto.randomInt(0, 100000)).padStart(5, '0');
}

// POST: Tu dong boc so khung va bien so
exports.create = async (req, res, next) => {
  try {
    const data = pickFields(req.body || {});

    // Khong cho client tu chi dinh hai ma duoc boc so
    delete data.so_khung;
    delete data.bien_so;

    const error = validate(data);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    if (!data.ma_xe) {
      return res.status(400).json({
        success: false,
        message: 'Can ma_xe'
      });
    }

    const refError = await checkReferences(data);
    if (refError) {
      return res.status(400).json({
        success: false,
        message: refError
      });
    }

    // Boc lai neu trung voi xe da ton tai
    for (let attempt = 0; attempt < 100; attempt++) {
      const soKhung = 'VN' + taoMaNgauNhien5();
      const bienSo = '29B1' + taoMaNgauNhien5();

      const duplicate = await XeCuThe.findOne({
        where: {
          [Op.or]: [
            { so_khung: soKhung },
            { bien_so: bienSo }
          ]
        }
      });

      if (duplicate) continue;

      try {
        const xe = await XeCuThe.create({
          ...data,
          so_khung: soKhung,
          bien_so: bienSo,
          trang_thai: 'con_ban'
        });

        return res.status(201).json({
          success: true,
          message: 'Them xe va boc so thanh cong',
          data: xe
        });
      } catch (createError) {
        if (createError.name === 'SequelizeUniqueConstraintError') {
          continue;
        }
        throw createError;
      }
    }

    return res.status(409).json({
      success: false,
      message: 'Khong the tao ma duy nhat, vui long thu lai'
    });
  } catch (error) {
    next(error);
  }
};

// PUT: Sua thong tin, khong sua trang thai giao dich
exports.update = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma xe cu the khong hop le'
      });
    }

    const xe = await XeCuThe.findByPk(req.params.id);

    if (!xe) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay xe cu the'
      });
    }

    const data = pickFields(req.body || {});
    const error = validate(data);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    // Xe da co giao dich: khong cho doi mau xe/cua hang/so khung
    if (xe.trang_thai !== 'con_ban') {
      for (const field of ['ma_xe', 'ma_cua_hang', 'so_khung']) {
        if (
          field in data &&
          String(data[field]) !== String(xe[field])
        ) {
          return res.status(409).json({
            success: false,
            message: 'Xe da co giao dich, khong duoc doi thong tin dinh danh'
          });
        }
      }
    }

    const refError = await checkReferences(data);
    if (refError) {
      return res.status(400).json({
        success: false,
        message: refError
      });
    }

    if (
      data.so_khung !== undefined &&
      data.so_khung !== xe.so_khung
    ) {
      const exists = await XeCuThe.findOne({
        where: { so_khung: data.so_khung }
      });

      if (exists) {
        return res.status(409).json({
          success: false,
          message: 'So khung da ton tai'
        });
      }
    }

    await xe.update(data);

    return res.json({
      success: true,
      message: 'Cap nhat xe cu the thanh cong',
      data: xe
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'Du lieu xe bi trung'
      });
    }

    next(error);
  }
};

// DELETE: Chi xoa xe con ban va chua co giao dich
exports.remove = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma xe cu the khong hop le'
      });
    }

    const xe = await XeCuThe.findByPk(req.params.id);

    if (!xe) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay xe cu the'
      });
    }

    if (xe.trang_thai !== 'con_ban') {
      return res.status(409).json({
        success: false,
        message: 'Xe da dat coc hoac da ban, khong duoc xoa'
      });
    }

    await xe.destroy();

    return res.json({
      success: true,
      message: 'Xoa xe cu the thanh cong'
    });
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'Xe co du lieu lien quan, khong the xoa'
      });
    }

    next(error);
  }
};
