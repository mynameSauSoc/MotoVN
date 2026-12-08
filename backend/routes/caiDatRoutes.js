'use strict';

const express = require('express');
const { CaiDat } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');

const router = express.Router();

const ALLOWED_KEYS = [
  'ten_thuong_hieu',
  'logo_text',
  'slogan',
  'hotline',
  'email_lien_he',
  'dia_chi_tru_so',
  'mau_chu_dao',
  'hero_badge',
  'hero_title',
  'hero_subtitle',
  'nut_dat_coc',
  'nut_mua_ngay',
  'don_vi_tien_te',
  'ty_le_coc_mac_dinh',
  'lai_suat_nam'
];

router.get('/', async (req, res, next) => {
  try {
    const rows = await CaiDat.findAll({ order: [['nhom', 'ASC'], ['khoa', 'ASC']] });
    const settings = {};
    for (const row of rows) {
      settings[row.khoa] = row.gia_tri;
    }
    const isProd = process.env.NODE_ENV === 'production';
    const demoEnabled = !isProd && String(process.env.DISABLE_DEMO_ACCOUNTS || 'false').toLowerCase() !== 'true';
    return res.json({
      success: true,
      data: settings,
      items: rows,
      meta: { is_production: isProd, demo_enabled: demoEnabled }
    });
  } catch (error) {
    next(error);
  }
});

router.put('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const updates = [];

    for (const key of Object.keys(body)) {
      if (!ALLOWED_KEYS.includes(key)) continue;
      const val = body[key] === null || body[key] === undefined ? '' : String(body[key]).trim();
      if (val.length > 1000) {
        return res.status(400).json({ success: false, message: `Gia tri ${key} qua dai` });
      }
      if (key === 'mau_chu_dao' && val && !/^#[0-9a-fA-F]{6}$/.test(val)) {
        return res.status(400).json({ success: false, message: 'Mau chu dao phai la ma Hex (#RRGGBB)' });
      }
      updates.push({ khoa: key, gia_tri: val });
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'Khong co cau hinh hop le de cap nhat' });
    }

    for (const item of updates) {
      const existing = await CaiDat.findByPk(item.khoa);
      if (existing) {
        await existing.update({ gia_tri: item.gia_tri, ngay_cap_nhat: new Date() });
      } else {
        await CaiDat.create({ khoa: item.khoa, gia_tri: item.gia_tri, nhom: 'thuong_hieu' });
      }
    }

    const rows = await CaiDat.findAll();
    const settings = {};
    for (const r of rows) settings[r.khoa] = r.gia_tri;

    return res.json({ success: true, message: 'Cap nhat cau hinh thuong hieu thanh cong', data: settings });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
