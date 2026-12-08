
const express = require('express');

const controller = require('../controllers/hangXeController');

const {
  requireAuth,
  requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

// PUBLIC: Khong can dang nhap
// Xem danh sach va tim kiem hang xe
router.get('/', controller.getAll);

// Xem chi tiet mot hang xe
router.get('/:id', controller.getById);

// ADMIN: Phai dang nhap va co quyen admin
// Them hang xe
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  controller.create
);

// Sua hang xe
router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  controller.update
);

// Xoa hang xe
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  controller.remove
);

module.exports = router;
