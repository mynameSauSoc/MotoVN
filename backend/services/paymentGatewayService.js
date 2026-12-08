'use strict';

const crypto = require('crypto');
const querystring = require('querystring');

function getGatewayConfig() {
  const port = Number(process.env.PORT || 3002);
  const baseUrl = (process.env.APP_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');
  const vnpTmnCode = String(process.env.VNPAY_TMN_CODE || '').trim();
  const vnpHashSecret = String(process.env.VNPAY_HASH_SECRET || '').trim();
  const vnpUrl = String(process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html').trim();
  const vnpReturnUrl = String(process.env.VNPAY_RETURN_URL || `${baseUrl}/api/thanh-toan/gateway/vnpay-return`).trim();

  const bankId = String(process.env.VIETQR_BANK_ID || 'MB').trim();
  const accountNo = String(process.env.VIETQR_ACCOUNT_NO || '098765432100').trim();
  const accountName = String(process.env.VIETQR_ACCOUNT_NAME || 'CONG TY MOTOVN SHOWROOM').trim();
  const webhookSecret = String(
    process.env.PAYMENT_WEBHOOK_SECRET || process.env.JWT_SECRET || 'motovn_local_webhook_secret_key'
  ).trim();

  const sandboxMode = String(process.env.PAYMENT_SANDBOX_MODE || 'true').toLowerCase() !== 'false';
  const vnpayConfigured = Boolean(vnpTmnCode && vnpHashSecret);

  return {
    baseUrl,
    vnpTmnCode,
    vnpHashSecret,
    vnpUrl,
    vnpReturnUrl,
    vnpayConfigured,
    bankId,
    accountNo,
    accountName,
    webhookSecret,
    sandboxMode
  };
}

function formatVnpDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return (
    vn.getUTCFullYear() +
    pad(vn.getUTCMonth() + 1) +
    pad(vn.getUTCDate()) +
    pad(vn.getUTCHours()) +
    pad(vn.getUTCMinutes()) +
    pad(vn.getUTCSeconds())
  );
}

function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    sorted[key] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
  }
  return sorted;
}

function buildVnpayPaymentUrl({ paymentId, amount, orderInfo, ipAddr = '127.0.0.1' }) {
  const cfg = getGatewayConfig();
  if (!cfg.vnpayConfigured) {
    return null;
  }

  const txnRef = `TT${paymentId}T${Date.now()}`;
  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: cfg.vnpTmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo || `Thanh toan don hang MotoVN TT${paymentId}`,
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(Number(amount) * 100),
    vnp_ReturnUrl: cfg.vnpReturnUrl,
    vnp_IpAddr: ipAddr === '::1' ? '127.0.0.1' : ipAddr,
    vnp_CreateDate: formatVnpDate(new Date())
  };

  const sortedParams = sortObject(vnpParams);
  const signData = querystring.stringify(sortedParams, { encode: false });
  const hmac = crypto.createHmac('sha512', cfg.vnpHashSecret);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  sortedParams.vnp_SecureHash = signed;
  return `${cfg.vnpUrl}?${querystring.stringify(sortedParams, { encode: false })}`;
}

function verifyVnpaySignature(queryParams = {}) {
  const cfg = getGatewayConfig();
  if (!cfg.vnpayConfigured) return false;

  const cloned = { ...queryParams };
  const secureHash = String(cloned.vnp_SecureHash || '');
  delete cloned.vnp_SecureHash;
  delete cloned.vnp_SecureHashType;

  if (!secureHash) return false;

  const sortedParams = sortObject(cloned);
  const signData = querystring.stringify(sortedParams, { encode: false });
  const hmac = crypto.createHmac('sha512', cfg.vnpHashSecret);
  const expected = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  return secureHash.toLowerCase() === expected.toLowerCase();
}

function buildVietQrInfo({ paymentId, amount }) {
  const cfg = getGatewayConfig();
  const transferContent = `MOTOVN TT${paymentId}`;
  const encodedContent = encodeURIComponent(transferContent);
  const encodedName = encodeURIComponent(cfg.accountName);
  const roundedAmount = Math.round(Number(amount || 0));

  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(cfg.bankId)}-${encodeURIComponent(cfg.accountNo)}-compact2.png?amount=${roundedAmount}&addInfo=${encodedContent}&accountName=${encodedName}`;

  return {
    bankId: cfg.bankId,
    accountNo: cfg.accountNo,
    accountName: cfg.accountName,
    amount: roundedAmount,
    transferContent,
    qrUrl
  };
}

function signWebhookPayload(payload) {
  const cfg = getGatewayConfig();
  const canonical = JSON.stringify(payload);
  return crypto.createHmac('sha256', cfg.webhookSecret).update(canonical).digest('hex');
}

function verifyWebhookSignature(req) {
  const cfg = getGatewayConfig();
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ') || authHeader.startsWith('Apikey ')) {
    const token = authHeader.split(' ')[1] || '';
    if (token && token === cfg.webhookSecret) return true;
  }

  const sig = String(req.headers['x-webhook-signature'] || '');
  if (!sig) return false;

  const expected = signWebhookPayload(req.body || {});
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function extractPaymentIdFromRef(text = '') {
  const match = String(text).match(/(?:MOTOVN\s*)?TT[-_ ]?(\d+)/i);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

module.exports = {
  getGatewayConfig,
  buildVnpayPaymentUrl,
  verifyVnpaySignature,
  buildVietQrInfo,
  signWebhookPayload,
  verifyWebhookSignature,
  extractPaymentIdFromRef
};
