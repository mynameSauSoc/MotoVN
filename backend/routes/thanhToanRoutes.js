const traGopController = require('../controllers/thanhToanTraGopController');
const express = require('express');
const controller = require('../controllers/thanhToanController');
const gatewayController = require('../controllers/paymentGatewayController');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const { createRateLimiter, idempotencyGuard } = require('../middlewares/securityMiddleware');

const txLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 30,
  message: 'Qua nhieu yeu cau thanh toan, vui long thu lai sau'
});

const router = express.Router();

// Public Gateway callbacks (xac thuc bang chu ky HMAC, khong dung JWT)
router.get('/gateway/vnpay-return', gatewayController.vnpayReturn);
router.get('/gateway/vnpay-ipn', gatewayController.vnpayIpn);
router.post('/gateway/webhook', gatewayController.handleWebhook);
router.post('/gateway/payos-webhook', gatewayController.payosWebhook);
router.get('/gateway/payos-return', gatewayController.payosReturn);
router.get('/gateway/payos-cancel', gatewayController.payosCancel);

router.use(requireAuth);
router.use(requireRole('admin', 'khach_hang'));

router.get('/', controller.getAll);
router.get('/don-hang/:ma_don_hang/tong-hop', controller.getSummary);
router.post('/:id/khoi-tao-cong', gatewayController.initGatewayPayment);
router.get('/:id/trang-thai-cong', gatewayController.getGatewayPaymentStatus);
router.post('/gateway/sandbox-confirm', gatewayController.sandboxConfirm);
router.post('/gateway/payos-doi-soat', requireRole('admin'), gatewayController.triggerPayosReconcile);
router.get('/:id', controller.getById);
router.post('/chot-gio-hang', requireRole('khach_hang'), txLimiter, idempotencyGuard, controller.checkoutCart);
router.post('/dat-coc', txLimiter, idempotencyGuard, controller.createDepositPayment);
router.post('/tra-gop', txLimiter, idempotencyGuard, traGopController.create);
router.post('/tra-truoc', txLimiter, idempotencyGuard, controller.createDownPayment);
router.post('/', txLimiter, idempotencyGuard, controller.create);
router.patch('/:id/trang-thai', requireRole('admin'), controller.updateStatus);

module.exports = router;
