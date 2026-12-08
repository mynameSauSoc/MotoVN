
const express = require('express');
const controller = require('../controllers/dongXeController');
const {
  requireAuth,
  requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

// Cong khai: xem va tim kiem
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

// Chi Admin duoc thay doi du lieu
router.post('/', requireAuth, requireRole('admin'), controller.create);
router.put('/:id', requireAuth, requireRole('admin'), controller.update);
router.delete('/:id', requireAuth, requireRole('admin'), controller.remove);

module.exports = router;
