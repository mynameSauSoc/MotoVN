'use strict';

const crypto = require('crypto');
const { Op } = require('sequelize');
const { ThanhToan } = require('../models');
const { reconcilePayment } = require('./paymentReconcileService');

let isPayosReconciling = false;
let payosCronTimer = null;

function getPayosConfig() {
  const port = Number(process.env.PORT || 3002);
  const appBaseUrl = (process.env.APP_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');
  const baseUrl = (process.env.PAYOS_BASE_URL || 'https://api-merchant.payos.vn').replace(/\/+$/, '');
  const clientId = String(process.env.PAYOS_CLIENT_ID || '').trim();
  const apiKey = String(process.env.PAYOS_API_KEY || '').trim();
  const checksumKey = String(process.env.PAYOS_CHECKSUM_KEY || '').trim();
  const returnUrl = String(process.env.PAYOS_RETURN_URL || `${appBaseUrl}/api/thanh-toan/gateway/payos-return`).trim();
  const cancelUrl = String(process.env.PAYOS_CANCEL_URL || `${appBaseUrl}/api/thanh-toan/gateway/payos-cancel`).trim();
  const configured = Boolean(clientId && apiKey && checksumKey);
  const duplicateKeyWarning = Boolean(clientId && apiKey && clientId === apiKey);

  return {
    appBaseUrl,
    baseUrl,
    clientId,
    apiKey,
    checksumKey,
    returnUrl,
    cancelUrl,
    configured,
    duplicateKeyWarning
  };
}

function sortDataObjByKey(obj) {
  const sorted = {};
  Object.keys(obj || {})
    .sort()
    .forEach((key) => {
      sorted[key] = obj[key];
    });
  return sorted;
}

function convertObjToQueryStr(obj) {
  const sorted = sortDataObjByKey(obj);
  return Object.keys(sorted)
    .map((key) => {
      let value = sorted[key];
      if (value === null || value === undefined || value === 'undefined' || value === 'null') {
        value = '';
      } else if (Array.isArray(value)) {
        value = JSON.stringify(value.map((el) => (el && typeof el === 'object' ? sortDataObjByKey(el) : el)));
      } else if (typeof value === 'object') {
        value = JSON.stringify(sortDataObjByKey(value));
      }
      return `${key}=${value}`;
    })
    .join('&');
}

function signPayosCreateRequest({ amount, cancelUrl, description, orderCode, returnUrl }, checksumKey) {
  const raw = `amount=${amount}&cancelUrl=${cancelUrl}&description=${description}&orderCode=${orderCode}&returnUrl=${returnUrl}`;
  return crypto.createHmac('sha256', checksumKey).update(raw).digest('hex');
}

function verifyPayosWebhookSignature(payload) {
  const cfg = getPayosConfig();
  if (!cfg.checksumKey || !payload || !payload.data || typeof payload.signature !== 'string') {
    return false;
  }
  const queryStr = convertObjToQueryStr(payload.data);
  const expected = crypto.createHmac('sha256', cfg.checksumKey).update(queryStr).digest('hex');
  try {
    const a = Buffer.from(payload.signature.trim().toLowerCase(), 'hex');
    const b = Buffer.from(expected.toLowerCase(), 'hex');
    return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function extractPayosOrderCode(maGiaoDich) {
  const match = String(maGiaoDich || '').match(/^PAYOS-(\d+)/i);
  if (!match) return null;
  const code = Number(match[1]);
  return Number.isSafeInteger(code) && code > 0 ? code : null;
}

function generatePayosOrderCode(paymentId) {
  const suffix = String(Date.now()).slice(-7);
  const rnd = String(Math.floor(10 + Math.random() * 90));
  return Number(`${paymentId}${suffix}${rnd}`);
}

async function callPayosApi(endpoint, options = {}) {
  const cfg = getPayosConfig();
  if (!cfg.configured) {
    throw new Error('PayOS chua duoc cau hinh trong .env');
  }
  const res = await fetch(`${cfg.baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      'x-client-id': cfg.clientId,
      'x-api-key': cfg.apiKey,
      'Content-Type': 'application/json'
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(10000)
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    throw new Error(`PayOS HTTP ${res.status}`);
  }
  return json;
}

async function getPayosPaymentInfo(orderCode) {
  const json = await callPayosApi(`/v2/payment-requests/${encodeURIComponent(orderCode)}`, { method: 'GET' });
  if (json.code !== '00' || !json.data) {
    return {
      ok: false,
      code: json.code,
      desc: json.desc || 'Khong lay duoc thong tin PayOS',
      data: null
    };
  }
  return {
    ok: true,
    code: json.code,
    desc: json.desc,
    data: json.data
  };
}

async function createPayosPaymentLink({ paymentId, amount, description }) {
  const cfg = getPayosConfig();
  if (!cfg.configured) {
    return { ok: false, configured: false, reason: 'PayOS chua duoc cau hinh' };
  }

  const cleanAmount = Math.round(Number(amount));
  if (!Number.isSafeInteger(cleanAmount) || cleanAmount <= 0) {
    return { ok: false, configured: true, reason: 'So tien khong hop le' };
  }

  // PayOS gioi han mo ta toi da 25 ky tu cho chuyen khoan lien ngan hang
  const safeDesc = String(description || `MOTOVN TT${paymentId}`)
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .slice(0, 25) || `MOTOVN TT${paymentId}`;

  const orderCode = generatePayosOrderCode(paymentId);
  const sepR = cfg.returnUrl.includes('?') ? '&' : '?';
  const sepC = cfg.cancelUrl.includes('?') ? '&' : '?';
  const returnUrl = `${cfg.returnUrl}${sepR}payment_id=${paymentId}&order_code=${orderCode}`;
  const cancelUrl = `${cfg.cancelUrl}${sepC}payment_id=${paymentId}&order_code=${orderCode}`;

  const signature = signPayosCreateRequest(
    { amount: cleanAmount, cancelUrl, description: safeDesc, orderCode, returnUrl },
    cfg.checksumKey
  );

  const payload = {
    orderCode,
    amount: cleanAmount,
    description: safeDesc,
    returnUrl,
    cancelUrl,
    expiredAt: Math.floor(Date.now() / 1000) + 15 * 60,
    signature
  };

  try {
    const json = await callPayosApi('/v2/payment-requests', { method: 'POST', body: payload });
    if (json.code !== '00' || !json.data) {
      return {
        ok: false,
        configured: true,
        code: json.code,
        reason: json.desc || 'PayOS tu choi tao link thanh toan'
      };
    }
    return {
      ok: true,
      configured: true,
      orderCode,
      checkoutUrl: json.data.checkoutUrl,
      qrCode: json.data.qrCode,
      paymentLinkId: json.data.paymentLinkId,
      accountNumber: json.data.accountNumber,
      accountName: json.data.accountName,
      bin: json.data.bin,
      status: json.data.status
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      reason: err.message
    };
  }
}

async function syncSinglePayosPayment(payment) {
  if (!payment || payment.trang_thai !== 'cho_thanh_toan') {
    return { synced: false, status: payment?.trang_thai || 'unknown' };
  }
  const orderCode = extractPayosOrderCode(payment.ma_giao_dich);
  if (!orderCode) {
    return { synced: false, reason: 'Khong co ma PayOS orderCode' };
  }

  const info = await getPayosPaymentInfo(orderCode);
  if (!info.ok || !info.data) {
    return { synced: false, payos_code: info.code, reason: info.desc };
  }

  const data = info.data;
  const expectedAmount = Math.round(Number(payment.so_tien));
  const paidAmount = Math.round(Number(data.amountPaid || 0));

  if (data.status === 'PAID' && paidAmount >= expectedAmount) {
    const ref = data.transactions?.[0]?.reference || '';
    const txnCode = `PAYOS-${orderCode}${ref ? `-${ref}` : ''}`.slice(0, 150);
    const res = await reconcilePayment(payment.ma_thanh_toan, {
      trang_thai: 'thanh_cong',
      ma_giao_dich: txnCode,
      autoReconcile: true,
      idempotent: true
    });
    return {
      synced: res.status === 200,
      reconciled: res.status === 200 && !res.alreadyProcessed,
      status: 'thanh_cong',
      payos_status: data.status,
      ma_giao_dich: txnCode
    };
  }

  if (data.status === 'CANCELLED' || data.status === 'EXPIRED') {
    await ThanhToan.update(
      { ma_giao_dich: null },
      { where: { ma_thanh_toan: payment.ma_thanh_toan, trang_thai: 'cho_thanh_toan' } }
    );
    return {
      synced: true,
      reconciled: false,
      status: 'cho_thanh_toan',
      payos_status: data.status
    };
  }

  return {
    synced: true,
    reconciled: false,
    status: 'cho_thanh_toan',
    payos_status: data.status
  };
}

async function sweepPayosPendingPayments() {
  const cfg = getPayosConfig();
  if (!cfg.configured) {
    return { skipped: true, reason: 'PayOS chua cau hinh', checked: 0, confirmed: 0, released: 0, errors: 0 };
  }
  if (isPayosReconciling) {
    return { skipped: true, reason: 'Dang chay doi soat PayOS', checked: 0, confirmed: 0, released: 0, errors: 0 };
  }

  isPayosReconciling = true;
  const summary = { skipped: false, checked: 0, confirmed: 0, released: 0, errors: 0, details: [] };
  try {
    const pendingList = await ThanhToan.findAll({
      where: {
        trang_thai: 'cho_thanh_toan',
        ma_giao_dich: { [Op.like]: 'PAYOS-%' }
      },
      order: [['ma_thanh_toan', 'ASC']],
      limit: 50
    });

    for (const payment of pendingList) {
      summary.checked += 1;
      try {
        const res = await syncSinglePayosPayment(payment);
        if (res.reconciled) {
          summary.confirmed += 1;
          summary.details.push({ ma_thanh_toan: payment.ma_thanh_toan, status: 'thanh_cong' });
        } else if (res.payos_status === 'CANCELLED' || res.payos_status === 'EXPIRED') {
          summary.released += 1;
        }
      } catch (err) {
        summary.errors += 1;
        summary.details.push({ ma_thanh_toan: payment.ma_thanh_toan, error: err.message });
      }
    }
  } finally {
    isPayosReconciling = false;
  }

  return summary;
}

function startPayosReconcileCron() {
  if (payosCronTimer) return payosCronTimer;
  const cfg = getPayosConfig();
  if (!cfg.configured) return null;

  const intervalMs = Math.max(15000, Number(process.env.PAYOS_RECONCILE_INTERVAL_MS || 60000));
  payosCronTimer = setInterval(() => {
    sweepPayosPendingPayments().catch((err) => {
      console.error('PayOS reconcile cron error:', err.message);
    });
  }, intervalMs);

  if (typeof payosCronTimer.unref === 'function') {
    payosCronTimer.unref();
  }
  return payosCronTimer;
}

module.exports = {
  getPayosConfig,
  convertObjToQueryStr,
  signPayosCreateRequest,
  verifyPayosWebhookSignature,
  extractPayosOrderCode,
  generatePayosOrderCode,
  getPayosPaymentInfo,
  createPayosPaymentLink,
  syncSinglePayosPayment,
  sweepPayosPendingPayments,
  startPayosReconcileCron
};
