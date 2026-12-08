
const { Op } = require('sequelize');
const {
  CuaHang,
  XeCuThe,
  TaiKhoan,
  VaiTro,
  DatCoc,
  DonHang,
  LichLaiThu
} = require('../models');

const allowedFields = [
  'ten_cua_hang',
  'dia_chi',
  'so_dien_thoai',
  'ma_admin'
];

const validId = (id) =>
  /^\d+$/.test(String(id)) && BigInt(id) > 0n;

function pickFields(body) {
  const data = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
  }

  return data;
}

function validate(data) {
  for (const [field, max] of [
    ['ten_cua_hang', 150],
    ['dia_chi', 255]
  ]) {
    if (field in data) {
      if (
        typeof data[field] !== 'string' ||
        !data[field].trim() ||
        data[field].trim().length > max
      ) {
        return `${field} khong hop le`;
      }

      data[field] = data[field].trim();
    }
  }

  if ('so_dien_thoai' in data && data.so_dien_thoai !== null) {
    if (
      typeof data.so_dien_thoai !== 'string' ||
      data.so_dien_thoai.length > 20
    ) {
      return 'So dien thoai khong hop le';
    }

    data.so_dien_thoai = data.so_dien_thoai.trim() || null;
  }

  if ('ma_admin' in data && !validId(data.ma_admin)) {
    return 'Ma Admin khong hop le';
  }

  return null;
}

async function checkAdmin(ma_admin) {
  const account = await TaiKhoan.findByPk(ma_admin);

  if (!account || account.trang_thai !== 'hoat_dong') {
    return false;
  }

  const role = await VaiTro.findByPk(account.ma_vai_tro);
  return role && role.ten_vai_tro === 'admin';
}

// GET /api/cua-hang
exports.getAll = async (req, res, next) => {
  try {
    const where = {};
    const q = String(req.query.q || '').trim();

    if (q) {
      where[Op.or] = [
        { ten_cua_hang: { [Op.like]: `%${q}%` } },
        { dia_chi: { [Op.like]: `%${q}%` } },
        { so_dien_thoai: { [Op.like]: `%${q}%` } }
      ];
    }

    // Cong khai chi xem cua hang dang hoat dong
    where.trang_thai = 'hoat_dong';

    const data = await CuaHang.findAll({
      where,
      order: [['ma_cua_hang', 'DESC']]
    });

    res.json({
      success: true,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/cua-hang/:id
exports.getById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma cua hang khong hop le'
      });
    }
    const cuaHang = await CuaHang.findOne({
      where: {
        ma_cua_hang: req.params.id,
        trang_thai: 'hoat_dong'
      }
    });

    if (!cuaHang) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay cua hang'
      });
    }

    res.json({ success: true, data: cuaHang });
  } catch (error) {
    next(error);
  }
};

// GET /api/cua-hang/admin/danh-sach
exports.getAllAdmin = async (req, res, next) => {
  try {
    const where = {};

    if (req.query.trang_thai) {
      if (!['hoat_dong', 'ngung_hoat_dong'].includes(req.query.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: 'Trang thai khong hop le'
        });
      }

      where.trang_thai = req.query.trang_thai;
    }

    const data = await CuaHang.findAll({
      where,
      order: [['ma_cua_hang', 'DESC']]
    });

    res.json({
      success: true,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/cua-hang
exports.create = async (req, res, next) => {
  try {
    const data = pickFields(req.body || {});
    const error = validate(data);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    if (!data.ten_cua_hang || !data.dia_chi || !data.ma_admin) {
      return res.status(400).json({
        success: false,
        message: 'Can ten, dia chi va ma_admin'
      });
    }

    if (!(await checkAdmin(data.ma_admin))) {
      return res.status(400).json({
        success: false,
        message: 'Tai khoan quan ly khong phai Admin hoat dong'
      });
    }
// Kiem tra Admin da quan ly cua hang nao chua
const cuaHangDaQuanLy = await CuaHang.findOne({
  where: {
    ma_admin: data.ma_admin
  }
});

if (cuaHangDaQuanLy) {
  return res.status(409).json({
    success: false,
    message: 'Admin nay da quan ly mot cua hang',
    data: {
      ma_cua_hang: cuaHangDaQuanLy.ma_cua_hang
    }
  });
}
    const cuaHang = await CuaHang.create({
      ...data,
      trang_thai: 'hoat_dong'
    });

    res.status(201).json({
      success: true,
      message: 'Them cua hang thanh cong',
      data: cuaHang
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/cua-hang/:id
exports.update = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma cua hang khong hop le'
      });
    }

    const cuaHang = await CuaHang.findByPk(req.params.id);

    if (!cuaHang) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay cua hang'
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

    if ('ma_admin' in data && !(await checkAdmin(data.ma_admin))) {
      return res.status(400).json({
        success: false,
        message: 'Admin quan ly khong hop le'
      });
    }

    await cuaHang.update({
      ...data,
      ngay_cap_nhat: new Date()
    });

    res.json({
      success: true,
      message: 'Cap nhat cua hang thanh cong',
      data: cuaHang
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cua-hang/:id/trang-thai
exports.changeStatus = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma cua hang khong hop le'
      });
    }

    const cuaHang = await CuaHang.findByPk(req.params.id);

    if (!cuaHang) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay cua hang'
      });
    }

    const status = req.body?.trang_thai;

    if (!['hoat_dong', 'ngung_hoat_dong'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trang thai khong hop le'
      });
    }

    if (status === 'ngung_hoat_dong') {
      const xeDangBan = await XeCuThe.count({
        where: {
          ma_cua_hang: cuaHang.ma_cua_hang,
          trang_thai: ['con_ban', 'da_dat_coc']
        }
      });

      if (xeDangBan > 0) {
        return res.status(409).json({
          success: false,
          message: 'Cua hang con xe chua ban hoac dang dat coc'
        });
      }
    }

    await cuaHang.update({
      trang_thai: status,
      ngay_cap_nhat: new Date()
    });

    res.json({
      success: true,
      message: 'Cap nhat trang thai thanh cong',
      data: cuaHang
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cua-hang/:id
exports.remove = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma cua hang khong hop le'
      });
    }

    const cuaHang = await CuaHang.findByPk(req.params.id);

    if (!cuaHang) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay cua hang'
      });
    }

    const relatedModels = [
      XeCuThe,
      DatCoc,
      DonHang
    ];

    for (const model of relatedModels) {
      const count = await model.count({
        where: { ma_cua_hang: cuaHang.ma_cua_hang }
      });

      if (count > 0) {
        return res.status(409).json({
          success: false,
          message: 'Cua hang co xe hoac giao dich, khong duoc xoa'
        });
      }
    }

    await cuaHang.destroy();

    res.json({
      success: true,
      message: 'Xoa cua hang thanh cong'
    });
 } catch (error) {
  console.error('LOI THEM CUA HANG:', {
    name: error.name,
    message: error.message,
    sqlMessage: error.parent?.sqlMessage,
    code: error.parent?.code,
    sql: error.sql
  });

  next(error);
}
};
