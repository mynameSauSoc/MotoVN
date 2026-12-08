'use strict';

const express = require('express');
const { requireAuth, requireRole } =
  require('../middlewares/authMiddleware');
const { createRateLimiter, idempotencyGuard } =
  require('../middlewares/securityMiddleware');

const depositLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 30,
  message: 'Qua nhieu yeu cau dat coc, vui long thu lai sau'
});

const read = require('../controllers/datCocController');
const write = require('../controllers/datCocWriteController');
const { sweepExpiredDeposits } = require('../services/depositExpiryService');

const router = express.Router();

router.use(requireAuth);
router.use(requireRole('admin', 'khach_hang'));

router.post('/quet-qua-han', requireRole('admin'), async (req, res, next) => {
  try {
    const dryRun = Boolean(req.body?.dry_run);
    const result = await sweepExpiredDeposits({ dryRun });
    if (result.busy) {
      return res.status(409).json({
        success: false,
        message: 'Dang co tien trinh quet khac, vui long thu lai sau',
        data: result
      });
    }
    return res.json({
      success: true,
      message: dryRun
        ? `Quet thu: ${result.details.length} phieu dat coc qua han`
        : `Da tu dong huy ${result.cancelled_count} phieu dat coc qua han`,
      data: result
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/', read.getAll);
router.get('/:id', read.getById);

router.post(
  '/',
  requireRole('khach_hang'),
  depositLimiter,
  idempotencyGuard,
  write.create
);

router.patch(
  '/:id/xac-nhan',
  requireRole('admin'),
  write.confirm
);

router.patch(
  '/:id/huy',
  write.cancel
);

module.exports = router;
