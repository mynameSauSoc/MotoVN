
const express = require('express');
const controller = require('../controllers/cuaHangController');

const {
  requireAuth,
  requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

// Route Admin phai dat truoc /:id
router.get(
  '/admin/danh-sach',
  requireAuth,
  requireRole('admin', 'nhan_vien'),
  controller.getAllAdmin
);

// Khach chua dang nhap duoc xem cua hang hoat dong
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

// Admin quan ly cua hang
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  controller.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  controller.update
);

router.patch(
  '/:id/trang-thai',
  requireAuth,
  requireRole('admin'),
  controller.changeStatus
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  controller.remove
);

module.exports = router;
