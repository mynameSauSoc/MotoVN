'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const { readHistory, MAIL_DIR } = require('../services/emailService');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/preview/:filename', (req, res, next) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!/^mail-\d+-\d+\.html$/.test(safeName)) {
    return res.status(400).json({ success: false, message: 'Ten file email khong hop le' });
  }
  const fullPath = path.join(MAIL_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).send('<h3>Khong tim thay noi dung email</h3>');
  }

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd && !req.headers.authorization) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.sendFile(fullPath);
  }

  return requireAuth(req, res, () => {
    const isStaff = req.roleName === 'admin' || req.roleName === 'nhan_vien';
    if (!isStaff) {
      const entry = readHistory(100).find((h) => h.filename === safeName);
      const isOwner = entry && (
        (entry.user_id && Number(entry.user_id) === Number(req.account?.ma_tai_khoan)) ||
        String(entry.to || '').toLowerCase() === String(req.account?.email || '').toLowerCase()
      );
      if (!isOwner) {
        return res.status(403).json({ success: false, message: 'Khong co quyen xem email nay' });
      }
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.sendFile(fullPath);
  });
});

router.get('/lich-su', requireAuth, requireRole('admin', 'nhan_vien', 'khach_hang'), (req, res) => {
  const isStaff = req.roleName === 'admin' || req.roleName === 'nhan_vien';
  const list = isStaff
    ? readHistory(50)
    : readHistory(50, req.account.email);
  return res.json({ success: true, total: list.length, data: list });
});

module.exports = router;
