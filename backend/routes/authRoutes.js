const express = require('express');
const {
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
} = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const { createRateLimiter } = require('../middlewares/securityMiddleware');

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Qua nhieu lan thu dang nhap/dang ky, vui long thu lai sau 15 phut'
});

const otpRequestLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Qua nhieu yeu cau OTP tu IP nay, vui long thu lai sau 15 phut'
});

const router = express.Router();
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/forgot-password', otpRequestLimiter, forgotPassword);
router.post('/verify-otp', authLimiter, verifyOtp);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/refresh', refreshAccessToken);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);
router.put('/profile', requireAuth, updateProfile);
router.put('/change-password', requireAuth, authLimiter, changePassword);
router.get('/admin-check', requireAuth, requireRole('admin', 'nhan_vien'), adminCheck);
module.exports = router;
