
const express = require('express');
const controller = require('../controllers/donHangController');

const {
  requireAuth,
  requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

// Admin, nhan vien va khach hang dang nhap duoc xem
router.use(requireAuth);
router.use(requireRole('admin', 'nhan_vien', 'khach_hang'));

// Danh sach, tim kiem, loc don hang
router.get('/', controller.getAll);
// Khach hang tao don hang
router.post('/', requireRole('khach_hang'), controller.create);

// Chi tiet don hang
router.get('/:id', controller.getById);
router.patch(
  '/:id/trang-thai',
  requireRole('admin', 'nhan_vien'),
  controller.updateStatus
);
module.exports = router;
