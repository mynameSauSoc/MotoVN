const settleController = require('../controllers/hopDongTraGopSettle');
const signController = require('../controllers/hopDongTraGopSign');
const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const controller = require('../controllers/hopDongTraGopController');

const router = express.Router();

router.use(requireAuth);
router.use(requireRole('admin', 'khach_hang'));

const createController = require('../controllers/hopDongTraGopCreate');
router.post('/', requireRole('admin'), createController.create);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

router.patch('/:id/ky', requireRole('admin'), signController.kyHopDong);
router.patch('/:id/tat-toan', requireRole('admin'), settleController.tatToan);
module.exports = router;



