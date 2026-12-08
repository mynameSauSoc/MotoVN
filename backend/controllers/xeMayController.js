const { Op } = require('sequelize');
const { XeMay, DongXe, HangXe, XeCuThe, CuaHang, HinhAnhXe } = require('../models');

const allowedFields = [
  'ma_dong',
  'ten_phien_ban',
  'loai_xe',
  'dung_tich_xi_lanh_cc',
  'loai_dong_co',
  'hop_so',
  'muc_tieu_thu_lit_100km',
  'nam_san_xuat',
  'gia_niem_yet',
  'dung_luong_pin_kwh',
  'thoi_gian_sac_gio',
  'quang_duong_km',
  'cong_suat_kw',
  'so_cho_ngoi',
  'mau_sac',
  'trang_thai',
  'mo_ta'
];

function pickFields(body) {
  const result = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      result[field] = body[field];
    }
  }
  return result;
}

function validate(data) {
  if ('ten_phien_ban' in data) {
    if (
      typeof data.ten_phien_ban !== 'string' ||
      !data.ten_phien_ban.trim() ||
      data.ten_phien_ban.length > 120
    ) {
      return 'Ten phien ban khong hop le';
    }
    data.ten_phien_ban = data.ten_phien_ban.trim();
  }

  if ('ma_dong' in data) {
    const id = Number(data.ma_dong);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return 'Ma dong xe khong hop le';
    }
    data.ma_dong = id;
  }

  if ('gia_niem_yet' in data) {
    const price = Number(data.gia_niem_yet);
    if (
      data.gia_niem_yet === null ||
      data.gia_niem_yet === '' ||
      !Number.isSafeInteger(price) ||
      price <= 0 ||
      price % 10 !== 0
    ) {
      return 'Gia niem yet phai la so nguyen VND duong chia het cho 10';
    }
    data.gia_niem_yet = price;
  }

  if ('loai_xe' in data &&
      data.loai_xe !== null &&
      !['xe_xang', 'xe_dien'].includes(data.loai_xe)) {
    return 'Loai xe khong hop le';
  }

  if ('trang_thai' in data &&
      !['dang_ban', 'tam_an', 'ngung_ban'].includes(data.trang_thai)) {
    return 'Trang thai khong hop le';
  }

  return null;
}

async function ganTonKhoThucTe(danhSachXe, includeAllStatuses = false) {
  if (danhSachXe.length === 0) return [];

  const maXe = danhSachXe.map(xe => xe.ma_xe);
  const maDongList = [...new Set(danhSachXe.map(xe => xe.ma_dong))];

  const [dongList, hangList, cuaHangList, allUnits, imageRows] = await Promise.all([
    DongXe.findAll({ where: { ma_dong: { [Op.in]: maDongList } }, raw: true }),
    HangXe.findAll({ raw: true }),
    CuaHang.findAll({ where: { trang_thai: 'hoat_dong' }, order: [['ma_cua_hang', 'ASC']], raw: true }),
    XeCuThe.findAll({
      attributes: ['ma_xe_cu_the', 'ma_xe', 'ma_cua_hang', 'trang_thai', 'so_khung'],
      where: { ma_xe: { [Op.in]: maXe } },
      order: [['ma_xe_cu_the', 'ASC']],
      raw: true
    }),
    HinhAnhXe.findAll({
      where: { ma_xe: { [Op.in]: maXe } },
      order: [['anh_dai_dien', 'DESC'], ['thu_tu', 'ASC'], ['ma_anh', 'ASC']],
      raw: true
    })
  ]);

  const hangMap = new Map(hangList.map(h => [Number(h.ma_hang), h]));
  const dongMap = new Map(dongList.map(d => [Number(d.ma_dong), d]));

  const imgMap = new Map();
  for (const img of imageRows) {
    const k = Number(img.ma_xe);
    if (!imgMap.has(k)) imgMap.set(k, []);
    imgMap.get(k).push(img);
  }

  const unitMap = new Map();
  for (const u of allUnits) {
    const k = Number(u.ma_xe);
    if (!unitMap.has(k)) unitMap.set(k, []);
    unitMap.get(k).push(u);
  }

  return danhSachXe.map(xe => {
    const plain = typeof xe.toJSON === 'function' ? xe.toJSON() : { ...xe };
    const id = Number(plain.ma_xe);
    const dong = dongMap.get(Number(plain.ma_dong)) || null;
    const hang = dong ? hangMap.get(Number(dong.ma_hang)) || null : null;
    const imgs = imgMap.get(id) || [];
    const units = unitMap.get(id) || [];

    const conBanUnits = units.filter(u => u.trang_thai === 'con_ban');
    const tonKhoTheoCuaHang = cuaHangList.map(ch => {
      const chId = Number(ch.ma_cua_hang);
      const matching = conBanUnits.filter(u => Number(u.ma_cua_hang) === chId);
      return {
        ma_cua_hang: chId,
        ten_cua_hang: ch.ten_cua_hang,
        dia_chi: ch.dia_chi,
        so_dien_thoai: ch.so_dien_thoai,
        so_luong: matching.length,
        ma_xe_cu_the_list: matching.map(m => Number(m.ma_xe_cu_the))
      };
    });

    const out = {
      ...plain,
      ma_hang: hang ? Number(hang.ma_hang) : null,
      ten_hang: hang ? hang.ten_hang : null,
      ten_dong: dong ? dong.ten_dong : null,
      phan_khuc: dong ? dong.phan_khuc : null,
      anh_dai_dien: imgs.length > 0 ? imgs[0].duong_dan_anh : '/assets/images/bikes/vision-2026.jpg',
      danh_sach_anh: imgs,
      so_luong_ton: conBanUnits.length,
      ton_kho_theo_cua_hang: tonKhoTheoCuaHang
    };

    if (includeAllStatuses) {
      out.thong_ke_kho = {
        con_ban: conBanUnits.length,
        da_dat_coc: units.filter(u => u.trang_thai === 'da_dat_coc').length,
        da_ban: units.filter(u => u.trang_thai === 'da_ban').length
      };
    }

    return out;
  });
}

// Danh sach xe, tim kiem va loc (Cong khai)
exports.getAll = async (req, res, next) => {
  try {
    const where = {};
    const q = String(req.query.q || '').trim();

    if (req.query.ma_dong !== undefined && req.query.ma_dong !== '') {
      const id = Number(req.query.ma_dong);
      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Ma dong khong hop le' });
      }
      where.ma_dong = id;
    }

    if (req.query.loai_xe !== undefined && req.query.loai_xe !== '') {
      if (!['xe_xang', 'xe_dien'].includes(req.query.loai_xe)) {
        return res.status(400).json({ success: false, message: 'Loai xe khong hop le' });
      }
      where.loai_xe = req.query.loai_xe;
    }

    if (req.query.gia_tu !== undefined || req.query.gia_den !== undefined) {
      const min = req.query.gia_tu === undefined || req.query.gia_tu === '' ? 0 : Number(req.query.gia_tu);
      const max = req.query.gia_den === undefined || req.query.gia_den === '' ? null : Number(req.query.gia_den);

      if (!Number.isFinite(min) || min < 0 || (max !== null && (!Number.isFinite(max) || max < min))) {
        return res.status(400).json({ success: false, message: 'Khoang gia khong hop le' });
      }

      where.gia_niem_yet = { [Op.gte]: min };
      if (max !== null) where.gia_niem_yet[Op.lte] = max;
    }

    where.trang_thai = 'dang_ban';

    const data = await XeMay.findAll({
      where,
      order: [['ma_xe', 'DESC']]
    });

    let ketQua = await ganTonKhoThucTe(data, false);

    if (q) {
      const qLower = q.toLowerCase();
      ketQua = ketQua.filter(item =>
        String(item.ten_phien_ban || '').toLowerCase().includes(qLower) ||
        String(item.ten_hang || '').toLowerCase().includes(qLower) ||
        String(item.ten_dong || '').toLowerCase().includes(qLower) ||
        String(item.phan_khuc || '').toLowerCase().includes(qLower)
      );
    }

    if (req.query.ma_hang) {
      const hangIds = String(req.query.ma_hang)
        .split(',')
        .map(x => Number(x.trim()))
        .filter(n => Number.isSafeInteger(n) && n > 0);
      if (hangIds.length > 0) {
        ketQua = ketQua.filter(item => hangIds.includes(Number(item.ma_hang)));
      }
    }

    if (req.query.phan_khuc) {
      const segments = String(req.query.phan_khuc)
        .split(',')
        .map(x => x.trim().toLowerCase())
        .filter(Boolean);
      if (segments.length > 0) {
        ketQua = ketQua.filter(item => segments.includes(String(item.phan_khuc || '').toLowerCase()));
      }
    }

    if (req.query.con_xe === 'true' || req.query.con_xe === '1') {
      ketQua = ketQua.filter(item => Number(item.so_luong_ton) > 0);
    }

    return res.json({ success: true, data: ketQua });
  } catch (error) {
    next(error);
  }
};

// Danh sach day du cho Admin (bao gom tam_an, ngung_ban)
exports.getAllAdmin = async (req, res, next) => {
  try {
    const where = {};
    const q = String(req.query.q || '').trim();

    if (q) {
      where.ten_phien_ban = { [Op.like]: `%${q}%` };
    }
    if (req.query.trang_thai && ['dang_ban', 'tam_an', 'ngung_ban'].includes(req.query.trang_thai)) {
      where.trang_thai = req.query.trang_thai;
    }

    const data = await XeMay.findAll({
      where,
      order: [['ma_xe', 'DESC']]
    });

    const ketQua = await ganTonKhoThucTe(data, true);
    return res.json({ success: true, total: ketQua.length, data: ketQua });
  } catch (error) {
    next(error);
  }
};

// Chi tiet xe
exports.getById = async (req, res, next) => {
  try {
    const data = await XeMay.findByPk(req.params.id);

    if (!data || data.trang_thai !== 'dang_ban') {
      return res.status(404).json({
        success: false,
        message: 'Xe khong ton tai hoac khong duoc hien thi'
      });
    }

    const [ketQua] = await ganTonKhoThucTe([data], false);
    return res.json({ success: true, data: ketQua });
  } catch (error) {
    next(error);
  }
};

// So sanh 2-3 phien ban xe - Public
exports.soSanh = async (req, res, next) => {
  try {
    const idsText = req.query.ids;

    if (typeof idsText !== 'string') {
      return res.status(400).json({ success: false, message: 'Can truyen ids cua 2-3 xe' });
    }

    const parts = idsText.split(',').map(x => x.trim());

    if (
      parts.length < 2 ||
      parts.length > 3 ||
      parts.some(x => !/^[1-9]\d*$/.test(x)) ||
      new Set(parts).size !== parts.length ||
      parts.some(x => !Number.isSafeInteger(Number(x)))
    ) {
      return res.status(400).json({ success: false, message: 'Can 2-3 ma xe hop le va khac nhau' });
    }

    const ids = parts.map(Number);

    const data = await XeMay.findAll({
      where: {
        ma_xe: { [Op.in]: ids },
        trang_thai: 'dang_ban'
      }
    });

    if (data.length !== ids.length) {
      return res.status(404).json({ success: false, message: 'Co xe khong ton tai hoac khong duoc hien thi' });
    }

    const ketQua = await ganTonKhoThucTe(data, false);
    const theoId = new Map(ketQua.map(xe => [Number(xe.ma_xe), xe]));
    const soSanh = ids.map(id => theoId.get(id));

    return res.json({ success: true, total: soSanh.length, data: soSanh });
  } catch (error) {
    next(error);
  }
};

// Admin them xe
exports.create = async (req, res, next) => {
  try {
    const data = pickFields(req.body || {});
    const error = validate(data);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (!data.ma_dong || !data.ten_phien_ban || data.gia_niem_yet === undefined) {
      return res.status(400).json({ success: false, message: 'Thieu ma_dong, ten_phien_ban hoac gia_niem_yet' });
    }

    const dong = await DongXe.findByPk(data.ma_dong);
    if (!dong) {
      return res.status(404).json({ success: false, message: 'Dong xe khong ton tai' });
    }

    const xe = await XeMay.create(data);
    return res.status(201).json({ success: true, message: 'Them xe may thanh cong', data: xe });
  } catch (error) {
    next(error);
  }
};

// Admin sua xe
exports.update = async (req, res, next) => {
  try {
    const xe = await XeMay.findByPk(req.params.id);
    if (!xe) {
      return res.status(404).json({ success: false, message: 'Xe khong ton tai' });
    }

    const changes = pickFields(req.body || {});
    const error = validate(changes);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if ('ma_dong' in changes) {
      const dong = await DongXe.findByPk(changes.ma_dong);
      if (!dong) {
        return res.status(404).json({ success: false, message: 'Dong xe khong ton tai' });
      }
    }

    await xe.update(changes);
    return res.json({ success: true, message: 'Cap nhat xe may thanh cong', data: xe });
  } catch (error) {
    next(error);
  }
};

// Admin xoa xe
exports.remove = async (req, res, next) => {
  try {
    const xe = await XeMay.findByPk(req.params.id);
    if (!xe) {
      return res.status(404).json({ success: false, message: 'Xe khong ton tai' });
    }

    await xe.destroy();
    return res.json({ success: true, message: 'Xoa xe may thanh cong' });
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ success: false, message: 'Xe da co du lieu lien quan, khong the xoa' });
    }
    next(error);
  }
};
