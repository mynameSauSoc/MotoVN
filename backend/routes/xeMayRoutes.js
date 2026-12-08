const express = require('express');
const controller = require('../controllers/xeMayController');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');

const router = express.Router();

// Admin & Nhan vien: danh sach day du moi trang thai (dat truoc /:id)
router.get('/admin/danh-sach', requireAuth, requireRole('admin', 'nhan_vien'), controller.getAllAdmin);

// Public: Xem va tim kiem xe
router.get('/', controller.getAll);
router.get('/so-sanh', controller.soSanh);
router.get('/:id', controller.getById);

// Admin: Them, sua, xoa xe
router.post('/', requireAuth, requireRole('admin'), controller.create);
router.put('/:id', requireAuth, requireRole('admin'), controller.update);
router.delete('/:id', requireAuth, requireRole('admin'), controller.remove);

module.exports = router;
