'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { Op } = require('sequelize');
const {
  sequelize,
  DanhGiaXe,
  XeYeuThich,
  HinhAnhXe,
  LichLaiThu,
  ThongBao,
  XeMay,
  TaiKhoan
} = require('../models');

const { requireAuth, requireRole } =
  require('../middlewares/authMiddleware');
const { ON_ROAD_REGIONS, tinhGiaLanBanh } = require('../services/giaLanBanhService');

const todayVN = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const get = type => parts.find(p => p.type === type).value;

  return `${get('year')}-${get('month')}-${get('day')}`;
};

const nowVN = () => {
  const date = todayVN();
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(new Date());

  return { date, time };
};
const router = express.Router();

const auth = [requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang')];
const admin = [requireAuth, requireRole('admin')];
const staff = [requireAuth, requireRole('admin', 'nhan_vien')];
const customer = [requireAuth, requireRole('khach_hang')];

const idOK = v =>
  /^[1-9]\d*$/.test(String(v ?? '')) &&
  BigInt(v) <= 18446744073709551615n;

const own = (req, userId) =>
  req.roleName === 'admin' ||
  req.roleName === 'nhan_vien' ||
  String(req.account.ma_tai_khoan) === String(userId);

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const wrap = fn => (req, res, next) =>
  Promise.resolve(fn(req, res)).catch(next);

const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });

const requireId = (req, res) => {
  if (!idOK(req.params.id)) {
    fail(res, 400, 'ID khong hop le');
    return false;
  }
  return true;
};

const validText = (value, max, required = true) =>
  typeof value === 'string' &&
  value.length <= max &&
  (!required || value.trim().length > 0);

const existsXe = async id =>
  idOK(id) && Boolean(await XeMay.findByPk(id));

const dbError = (error, req, res, next) => {
  const e = error.parent || error.original || error;
  if (e.code === 'ER_DUP_ENTRY') {
    return fail(res, 409, 'Du lieu da ton tai');
  }
  if (e.code === 'ER_NO_REFERENCED_ROW_2' ||
      e.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return fail(res, 409, 'Du lieu vi pham rang buoc');
  }
  next(error);
};

// =================================================
// 1. DANH GIA XE
// =================================================

// Cong khai: chi xem danh gia da duyet
router.get('/danh-gia', wrap(async (req, res) => {
  const where = { trang_thai: 'da_duyet' };

  if (req.query.ma_xe !== undefined) {
    if (!idOK(req.query.ma_xe)) {
      return fail(res, 400, 'Ma xe khong hop le');
    }
    where.ma_xe = req.query.ma_xe;
  }

  const rows = await DanhGiaXe.findAll({
    where,
    limit: 100,
    order: [['ngay_tao', 'DESC']]
  });

  const userIds = [...new Set(rows.map(r => r.ma_tai_khoan))];
  const users = userIds.length
    ? await TaiKhoan.findAll({
        attributes: ['ma_tai_khoan', 'ho_ten'],
        where: { ma_tai_khoan: { [Op.in]: userIds } },
        raw: true
      })
    : [];
  const userMap = new Map(users.map(u => [Number(u.ma_tai_khoan), u.ho_ten]));
  const data = rows.map(r => ({
    ...r.toJSON(),
    ho_ten: userMap.get(Number(r.ma_tai_khoan)) || 'Khách hàng'
  }));

  ok(res, data);
}));

// Khach hang xem danh gia cua minh
router.get('/danh-gia/cua-toi', ...customer,
  wrap(async (req, res) => {
    const data = await DanhGiaXe.findAll({
      where: { ma_tai_khoan: req.account.ma_tai_khoan },
      order: [['ngay_tao', 'DESC']]
    });
    ok(res, data);
  })
);

// Admin xem danh gia cho duyet
router.get('/danh-gia/quan-ly', ...staff,
  wrap(async (req, res) => {
    const states = ['cho_duyet', 'da_duyet', 'tu_choi'];
    const state = req.query.trang_thai || 'cho_duyet';

    if (!states.includes(state)) {
      return fail(res, 400, 'Trang thai khong hop le');
    }

    const data = await DanhGiaXe.findAll({
      where: { trang_thai: state },
      limit: 100,
      order: [['ngay_tao', 'DESC']]
    });

    ok(res, data);
  })
);

router.post('/danh-gia', ...customer,
  wrap(async (req, res) => {
    const { ma_xe, so_sao, noi_dung } = req.body || {};

    if (!idOK(ma_xe) ||
        !Number.isInteger(so_sao) ||
        so_sao < 1 || so_sao > 5 ||
        (noi_dung != null &&
         !validText(noi_dung, 3000, false))) {
      return fail(res, 400, 'Danh gia khong hop le');
    }

    if (!(await existsXe(ma_xe))) {
      return fail(res, 404, 'Khong tim thay xe');
    }

    const data = await DanhGiaXe.create({
      ma_tai_khoan: req.account.ma_tai_khoan,
      ma_xe,
      so_sao,
      noi_dung: noi_dung || null,
      trang_thai: 'cho_duyet'
    });

    ok(res, data, 201);
  })
);

router.patch('/danh-gia/:id/duyet', ...staff,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const state = req.body?.trang_thai;

    if (!['da_duyet', 'tu_choi'].includes(state)) {
      return fail(res, 400, 'Trang thai khong hop le');
    }

    const [count] = await DanhGiaXe.update(
      { trang_thai: state },
      {
        where: {
          ma_danh_gia: req.params.id,
          trang_thai: 'cho_duyet'
        }
      }
    );

    if (!count) {
      return fail(res, 409, 'Khong co danh gia cho duyet');
    }

    ok(res, { message: 'Da xu ly danh gia' });
  })
);

// =================================================
// 2. XE YEU THICH
// =================================================

router.get('/yeu-thich', ...customer,
  wrap(async (req, res) => {
    const data = await XeYeuThich.findAll({
      where: { ma_tai_khoan: req.account.ma_tai_khoan },
      order: [['ngay_them', 'DESC']]
    });

    ok(res, data);
  })
);

router.post('/yeu-thich', ...customer,
  wrap(async (req, res) => {
    const ma_xe = req.body?.ma_xe;

    if (!idOK(ma_xe)) {
      return fail(res, 400, 'Ma xe khong hop le');
    }

    if (!(await existsXe(ma_xe))) {
      return fail(res, 404, 'Khong tim thay xe');
    }

    const data = await XeYeuThich.create({
      ma_tai_khoan: req.account.ma_tai_khoan,
      ma_xe
    });

    ok(res, data, 201);
  })
);

router.delete('/yeu-thich/:id', ...customer,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const count = await XeYeuThich.destroy({
      where: {
        ma_yeu_thich: req.params.id,
        ma_tai_khoan: req.account.ma_tai_khoan
      }
    });

    if (!count) {
      return fail(res, 404, 'Khong tim thay xe yeu thich');
    }

    ok(res, { message: 'Da bo yeu thich' });
  })
);

// =================================================
// 3. HINH ANH XE
// =================================================

const BIKE_UPLOAD_DIR = path.resolve(__dirname, '..', '..', 'public', 'uploads', 'bikes');
fs.mkdirSync(BIKE_UPLOAD_DIR, { recursive: true });

const ALLOWED_IMAGE_MIMES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const bikeImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(BIKE_UPLOAD_DIR, { recursive: true });
    cb(null, BIKE_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const ext = ALLOWED_IMAGE_EXTS.has(rawExt) ? rawExt : (ALLOWED_IMAGE_MIMES[file.mimetype] || '.jpg');
    cb(null, `bike-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
  }
});

const bikeImageUpload = multer({
  storage: bikeImageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIMES[file.mimetype] || !ALLOWED_IMAGE_EXTS.has(ext)) {
      return cb(new Error('Chi chap nhan file anh JPG, JPEG, PNG, WEBP'));
    }
    return cb(null, true);
  }
});

const handleBikeUploadMiddleware = (req, res, next) => {
  bikeImageUpload.fields([{ name: 'file', maxCount: 1 }, { name: 'image', maxCount: 1 }])(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return fail(res, 400, 'File anh qua lon (toi da 5MB)');
      }
      return fail(res, 400, `Loi upload anh: ${err.message}`);
    }
    return fail(res, 400, err.message || 'File anh khong hop le');
  });
};

function isValidImageSignature(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return false;
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytesRead >= 8 &&
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    ) {
      return true;
    }
    // WEBP: RIFF....WEBP
    if (bytesRead >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return true;
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function safeUnlinkUploadedFile(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Bo qua loi don dep file tam
  }
}

router.get('/hinh-anh/:ma_xe', wrap(async (req, res) => {
  if (!idOK(req.params.ma_xe)) {
    return fail(res, 400, 'Ma xe khong hop le');
  }

  const data = await HinhAnhXe.findAll({
    where: { ma_xe: req.params.ma_xe },
    order: [['anh_dai_dien', 'DESC'], ['thu_tu', 'ASC']]
  });

  ok(res, data);
}));

router.post('/hinh-anh/upload', ...staff, handleBikeUploadMiddleware,
  wrap(async (req, res) => {
    const allFiles = Object.values(req.files || {}).flat();
    const uploaded = req.files?.file?.[0] || req.files?.image?.[0];
    for (const f of allFiles) {
      if (f !== uploaded) safeUnlinkUploadedFile(f.path);
    }
    if (!uploaded) {
      return fail(res, 400, 'Vui long chon file anh (field: file)');
    }

    try {
      const { ma_xe, thu_tu, anh_dai_dien } = req.body || {};
      const parsedOrder = thu_tu !== undefined && String(thu_tu).trim() !== '' ? Number(thu_tu) : 0;

      if (!idOK(ma_xe) || !Number.isSafeInteger(parsedOrder) || parsedOrder < 0) {
        safeUnlinkUploadedFile(uploaded.path);
        return fail(res, 400, 'Du lieu ma_xe hoac thu_tu khong hop le');
      }

      if (!isValidImageSignature(uploaded.path)) {
        safeUnlinkUploadedFile(uploaded.path);
        return fail(res, 400, 'Noi dung file khong phai anh JPG/PNG/WEBP hop le');
      }

      if (!(await existsXe(ma_xe))) {
        safeUnlinkUploadedFile(uploaded.path);
        return fail(res, 404, 'Khong tim thay xe');
      }

      const publicPath = `/uploads/bikes/${uploaded.filename}`;
      const wantCover = anh_dai_dien === true || anh_dai_dien === 'true' || anh_dai_dien === '1';

      const data = await sequelize.transaction(async transaction => {
        const existing = await HinhAnhXe.findAll({
          where: { ma_xe },
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        const isCover = wantCover || existing.length === 0;
        if (isCover && existing.length > 0) {
          await HinhAnhXe.update(
            { anh_dai_dien: false },
            { where: { ma_xe }, transaction }
          );
        }

        return HinhAnhXe.create({
          ma_xe,
          duong_dan_anh: publicPath,
          thu_tu: parsedOrder,
          anh_dai_dien: isCover
        }, { transaction });
      });

      ok(res, data, 201);
    } catch (error) {
      safeUnlinkUploadedFile(uploaded.path);
      throw error;
    }
  })
);

router.post('/hinh-anh', ...staff,
  wrap(async (req, res) => {
    const { ma_xe, duong_dan_anh, thu_tu } = req.body || {};

    if (!idOK(ma_xe) ||
        !validText(duong_dan_anh, 500) ||
        !/^(https?:\/\/|\/assets\/|\/uploads\/)/i.test(duong_dan_anh) ||
        (thu_tu !== undefined &&
         (!Number.isSafeInteger(thu_tu) || thu_tu < 0))) {
      return fail(res, 400, 'Du lieu hinh anh khong hop le');
    }

    if (!(await existsXe(ma_xe))) {
      return fail(res, 404, 'Khong tim thay xe');
    }

    const data = await sequelize.transaction(async transaction => {
      const existing = await HinhAnhXe.findAll({
        where: { ma_xe },
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      return HinhAnhXe.create({
        ma_xe,
        duong_dan_anh,
        thu_tu: thu_tu ?? 0,
        anh_dai_dien: existing.length === 0
      }, { transaction });
    });

    ok(res, data, 201);
  })
);
router.patch('/hinh-anh/:id', ...staff,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const updates = {};
    const body = req.body || {};

    if (body.duong_dan_anh !== undefined) {
      if (!validText(body.duong_dan_anh, 500) ||
          !/^(https?:\/\/|\/assets\/|\/uploads\/)/i.test(body.duong_dan_anh)) {
        return fail(res, 400, 'Duong dan anh khong hop le');
      }
      updates.duong_dan_anh = body.duong_dan_anh;
    }

    if (body.thu_tu !== undefined) {
      if (!Number.isSafeInteger(body.thu_tu) ||
          body.thu_tu < 0) {
        return fail(res, 400, 'Thu tu khong hop le');
      }
      updates.thu_tu = body.thu_tu;
    }

    if (!Object.keys(updates).length) {
      return fail(res, 400, 'Khong co du lieu can sua');
    }

    const [count] = await HinhAnhXe.update(updates, {
      where: { ma_anh: req.params.id }
    });

    if (!count) return fail(res, 404, 'Khong tim thay anh');

    ok(res, { message: 'Da cap nhat anh' });
  })
);

router.patch('/hinh-anh/:id/dai-dien', ...staff,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const data = await sequelize.transaction(async transaction => {
      const image = await HinhAnhXe.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!image) return null;

      await HinhAnhXe.update(
        { anh_dai_dien: false },
        { where: { ma_xe: image.ma_xe }, transaction }
      );

      image.anh_dai_dien = true;
      await image.save({ transaction });
      return image;
    });

    if (!data) return fail(res, 404, 'Khong tim thay anh');

    ok(res, data);
  })
);

router.delete('/hinh-anh/:id', ...staff,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const result = await sequelize.transaction(async transaction => {
      const image = await HinhAnhXe.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!image) return null;

      const maXe = image.ma_xe;
      const wasCover = Boolean(image.anh_dai_dien);
      const imgPath = image.duong_dan_anh;

      await image.destroy({ transaction });

      if (wasCover) {
        const replacement = await HinhAnhXe.findOne({
          where: { ma_xe: maXe },
          order: [['thu_tu', 'ASC'], ['ma_anh', 'ASC']],
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (replacement) {
          await HinhAnhXe.update(
            { anh_dai_dien: false },
            { where: { ma_xe: maXe }, transaction }
          );

          replacement.anh_dai_dien = true;
          await replacement.save({ transaction });
        }
      }

      const stillUsed = typeof imgPath === 'string' && imgPath.startsWith('/uploads/bikes/')
        ? await HinhAnhXe.count({ where: { duong_dan_anh: imgPath }, transaction })
        : 1;

      return { deleted: true, removeFile: stillUsed === 0 ? imgPath : null };
    });

    if (!result) {
      return fail(res, 404, 'Khong tim thay anh');
    }

    if (result.removeFile) {
      const fileName = path.basename(result.removeFile);
      safeUnlinkUploadedFile(path.join(BIKE_UPLOAD_DIR, fileName));
    }

    ok(res, { message: 'Da xoa anh va cap nhat anh dai dien' });
  })
);
// =================================================
// 4. LICH LAI THU
// =================================================

router.get('/lai-thu', ...auth,
  wrap(async (req, res) => {
    const isStaff = req.roleName === 'admin' || req.roleName === 'nhan_vien';
    const where = isStaff
      ? {}
      : { ma_tai_khoan: req.account.ma_tai_khoan };

    const states = [
      'cho_xac_nhan', 'da_xac_nhan',
      'hoan_thanh', 'da_huy'
    ];

    if (req.query.trang_thai !== undefined) {
      if (!states.includes(req.query.trang_thai)) {
        return fail(res, 400, 'Trang thai khong hop le');
      }
      where.trang_thai = req.query.trang_thai;
    }

    const data = await LichLaiThu.findAll({
      where,
      limit: 100,
      order: [['ngay_lai_thu', 'DESC']]
    });

    ok(res, data);
  })
);

router.post('/lai-thu', ...customer,
  wrap(async (req, res) => {
    const {
      ma_xe, ngay_lai_thu, gio_lai_thu,
      dia_diem, ghi_chu
    } = req.body || {};

    if (!idOK(ma_xe) ||
        typeof ngay_lai_thu !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(ngay_lai_thu) ||
        !Number.isFinite(Date.parse(ngay_lai_thu)) ||
        new Date(ngay_lai_thu).toISOString().slice(0, 10) !== ngay_lai_thu ||
        ngay_lai_thu < todayVN() ||
        typeof gio_lai_thu !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(gio_lai_thu) ||
        (dia_diem != null &&
         !validText(dia_diem, 255, false)) ||
        (ghi_chu != null &&
         !validText(ghi_chu, 3000, false))) {
      return fail(res, 400, 'Thong tin lai thu khong hop le');
    }

    const vn = nowVN();

    if (ngay_lai_thu === vn.date && gio_lai_thu <= vn.time) {
      return fail(res, 400, 'Gio lai thu phai o tuong lai');
    }

    if (!(await existsXe(ma_xe))) {
      return fail(res, 404, 'Khong tim thay xe');
    }

    const data = await LichLaiThu.create({
      ma_tai_khoan: req.account.ma_tai_khoan,
      ma_xe,
      ngay_lai_thu,
      gio_lai_thu,
      dia_diem: dia_diem || null,
      ghi_chu: ghi_chu || null,
      trang_thai: 'cho_xac_nhan'
    });

    ok(res, data, 201);
  })
);

router.get('/lai-thu/:id', ...auth,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const data = await LichLaiThu.findByPk(req.params.id);

    if (!data || !own(req, data.ma_tai_khoan)) {
      return fail(res, 404, 'Khong tim thay lich lai thu');
    }

    ok(res, data);
  })
);

router.patch('/lai-thu/:id/trang-thai', ...auth,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const state = req.body?.trang_thai;

    const data = await sequelize.transaction(async transaction => {
      const item = await LichLaiThu.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!item || !own(req, item.ma_tai_khoan)) {
        return { status: 404, message: 'Khong tim thay lich' };
      }

      const transitions = (req.roleName === 'admin' || req.roleName === 'nhan_vien')
        ? {
            cho_xac_nhan: ['da_xac_nhan', 'da_huy'],
            da_xac_nhan: ['hoan_thanh', 'da_huy']
          }
        : {
            cho_xac_nhan: ['da_huy']
          };

      if (!(transitions[item.trang_thai] || []).includes(state)) {
        return { status: 409, message: 'Khong duoc chuyen trang thai' };
      }

      item.trang_thai = state;
      await item.save({ transaction });

      return { data: item };
    });

    if (data.status) {
      return fail(res, data.status, data.message);
    }

    ok(res, data.data);
  })
);

// =================================================
// 5. THONG BAO
// =================================================

router.get('/thong-bao', ...auth,
  wrap(async (req, res) => {
    const where = req.roleName === 'admin' &&
      idOK(req.query.ma_tai_khoan)
      ? { ma_tai_khoan: req.query.ma_tai_khoan }
      : { ma_tai_khoan: req.account.ma_tai_khoan };

    const data = await ThongBao.findAll({
      where,
      limit: 100,
      order: [['ngay_tao', 'DESC']]
    });

    ok(res, data);
  })
);

router.post('/thong-bao', ...staff,
  wrap(async (req, res) => {
    const { ma_tai_khoan, tieu_de, noi_dung } = req.body || {};

    if (!idOK(ma_tai_khoan) ||
        !validText(tieu_de, 200) ||
        !validText(noi_dung, 5000)) {
      return fail(res, 400, 'Thong bao khong hop le');
    }

    if (!(await TaiKhoan.findByPk(ma_tai_khoan))) {
      return fail(res, 404, 'Khong tim thay tai khoan');
    }

    const data = await ThongBao.create({
      ma_tai_khoan,
      tieu_de: tieu_de.trim(),
      noi_dung: noi_dung.trim(),
      da_doc: false
    });

    ok(res, data, 201);
  })
);

router.patch('/thong-bao/:id/da-doc', ...auth,
  wrap(async (req, res) => {
    if (!requireId(req, res)) return;

    const [count] = await ThongBao.update(
      { da_doc: true },
      {
        where: {
          ma_thong_bao: req.params.id,
          ma_tai_khoan: req.account.ma_tai_khoan
        }
      }
    );

    if (!count) {
      return fail(res, 404, 'Khong tim thay thong bao');
    }

    ok(res, { message: 'Da danh dau da doc' });
  })
);

router.get('/gia-lan-banh', wrap(async (req, res) => {
  const { ma_xe, gia_niem_yet, loai_xe, cc, tinh_thanh = 'hcm', bao_hiem = 'true' } = req.query;
  let price = gia_niem_yet;
  let bikeType = loai_xe || 'xe_xang';
  let engineCc = cc ?? null;

  if (ma_xe !== undefined) {
    if (!idOK(ma_xe)) {
      return fail(res, 400, 'Ma xe khong hop le');
    }
    const bike = await XeMay.findByPk(ma_xe);
    if (!bike) {
      return fail(res, 404, 'Khong tim thay xe');
    }
    price = bike.gia_niem_yet;
    bikeType = bike.loai_xe || 'xe_xang';
    engineCc = bike.dung_tich_xi_lanh_cc;
  }

  const insRaw = String(bao_hiem).toLowerCase();
  if (!['true', 'false', '1', '0'].includes(insRaw)) {
    return fail(res, 400, 'Tham so bao_hiem khong hop le (true/false)');
  }

  try {
    const result = tinhGiaLanBanh({
      giaNiemYet: price,
      loaiXe: bikeType,
      cc: engineCc,
      regionCode: tinh_thanh,
      includeInsurance: insRaw === 'true' || insRaw === '1'
    });
    return ok(res, { ...result, regions: ON_ROAD_REGIONS });
  } catch (err) {
    return fail(res, 400, err.message || 'Tham so tinh gia lan banh khong hop le');
  }
}));

router.use(dbError);

module.exports = router;
