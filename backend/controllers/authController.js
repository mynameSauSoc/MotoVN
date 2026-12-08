const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op, UniqueConstraintError, ValidationError } = require('sequelize');
const { TaiKhoan, VaiTro, RefreshToken, TokenBlacklist, PasswordResetOtp, sequelize } = require('../models');
const { sendOtpEmail } = require('../services/emailService');

function publicUser(account, roleName) {
  return {
    ma_tai_khoan: account.ma_tai_khoan,
    ma_cua_hang: account.ma_cua_hang ?? null,
    ho_ten: account.ho_ten,
    email: account.email,
    so_dien_thoai: account.so_dien_thoai,
    dia_chi: account.dia_chi,
    trang_thai: account.trang_thai,
    vai_tro: roleName
  };
}

function signToken(account) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET phai co it nhat 32 ky tu');
  }
  return jwt.sign(
    { sub: String(account.ma_tai_khoan), jti: crypto.randomUUID() },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '2h' }
  );
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

async function issueRefreshToken(account, transaction = null) {
  const raw = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({
    ma_tai_khoan: account.ma_tai_khoan,
    token_hash: hashToken(raw),
    het_han_luc: expiresAt,
    da_thu_hoi: false
  }, transaction ? { transaction } : undefined);
  return raw;
}

async function register(req, res) {
  try {
    const { ho_ten, email, mat_khau, so_dien_thoai, dia_chi } = req.body || {};
    if (typeof ho_ten !== 'string' || !ho_ten.trim() || ho_ten.trim().length > 120 ||
        typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 190 ||
        typeof mat_khau !== 'string' || mat_khau.length < 8 || Buffer.byteLength(mat_khau, 'utf8') > 72 ||
        (so_dien_thoai != null && (typeof so_dien_thoai !== 'string' || so_dien_thoai.length > 20)) ||
        (dia_chi != null && (typeof dia_chi !== 'string' || dia_chi.length > 255))) {
      return res.status(400).json({ success: false, message: 'Thong tin khong hop le. Mat khau tu 8 ky tu, toi da 72 byte.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const role = await VaiTro.findOne({ where: { ten_vai_tro: 'khach_hang' } });
    if (!role) return res.status(500).json({ success: false, message: 'Chua cau hinh vai tro khach_hang trong MySQL' });
    const passwordHash = await bcrypt.hash(mat_khau, 12);
    const account = await TaiKhoan.create({
      ma_vai_tro: role.ma_vai_tro,
      ho_ten: ho_ten.trim(), email: normalizedEmail,
      so_dien_thoai: so_dien_thoai?.trim() || null,
      dia_chi: dia_chi?.trim() || null,
      mat_khau_ma_hoa: passwordHash,
      trang_thai: 'hoat_dong'
    });
    return res.status(201).json({ success: true, message: 'Dang ky thanh cong', data: publicUser(account, role.ten_vai_tro) });
  } catch (error) {
    if (error instanceof UniqueConstraintError) return res.status(409).json({ success: false, message: 'Email da duoc su dung' });
    if (error instanceof ValidationError) return res.status(400).json({ success: false, message: 'Du lieu khong hop le' });
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function login(req, res) {
  try {
    const { email, mat_khau } = req.body || {};
    if (typeof email !== 'string' || typeof mat_khau !== 'string' || !email.trim() || !mat_khau) {
      return res.status(400).json({ success: false, message: 'Can email va mat_khau' });
    }
    const account = await TaiKhoan.findOne({ where: { email: email.trim().toLowerCase() } });
    const validHash = account && /^\$2[aby]\$\d\d\$/.test(account.mat_khau_ma_hoa);
    const matched = validHash ? await bcrypt.compare(mat_khau, account.mat_khau_ma_hoa) : false;
    if (!matched) return res.status(401).json({ success: false, message: 'Email hoac mat khau khong dung' });
    if (account.trang_thai !== 'hoat_dong') return res.status(403).json({ success: false, message: 'Tai khoan da bi khoa' });
    const role = await VaiTro.findByPk(account.ma_vai_tro);
    if (!role) return res.status(403).json({ success: false, message: 'Tai khoan chua co vai tro hop le' });
    const token = signToken(account);
    const refreshToken = await issueRefreshToken(account);
    return res.status(200).json({
      success: true,
      message: 'Dang nhap thanh cong',
      token,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 7200,
      data: publicUser(account, role.ten_vai_tro)
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu hoac cau hinh JWT' });
  }
}

async function me(req, res) {
  return res.status(200).json({ success: true, data: publicUser(req.account, req.roleName) });
}

async function adminCheck(req, res) {
  return res.status(200).json({ success: true, message: 'Ban co quyen admin', data: publicUser(req.account, req.roleName) });
}

async function refreshAccessToken(req, res) {
  try {
    const raw = req.body?.refresh_token;
    if (typeof raw !== 'string' || raw.trim().length < 32) {
      return res.status(400).json({ success: false, message: 'Refresh token khong hop le' });
    }
    const tokenHash = hashToken(raw.trim());
    const stored = await RefreshToken.findOne({ where: { token_hash: tokenHash } });
    if (!stored || stored.da_thu_hoi || new Date(stored.het_han_luc) <= new Date()) {
      return res.status(401).json({ success: false, message: 'Refresh token da het han hoac bi thu hoi' });
    }
    const account = await TaiKhoan.findByPk(stored.ma_tai_khoan);
    if (!account || account.trang_thai !== 'hoat_dong') {
      return res.status(403).json({ success: false, message: 'Tai khoan khong hop le hoac bi khoa' });
    }
    const role = await VaiTro.findByPk(account.ma_vai_tro);
    if (!role) return res.status(403).json({ success: false, message: 'Khong co vai tro hop le' });

    // Token rotation: thu hoi refresh token cu, cap cap token moi
    stored.da_thu_hoi = true;
    await stored.save();

    const newToken = signToken(account);
    const newRefresh = await issueRefreshToken(account);
    return res.status(200).json({
      success: true,
      token: newToken,
      refresh_token: newRefresh,
      token_type: 'Bearer',
      expires_in: 7200,
      data: publicUser(account, role.ten_vai_tro)
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function logout(req, res) {
  try {
    if (req.tokenJti) {
      const expDate = req.tokenExp ? new Date(req.tokenExp * 1000) : new Date(Date.now() + 2 * 3600 * 1000);
      await TokenBlacklist.findOrCreate({
        where: { jti: String(req.tokenJti) },
        defaults: { jti: String(req.tokenJti), het_han_luc: expDate }
      });
    }
    const rawRefresh = req.body?.refresh_token;
    if (req.body?.all_devices) {
      await RefreshToken.update(
        { da_thu_hoi: true },
        { where: { ma_tai_khoan: req.account.ma_tai_khoan, da_thu_hoi: false } }
      );
    } else if (typeof rawRefresh === 'string' && rawRefresh.trim()) {
      await RefreshToken.update(
        { da_thu_hoi: true },
        { where: { token_hash: hashToken(rawRefresh.trim()), ma_tai_khoan: req.account.ma_tai_khoan } }
      );
    }
    // Don dep blacklist het han
    await TokenBlacklist.destroy({ where: { het_han_luc: { [Op.lt]: new Date() } } }).catch(() => {});
    return res.status(200).json({ success: true, message: 'Da dang xuat va thu hoi phien' });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function updateProfile(req, res) {
  try {
    const { ho_ten, so_dien_thoai, dia_chi } = req.body || {};
    if (
      typeof ho_ten !== 'string' ||
      !ho_ten.trim() ||
      ho_ten.trim().length > 120 ||
      (so_dien_thoai != null && (typeof so_dien_thoai !== 'string' || so_dien_thoai.trim().length > 20)) ||
      (dia_chi != null && (typeof dia_chi !== 'string' || dia_chi.trim().length > 255))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Thong tin khong hop le (ho_ten bat buoc <= 120 ky tu, SDT <= 20 ky tu, dia chi <= 255 ky tu)'
      });
    }

    const phoneClean = so_dien_thoai != null ? so_dien_thoai.trim() : '';
    if (phoneClean && (!/^[0-9+\-\s().]{6,20}$/.test(phoneClean) || (phoneClean.match(/\d/g) || []).length < 6)) {
      return res.status(400).json({ success: false, message: 'So dien thoai khong hop le' });
    }

    req.account.ho_ten = ho_ten.trim();
    if (so_dien_thoai !== undefined) {
      req.account.so_dien_thoai = phoneClean || null;
    }
    if (dia_chi !== undefined) {
      const addrClean = dia_chi != null ? dia_chi.trim() : '';
      req.account.dia_chi = addrClean || null;
    }
    req.account.ngay_cap_nhat = new Date();
    await req.account.save();

    return res.status(200).json({
      success: true,
      message: 'Cap nhat thong tin ca nhan thanh cong',
      data: publicUser(req.account, req.roleName)
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ success: false, message: 'Du lieu khong hop le' });
    }
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function changePassword(req, res) {
  try {
    const { mat_khau_cu, mat_khau_moi, xac_nhan_mat_khau } = req.body || {};
    if (
      typeof mat_khau_cu !== 'string' ||
      !mat_khau_cu ||
      typeof mat_khau_moi !== 'string' ||
      mat_khau_moi.length < 8 ||
      Buffer.byteLength(mat_khau_moi, 'utf8') > 72
    ) {
      return res.status(400).json({
        success: false,
        message: 'Mat khau cu va mat khau moi (tu 8 ky tu, toi da 72 byte) la bat buoc'
      });
    }
    if (xac_nhan_mat_khau !== undefined && xac_nhan_mat_khau !== mat_khau_moi) {
      return res.status(400).json({ success: false, message: 'Xac nhan mat khau moi khong khop' });
    }
    if (mat_khau_moi === mat_khau_cu) {
      return res.status(400).json({ success: false, message: 'Mat khau moi phai khac mat khau hien tai' });
    }

    const validHash = /^\$2[aby]\$\d\d\$/.test(req.account.mat_khau_ma_hoa);
    const matched = validHash ? await bcrypt.compare(mat_khau_cu, req.account.mat_khau_ma_hoa) : false;
    if (!matched) {
      return res.status(400).json({ success: false, message: 'Mat khau hien tai khong dung' });
    }

    const newHash = await bcrypt.hash(mat_khau_moi, 12);
    const newToken = signToken(req.account);
    const newRefresh = await sequelize.transaction(async (t) => {
      req.account.mat_khau_ma_hoa = newHash;
      req.account.ngay_cap_nhat = new Date();
      await req.account.save({ transaction: t });

      // Thu hoi cac refresh token cu, blacklist JWT hien tai va cap phien moi
      await RefreshToken.update(
        { da_thu_hoi: true },
        { where: { ma_tai_khoan: req.account.ma_tai_khoan, da_thu_hoi: false }, transaction: t }
      );
      if (req.tokenJti) {
        const expDate = req.tokenExp ? new Date(req.tokenExp * 1000) : new Date(Date.now() + 2 * 3600 * 1000);
        await TokenBlacklist.findOrCreate({
          where: { jti: String(req.tokenJti) },
          defaults: { jti: String(req.tokenJti), het_han_luc: expDate },
          transaction: t
        });
      }
      return issueRefreshToken(req.account, t);
    });

    return res.status(200).json({
      success: true,
      message: 'Doi mat khau thanh cong',
      token: newToken,
      refresh_token: newRefresh,
      token_type: 'Bearer',
      expires_in: 7200,
      data: publicUser(req.account, req.roleName)
    });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

const OTP_TTL_MINUTES = 10;
const OTP_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

function hashOtp(email, otp) {
  const secret = process.env.JWT_SECRET || 'motovn_otp_fallback_secret';
  return crypto.createHmac('sha256', secret).update(`${email}:${otp}`).digest('hex');
}

function safeCompareHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

async function forgotPassword(req, res) {
  try {
    const rawEmail = req.body?.email;
    if (typeof rawEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim()) || rawEmail.trim().length > 190) {
      return res.status(400).json({ success: false, message: 'Email khong hop le' });
    }
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const account = await TaiKhoan.findOne({ where: { email: normalizedEmail } });

    // Chong do quet email: tra cung thong bao neu email khong ton tai hoac bi khoa
    if (!account || account.trang_thai !== 'hoat_dong') {
      return res.status(200).json({
        success: true,
        message: 'Neu email ton tai trong he thong, ma OTP da duoc gui qua Email.',
        expires_in_seconds: OTP_TTL_MINUTES * 60
      });
    }

    const recentOtp = await PasswordResetOtp.findOne({
      where: {
        ma_tai_khoan: account.ma_tai_khoan,
        da_su_dung: false,
        ngay_tao: { [Op.gte]: new Date(Date.now() - OTP_COOLDOWN_SECONDS * 1000) }
      },
      order: [['ma_otp', 'DESC']]
    });
    if (recentOtp) {
      const waitSec = Math.max(
        1,
        Math.ceil((new Date(recentOtp.ngay_tao).getTime() + OTP_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000)
      );
      return res.status(429).json({
        success: false,
        message: `Vui long cho ${waitSec} giay truoc khi yeu cau ma OTP moi`
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(normalizedEmail, otp);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await sequelize.transaction(async (t) => {
      await PasswordResetOtp.update(
        { da_su_dung: true },
        { where: { ma_tai_khoan: account.ma_tai_khoan, da_su_dung: false }, transaction: t }
      );
      await PasswordResetOtp.create({
        ma_tai_khoan: account.ma_tai_khoan,
        email: normalizedEmail,
        otp_hash: otpHash,
        so_lan_thu: 0,
        het_han_luc: expiresAt,
        da_su_dung: false
      }, { transaction: t });
    });

    const mailResult = await sendOtpEmail({
      to: normalizedEmail,
      customerName: account.ho_ten,
      otp,
      expiresMinutes: OTP_TTL_MINUTES,
      userId: account.ma_tai_khoan
    });

    if (mailResult.mode === 'local_file' && mailResult.smtp_note) {
      console.error('Send OTP SMTP warning:', mailResult.smtp_note);
    }

    return res.status(200).json({
      success: true,
      message: 'Neu email ton tai trong he thong, ma OTP da duoc gui qua Email.',
      expires_in_seconds: OTP_TTL_MINUTES * 60,
      mail_mode: mailResult.mode
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function verifyOtp(req, res) {
  try {
    const rawEmail = req.body?.email;
    const rawOtp = req.body?.otp;
    if (typeof rawEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim())) {
      return res.status(400).json({ success: false, message: 'Email khong hop le' });
    }
    const otpClean = String(rawOtp || '').trim();
    if (!/^\d{6}$/.test(otpClean)) {
      return res.status(400).json({ success: false, message: 'Ma OTP phai gom dung 6 chu so' });
    }
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const record = await PasswordResetOtp.findOne({
      where: {
        email: normalizedEmail,
        da_su_dung: false,
        het_han_luc: { [Op.gt]: new Date() }
      },
      order: [['ma_otp', 'DESC']]
    });

    if (!record || record.so_lan_thu >= OTP_MAX_ATTEMPTS) {
      return res.status(400).json({ success: false, message: 'Ma OTP khong hop le hoac da het han' });
    }

    const expectedHash = hashOtp(normalizedEmail, otpClean);
    if (!safeCompareHex(record.otp_hash, expectedHash)) {
      const nextAttempts = record.so_lan_thu + 1;
      record.so_lan_thu = nextAttempts;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        record.da_su_dung = true;
      }
      await record.save();
      const left = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
      return res.status(400).json({
        success: false,
        message: left > 0
          ? `Ma OTP khong chinh xac (con ${left} lan thu)`
          : 'Ma OTP da bi khoa do nhap sai qua nhieu lan. Vui long yeu cau ma moi.'
      });
    }

    return res.status(200).json({ success: true, message: 'Ma OTP hop le' });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

async function resetPassword(req, res) {
  try {
    const rawEmail = req.body?.email;
    const rawOtp = req.body?.otp;
    const matKhauMoi = req.body?.mat_khau_moi;
    const xacNhan = req.body?.xac_nhan_mat_khau;

    if (typeof rawEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim())) {
      return res.status(400).json({ success: false, message: 'Email khong hop le' });
    }
    const otpClean = String(rawOtp || '').trim();
    if (!/^\d{6}$/.test(otpClean)) {
      return res.status(400).json({ success: false, message: 'Ma OTP phai gom dung 6 chu so' });
    }
    if (
      typeof matKhauMoi !== 'string' ||
      matKhauMoi.length < 8 ||
      Buffer.byteLength(matKhauMoi, 'utf8') > 72
    ) {
      return res.status(400).json({ success: false, message: 'Mat khau moi phai tu 8 ky tu, toi da 72 byte' });
    }
    if (xacNhan !== undefined && xacNhan !== matKhauMoi) {
      return res.status(400).json({ success: false, message: 'Xac nhan mat khau moi khong khop' });
    }

    const normalizedEmail = rawEmail.trim().toLowerCase();
    const expectedHash = hashOtp(normalizedEmail, otpClean);
    const newHash = await bcrypt.hash(matKhauMoi, 12);

    const outcome = await sequelize.transaction(async (t) => {
      const record = await PasswordResetOtp.findOne({
        where: {
          email: normalizedEmail,
          da_su_dung: false,
          het_han_luc: { [Op.gt]: new Date() }
        },
        order: [['ma_otp', 'DESC']],
        lock: t.LOCK.UPDATE,
        transaction: t
      });

      if (!record || record.so_lan_thu >= OTP_MAX_ATTEMPTS) {
        return { status: 400, message: 'Ma OTP khong hop le hoac da het han' };
      }

      if (!safeCompareHex(record.otp_hash, expectedHash)) {
        const nextAttempts = record.so_lan_thu + 1;
        record.so_lan_thu = nextAttempts;
        if (nextAttempts >= OTP_MAX_ATTEMPTS) {
          record.da_su_dung = true;
        }
        await record.save({ transaction: t });
        const left = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
        return {
          status: 400,
          message: left > 0
            ? `Ma OTP khong chinh xac (con ${left} lan thu)`
            : 'Ma OTP da bi khoa do nhap sai qua nhieu lan. Vui long yeu cau ma moi.'
        };
      }

      const account = await TaiKhoan.findByPk(record.ma_tai_khoan, {
        lock: t.LOCK.UPDATE,
        transaction: t
      });
      if (!account || account.trang_thai !== 'hoat_dong') {
        return { status: 403, message: 'Tai khoan khong hop le hoac da bi khoa' };
      }

      account.mat_khau_ma_hoa = newHash;
      account.ngay_cap_nhat = new Date();
      await account.save({ transaction: t });

      await PasswordResetOtp.update(
        { da_su_dung: true },
        { where: { ma_tai_khoan: account.ma_tai_khoan, da_su_dung: false }, transaction: t }
      );
      await RefreshToken.update(
        { da_thu_hoi: true },
        { where: { ma_tai_khoan: account.ma_tai_khoan, da_thu_hoi: false }, transaction: t }
      );
      await PasswordResetOtp.destroy({
        where: { het_han_luc: { [Op.lt]: new Date(Date.now() - 24 * 3600 * 1000) } },
        transaction: t
      }).catch(() => {});

      return { status: 200, message: 'Dat lai mat khau thanh cong. Vui long dang nhap bang mat khau moi.' };
    });

    return res.status(outcome.status).json({
      success: outcome.status === 200,
      message: outcome.message
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Loi may chu' });
  }
}

module.exports = {
  register,
  login,
  me,
  adminCheck,
  refreshAccessToken,
  logout,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyOtp,
  resetPassword
};
