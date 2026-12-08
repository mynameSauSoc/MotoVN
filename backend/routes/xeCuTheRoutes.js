const express = require('express');
const controller = require('../controllers/xeCuTheController');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');

const router = express.Router();

// Cong khai: Xem danh sach, tim kiem, xem chi tiet
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

// Admin va Nhan vien duoc nhap kho / cap nhat xe cu the; chi Admin duoc xoa
router.post('/', requireAuth, requireRole('admin', 'nhan_vien'), controller.create);
router.put('/:id', requireAuth, requireRole('admin', 'nhan_vien'), controller.update);
router.delete('/:id', requireAuth, requireRole('admin'), controller.remove);

module.exports = router;
