const jwt = require('jsonwebtoken');
const { TaiKhoan, VaiTro, TokenBlacklist } = require('../models');

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = /^Bearer\s+(\S+)$/i.exec(header);
    if (!match) return res.status(401).json({ success: false, message: 'Can Bearer token' });
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(500).json({ success: false, message: 'JWT chua duoc cau hinh' });
    }
    let payload;
    try {
      payload = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
      return res.status(401).json({ success: false, message: 'Token khong hop le hoac da het han' });
    }
    if (!/^\d+$/.test(String(payload.sub))) return res.status(401).json({ success: false, message: 'Token khong hop le' });
    if (payload.jti) {
      const revoked = await TokenBlacklist.findOne({ where: { jti: String(payload.jti) } });
      if (revoked) return res.status(401).json({ success: false, message: 'Token da bi thu hoi' });
    }
    const account = await TaiKhoan.findByPk(payload.sub);
    if (!account) return res.status(401).json({ success: false, message: 'Tai khoan khong ton tai' });
    if (account.trang_thai !== 'hoat_dong') return res.status(403).json({ success: false, message: 'Tai khoan bi khoa' });
    const role = await VaiTro.findByPk(account.ma_vai_tro);
    if (!role) return res.status(403).json({ success: false, message: 'Khong co vai tro hop le' });
    req.account = account;
    req.roleName = role.ten_vai_tro;
    req.tokenJti = payload.jti || null;
    req.tokenExp = payload.exp || null;
    return next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.account) return res.status(401).json({ success: false, message: 'Chua dang nhap' });
    if (!allowedRoles.includes(req.roleName)) return res.status(403).json({ success: false, message: 'Khong du quyen' });
    return next();
  };
}

module.exports = { requireAuth, requireRole };
