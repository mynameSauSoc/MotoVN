'use strict';

const { Op } = require('sequelize');
const { ThanhToan, DonHang, DatCoc, TaiKhoan } = require('../models');
const { reconcilePayment } = require('../services/paymentReconcileService');
const { normalizeRecipientEmail, resolveTransactionEmail } = require('../services/emailService');
const {
  getPayosConfig,
  verifyPayosWebhookSignature,
  createPayosPaymentLink,
  syncSinglePayosPayment,
  sweepPayosPendingPayments
} = require('../services/payosService');
const {
  getGatewayConfig,
  buildVnpayPaymentUrl,
  verifyVnpaySignature,
  buildVietQrInfo,
  signWebhookPayload,
  verifyWebhookSignature,
  extractPaymentIdFromRef
} = require('../services/paymentGatewayService');

async function verifyPaymentOwnership(payment, req) {
  if (req.roleName === 'admin') return true;
  const uid = req.account?.ma_tai_khoan;
  if (!uid || !payment) return false;

  if (payment.ma_don_hang) {
    const order = await DonHang.findByPk(payment.ma_don_hang, { attributes: ['ma_tai_khoan'] });
    if (order && Number(order.ma_tai_khoan) === Number(uid)) return true;
  }
  if (payment.ma_dat_coc) {
    const deposit = await DatCoc.findByPk(payment.ma_dat_coc, { attributes: ['ma_tai_khoan'] });
    if (deposit && Number(deposit.ma_tai_khoan) === Number(uid)) return true;
  }
  return false;
}

const initGatewayPayment = async (req, res) => {
  try {
    const paymentId = Number(req.params.id);
    if (!Number.isSafeInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({ success: false, message: 'Ma thanh toan khong hop le' });
    }

    const payment = await ThanhToan.findByPk(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Khong tim thay giao dich thanh toan' });
    }

    const allowed = await verifyPaymentOwnership(payment, req);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Khong co quyen truy cap giao dich nay' });
    }

    if (payment.trang_thai === 'thanh_cong') {
      return res.status(200).json({
        success: true,
        alreadyPaid: true,
        message: 'Giao dich da thanh toan thanh cong',
        data: {
          ma_thanh_toan: payment.ma_thanh_toan,
          trang_thai: payment.trang_thai,
          ma_giao_dich: payment.ma_giao_dich
        }
      });
    }

    if (payment.trang_thai !== 'cho_thanh_toan') {
      return res.status(409).json({ success: false, message: 'Giao dich khong con o trang thai cho thanh toan' });
    }

    const rawEmail = req.body?.email_nhan;
    if (rawEmail !== undefined && rawEmail !== null && String(rawEmail).trim() !== '') {
      const validEmail = normalizeRecipientEmail(String(rawEmail));
      if (!validEmail) {
        return res.status(400).json({ success: false, message: 'Email nhan bien lai khong hop le' });
      }
      if (payment.email_nhan !== validEmail) {
        await payment.update({ email_nhan: validEmail });
      }
    }

    const [linkedOrder, linkedDeposit, ownerAcc] = await Promise.all([
      payment.ma_don_hang ? DonHang.findByPk(payment.ma_don_hang) : null,
      payment.ma_dat_coc ? DatCoc.findByPk(payment.ma_dat_coc) : null,
      TaiKhoan.findByPk(req.account?.ma_tai_khoan, { attributes: ['email'] })
    ]);
    const resolvedEmailNhan = await resolveTransactionEmail({
      payment,
      order: linkedOrder,
      deposit: linkedDeposit,
      account: ownerAcc || req.account
    });

    if (req.body?.update_email_only) {
      return res.status(200).json({
        success: true,
        message: 'Da cap nhat email nhan bien lai',
        data: {
          ma_thanh_toan: payment.ma_thanh_toan,
          email_nhan: resolvedEmailNhan
        }
      });
    }

    const cfg = getGatewayConfig();
    const payosCfg = getPayosConfig();
    const ipAddr = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '127.0.0.1';
    const vnpayUrl = buildVnpayPaymentUrl({
      paymentId: payment.ma_thanh_toan,
      amount: Number(payment.so_tien),
      orderInfo: `Thanh toan MotoVN TT${payment.ma_thanh_toan}`,
      ipAddr
    });

    // Neu giao dich da gan ma PAYOS truoc do, thu dong bo trang thai tu PayOS API truoc
    if (String(payment.ma_giao_dich || '').startsWith('PAYOS-') && payosCfg.configured) {
      const syncRes = await syncSinglePayosPayment(payment).catch(() => null);
      if (syncRes && syncRes.status === 'thanh_cong') {
        const refreshed = await ThanhToan.findByPk(payment.ma_thanh_toan);
        return res.status(200).json({
          success: true,
          alreadyPaid: true,
          message: 'Giao dich da duoc thanh toan qua PayOS',
          data: {
            ma_thanh_toan: refreshed.ma_thanh_toan,
            trang_thai: refreshed.trang_thai,
            ma_giao_dich: refreshed.ma_giao_dich
          }
        });
      }
    }

    let payos = {
      configured: payosCfg.configured,
      duplicate_key_warning: payosCfg.duplicateKeyWarning,
      ok: false
    };
    if (payosCfg.configured) {
      const payosRes = await createPayosPaymentLink({
        paymentId: payment.ma_thanh_toan,
        amount: Number(payment.so_tien),
        description: `MOTOVN TT${payment.ma_thanh_toan}`
      });
      payos = { ...payos, ...payosRes };
      if (payosRes.ok && payosRes.orderCode) {
        await payment.update({ ma_giao_dich: `PAYOS-${payosRes.orderCode}` });
      }
    }

    const vietqr = buildVietQrInfo({
      paymentId: payment.ma_thanh_toan,
      amount: Number(payment.so_tien)
    });
    if (payos.ok && payos.bin && payos.accountNumber) {
      const addInfo = encodeURIComponent(`MOTOVN TT${payment.ma_thanh_toan}`);
      const accName = encodeURIComponent(payos.accountName || cfg.accountName);
      vietqr.bankId = payos.bin;
      vietqr.accountNo = payos.accountNumber;
      vietqr.accountName = payos.accountName || cfg.accountName;
      vietqr.transferContent = `MOTOVN TT${payment.ma_thanh_toan}`;
      vietqr.qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(payos.bin)}-${encodeURIComponent(payos.accountNumber)}-compact2.png?amount=${Math.round(Number(payment.so_tien))}&addInfo=${addInfo}&accountName=${accName}`;
    }

    return res.status(200).json({
      success: true,
      data: {
        ma_thanh_toan: payment.ma_thanh_toan,
        so_tien: Number(payment.so_tien),
        trang_thai: payment.trang_thai,
        vnpay_configured: cfg.vnpayConfigured,
        vnpay_url: vnpayUrl,
        payos_configured: payosCfg.configured,
        payos,
        sandbox_mode: cfg.sandboxMode,
        email_nhan: resolvedEmailNhan,
        vietqr
      }
    });
  } catch (error) {
    console.error('initGatewayPayment error:', error);
    return res.status(500).json({ success: false, message: 'Loi khoi tao cong thanh toan' });
  }
};

const getGatewayPaymentStatus = async (req, res) => {
  try {
    const paymentId = Number(req.params.id);
    if (!Number.isSafeInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({ success: false, message: 'Ma thanh toan khong hop le' });
    }

    const payment = await ThanhToan.findByPk(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Khong tim thay giao dich thanh toan' });
    }

    const allowed = await verifyPaymentOwnership(payment, req);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Khong co quyen truy cap giao dich nay' });
    }

    let payosSync = null;
    if (
      String(req.query?.sync || '') === '1' &&
      payment.trang_thai === 'cho_thanh_toan' &&
      String(payment.ma_giao_dich || '').startsWith('PAYOS-')
    ) {
      payosSync = await syncSinglePayosPayment(payment).catch((e) => ({ synced: false, reason: e.message }));
      await payment.reload();
    }

    return res.status(200).json({
      success: true,
      data: {
        ma_thanh_toan: payment.ma_thanh_toan,
        trang_thai: payment.trang_thai,
        ma_giao_dich: payment.ma_giao_dich,
        ngay_thanh_toan: payment.ngay_thanh_toan,
        payos_sync: payosSync
      }
    });
  } catch (error) {
    console.error('getGatewayPaymentStatus error:', error);
    return res.status(500).json({ success: false, message: 'Loi kiem tra trang thai thanh toan' });
  }
};

const vnpayIpn = async (req, res) => {
  try {
    const params = req.query || {};
    if (!verifyVnpaySignature(params)) {
      return res.status(200).json({ RspCode: '97', Message: 'Invalid Checksum' });
    }

    const paymentId = extractPaymentIdFromRef(params.vnp_TxnRef || params.vnp_OrderInfo || '');
    if (!paymentId) {
      return res.status(200).json({ RspCode: '01', Message: 'Order not Found' });
    }

    const payment = await ThanhToan.findByPk(paymentId);
    if (!payment) {
      return res.status(200).json({ RspCode: '01', Message: 'Order not Found' });
    }

    const vnpAmount = Math.round(Number(params.vnp_Amount || 0) / 100);
    if (vnpAmount !== Math.round(Number(payment.so_tien))) {
      return res.status(200).json({ RspCode: '04', Message: 'Invalid Amount' });
    }

    if (payment.trang_thai === 'thanh_cong') {
      return res.status(200).json({ RspCode: '02', Message: 'Order already confirmed' });
    }

    const isSuccess = params.vnp_ResponseCode === '00' && params.vnp_TransactionStatus === '00';
    const txnNo = String(params.vnp_TransactionNo || params.vnp_TxnRef || `VNPAY-${paymentId}`);

    const result = await reconcilePayment(paymentId, {
      trang_thai: isSuccess ? 'thanh_cong' : 'that_bai',
      ma_giao_dich: txnNo,
      autoReconcile: true,
      idempotent: true
    });

    if (result.status !== 200) {
      return res.status(200).json({ RspCode: '99', Message: result.message || 'Reconcile error' });
    }

    return res.status(200).json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (error) {
    console.error('vnpayIpn error:', error);
    return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
  }
};

const vnpayReturn = async (req, res) => {
  try {
    const params = req.query || {};
    const valid = verifyVnpaySignature(params);
    const paymentId = extractPaymentIdFromRef(params.vnp_TxnRef || params.vnp_OrderInfo || '');
    const isSuccess = valid && params.vnp_ResponseCode === '00' && params.vnp_TransactionStatus === '00';

    if (valid && paymentId && isSuccess) {
      const payment = await ThanhToan.findByPk(paymentId);
      const vnpAmount = Math.round(Number(params.vnp_Amount || 0) / 100);
      if (payment && vnpAmount === Math.round(Number(payment.so_tien))) {
        await reconcilePayment(paymentId, {
          trang_thai: 'thanh_cong',
          ma_giao_dich: String(params.vnp_TransactionNo || params.vnp_TxnRef || `VNPAY-${paymentId}`),
          autoReconcile: true,
          idempotent: true
        });
      }
    }

    const statusParam = isSuccess ? 'success' : 'failed';
    return res.redirect(`/?payment_status=${statusParam}&payment_id=${paymentId || ''}`);
  } catch (error) {
    console.error('vnpayReturn error:', error);
    return res.redirect('/?payment_status=failed');
  }
};

const handleWebhook = async (req, res) => {
  try {
    if (!verifyWebhookSignature(req)) {
      return res.status(401).json({ success: false, message: 'Chu ky webhook khong hop le' });
    }

    const body = req.body || {};
    const contentText = body.content || body.description || body.transferContent || body.orderInfo || '';
    const paymentId = Number(body.ma_thanh_toan) || extractPaymentIdFromRef(contentText);

    if (!paymentId) {
      return res.status(400).json({ success: false, message: 'Khong xac dinh duoc ma thanh toan trong noi dung' });
    }

    const payment = await ThanhToan.findByPk(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Khong tim thay giao dich thanh toan' });
    }

    const incomingAmount = Number(body.transferAmount ?? body.so_tien ?? body.amount ?? 0);
    if (!Number.isFinite(incomingAmount) || Math.round(incomingAmount) !== Math.round(Number(payment.so_tien))) {
      return res.status(409).json({
        success: false,
        message: `So tien doi soat khong khop (Nhan: ${incomingAmount}, Can: ${Number(payment.so_tien)})`
      });
    }

    const maGiaoDich = String(
      body.referenceCode || body.ma_giao_dich || body.transactionId || `AUTO-QR-${paymentId}-${Date.now()}`
    ).slice(0, 150);

    const status = body.status === 'failed' ? 'that_bai' : 'thanh_cong';
    const result = await reconcilePayment(paymentId, {
      trang_thai: status,
      ma_giao_dich: maGiaoDich,
      autoReconcile: true,
      idempotent: true
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    return res.status(200).json({
      success: true,
      message: result.alreadyProcessed ? 'Giao dich da duoc doi soat truoc do' : 'Doi soat thanh toan tu dong thanh cong',
      data: result.data
    });
  } catch (error) {
    console.error('handleWebhook error:', error);
    return res.status(500).json({ success: false, message: 'Loi xu ly webhook thanh toan' });
  }
};

const sandboxConfirm = async (req, res) => {
  try {
    const cfg = getGatewayConfig();
    if (!cfg.sandboxMode) {
      return res.status(403).json({ success: false, message: 'Che do Sandbox da bi tat' });
    }

    const paymentId = Number(req.body?.ma_thanh_toan);
    if (!Number.isSafeInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({ success: false, message: 'Ma thanh toan khong hop le' });
    }

    const payment = await ThanhToan.findByPk(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Khong tim thay giao dich thanh toan' });
    }

    const allowed = await verifyPaymentOwnership(payment, req);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Khong co quyen xac nhan giao dich nay' });
    }

    const rawEmail = req.body?.email_nhan;
    if (rawEmail !== undefined && rawEmail !== null && String(rawEmail).trim() !== '') {
      const validEmail = normalizeRecipientEmail(String(rawEmail));
      if (!validEmail) {
        return res.status(400).json({ success: false, message: 'Email nhan bien lai khong hop le' });
      }
      if (payment.trang_thai === 'cho_thanh_toan' && payment.email_nhan !== validEmail) {
        await payment.update({ email_nhan: validEmail });
      }
    }

    const payload = {
      ma_thanh_toan: payment.ma_thanh_toan,
      content: `MOTOVN TT${payment.ma_thanh_toan}`,
      transferAmount: Math.round(Number(payment.so_tien)),
      referenceCode: `SBX-AUTO-${payment.ma_thanh_toan}-${Date.now()}`,
      status: req.body?.status === 'failed' ? 'failed' : 'success'
    };

    const signature = signWebhookPayload(payload);
    req.body = payload;
    req.headers['x-webhook-signature'] = signature;

    return handleWebhook(req, res);
  } catch (error) {
    console.error('sandboxConfirm error:', error);
    return res.status(500).json({ success: false, message: 'Loi xac nhan sandbox gateway' });
  }
};

const payosWebhook = async (req, res) => {
  try {
    const body = req.body || {};
    if (!verifyPayosWebhookSignature(body)) {
      return res.status(401).json({ success: false, message: 'Chu ky PayOS webhook khong hop le' });
    }

    const data = body.data || {};
    const orderCode = Number(data.orderCode);
    if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
      return res.status(200).json({ success: true, message: 'PayOS webhook verified' });
    }

    let payment = await ThanhToan.findOne({
      where: { ma_giao_dich: { [Op.like]: `PAYOS-${orderCode}%` } }
    });
    if (!payment) {
      const extractedId = extractPaymentIdFromRef(data.description || '');
      if (extractedId) {
        payment = await ThanhToan.findByPk(extractedId);
      }
    }

    if (!payment) {
      // PayOS thuong gui orderCode mau (vd 123) khi xac minh Webhook URL tren dashboard
      return res.status(200).json({ success: true, message: 'PayOS webhook verified (no matching local payment)' });
    }

    const incomingAmount = Math.round(Number(data.amount || 0));
    if (incomingAmount !== Math.round(Number(payment.so_tien))) {
      return res.status(409).json({
        success: false,
        message: `So tien PayOS khong khop (Nhan: ${incomingAmount}, Can: ${Number(payment.so_tien)})`
      });
    }

    const isPaid = body.success === true || body.code === '00' || data.code === '00';
    if (!isPaid) {
      return res.status(200).json({ success: true, message: 'PayOS webhook recorded (not paid)' });
    }

    const ref = data.reference || data.paymentLinkId || '';
    const txnCode = `PAYOS-${orderCode}${ref ? `-${ref}` : ''}`.slice(0, 150);
    const result = await reconcilePayment(payment.ma_thanh_toan, {
      trang_thai: 'thanh_cong',
      ma_giao_dich: txnCode,
      autoReconcile: true,
      idempotent: true
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    return res.status(200).json({
      success: true,
      message: result.alreadyProcessed ? 'Giao dich da doi soat truoc do' : 'Doi soat PayOS webhook thanh cong',
      data: result.data
    });
  } catch (error) {
    console.error('payosWebhook error:', error);
    return res.status(500).json({ success: false, message: 'Loi xu ly PayOS webhook' });
  }
};

const payosReturn = async (req, res) => {
  try {
    const paymentId = Number(req.query?.payment_id || 0);
    const statusQuery = String(req.query?.status || '').toUpperCase();
    const cancelQuery = String(req.query?.cancel || '').toLowerCase() === 'true';

    if (Number.isSafeInteger(paymentId) && paymentId > 0) {
      const payment = await ThanhToan.findByPk(paymentId);
      if (payment) {
        if (payment.trang_thai === 'cho_thanh_toan' && String(payment.ma_giao_dich || '').startsWith('PAYOS-')) {
          await syncSinglePayosPayment(payment).catch(() => null);
          await payment.reload();
        }
        if (payment.trang_thai === 'thanh_cong') {
          return res.redirect(`/?payment_status=success&payment_id=${paymentId}`);
        }
      }
    }

    if (cancelQuery || statusQuery === 'CANCELLED') {
      return res.redirect(`/?payment_status=cancelled&payment_id=${paymentId || ''}`);
    }
    return res.redirect(`/?payment_status=pending&payment_id=${paymentId || ''}`);
  } catch (error) {
    console.error('payosReturn error:', error);
    return res.redirect('/?payment_status=failed');
  }
};

const payosCancel = async (req, res) => {
  try {
    const paymentId = Number(req.query?.payment_id || 0);
    if (Number.isSafeInteger(paymentId) && paymentId > 0) {
      const payment = await ThanhToan.findByPk(paymentId);
      if (payment && payment.trang_thai === 'cho_thanh_toan' && String(payment.ma_giao_dich || '').startsWith('PAYOS-')) {
        await syncSinglePayosPayment(payment).catch(() => null);
      }
    }
    return res.redirect(`/?payment_status=cancelled&payment_id=${paymentId || ''}`);
  } catch (error) {
    console.error('payosCancel error:', error);
    return res.redirect('/?payment_status=cancelled');
  }
};

const triggerPayosReconcile = async (req, res) => {
  try {
    const summary = await sweepPayosPendingPayments();
    return res.status(200).json({
      success: true,
      message: summary.skipped ? summary.reason : 'Da doi soat cac giao dich PayOS cho thanh toan',
      data: summary
    });
  } catch (error) {
    console.error('triggerPayosReconcile error:', error);
    return res.status(500).json({ success: false, message: 'Loi doi soat PayOS' });
  }
};

module.exports = {
  initGatewayPayment,
  getGatewayPaymentStatus,
  vnpayIpn,
  vnpayReturn,
  handleWebhook,
  sandboxConfirm,
  payosWebhook,
  payosReturn,
  payosCancel,
  triggerPayosReconcile
};
