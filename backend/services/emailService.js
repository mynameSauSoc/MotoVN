'use strict';

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { CaiDat } = require('../models');

const MAIL_DIR = path.resolve(__dirname, '../mailoutput');
const HISTORY_FILE = path.join(MAIL_DIR, 'history.json');

let etherealAccountPromise = null;

function ensureMailDir() {
  if (!fs.existsSync(MAIL_DIR)) {
    fs.mkdirSync(MAIL_DIR, { recursive: true });
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVnd(amount) {
  const num = Number(amount || 0);
  return num.toLocaleString('vi-VN') + ' ₫';
}

async function getBrandConfig() {
  try {
    const rows = await CaiDat.findAll();
    const map = {};
    for (const r of rows) map[r.khoa] = r.gia_tri;
    return {
      brandName: map.ten_thuong_hieu || 'MotoVN',
      accent: map.mau_chu_dao || '#E11D48',
      hotline: map.hotline || '1900 6868',
      email: map.email_lien_he || 'cskh@motovn.vn',
      address: map.dia_chi_tru_so || 'Số 68 Phố Huế, Hai Bà Trưng, Hà Nội'
    };
  } catch {
    return {
      brandName: 'MotoVN',
      accent: '#E11D48',
      hotline: '1900 6868',
      email: 'cskh@motovn.vn',
      address: 'Số 68 Phố Huế, Hai Bà Trưng, Hà Nội'
    };
  }
}

function buildEmailHtml({ brand, title, badge, customerName, customerEmail, intro, items = [], summaryRows = [], nextSteps = [] }) {
  const itemRowsHtml = items.map((it) => `
    <tr>
      <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
        <div style="font-weight:700;color:#0f172a;font-size:15px;">${escapeHtml(it.ten_xe)}</div>
        <div style="color:#64748b;font-size:12px;margin-top:4px;">
          Mã giao dịch/đơn: <strong>#${escapeHtml(it.ref_code)}</strong>
          ${it.so_khung ? ` • Số khung: <strong style="color:#0f172a;">${escapeHtml(it.so_khung)}</strong>` : ''}
        </div>
        ${it.cua_hang ? `<div style="color:#64748b;font-size:12px;margin-top:2px;">Nhận tại: ${escapeHtml(it.cua_hang)}</div>` : ''}
        <div style="display:inline-block;margin-top:6px;padding:3px 8px;border-radius:999px;background:#f1f5f9;color:#334155;font-size:11px;font-weight:600;">
          ${escapeHtml(it.hinh_thuc_label)}
        </div>
      </td>
      <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;text-align:right;vertical-align:top;white-space:nowrap;">
        <div style="font-weight:700;color:#0f172a;font-size:15px;">${formatVnd(it.so_tien_can_thanh_toan)}</div>
        ${it.gia_niem_yet ? `<div style="color:#64748b;font-size:12px;margin-top:4px;">Giá xe: ${formatVnd(it.gia_niem_yet)}</div>` : ''}
      </td>
    </tr>
  `).join('');

  const summaryHtml = summaryRows.map((row) => `
    <tr>
      <td style="padding:6px 0;color:${row.highlight ? '#0f172a' : '#475569'};font-size:${row.highlight ? '15px' : '13px'};font-weight:${row.highlight ? '700' : '500'};">
        ${escapeHtml(row.label)}
      </td>
      <td style="padding:6px 0;text-align:right;color:${row.highlight ? brand.accent : '#0f172a'};font-size:${row.highlight ? '17px' : '13px'};font-weight:700;">
        ${escapeHtml(row.value)}
      </td>
    </tr>
  `).join('');

  const stepsHtml = nextSteps.length
    ? `<div style="margin-top:24px;padding:16px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
         <div style="font-weight:700;color:#0f172a;font-size:14px;margin-bottom:8px;">Các bước tiếp theo</div>
         <ul style="margin:0;padding-left:18px;color:#475569;font-size:13px;line-height:1.6;">
           ${nextSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
         </ul>
       </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:#090d16;padding:24px 28px;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.12);color:#f8fafc;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
                      ${escapeHtml(badge || 'XÁC NHẬN GIAO DỊCH')}
                    </span>
                    <h1 style="margin:10px 0 0;color:#ffffff;font-size:22px;line-height:1.3;">${escapeHtml(brand.brandName)} — ${escapeHtml(title)}</h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">Xin chào <strong>${escapeHtml(customerName || 'Quý khách')}</strong>,</p>
              <p style="margin:0 0 20px;color:#475569;font-size:14px;line-height:1.6;">${escapeHtml(intro)}</p>
              ${items.length ? `
              <table width="100%" cellspacing="0" cellpadding="0" style="border-top:2px solid #0f172a;margin-bottom:20px;">
                <thead>
                  <tr>
                    <th align="left" style="padding:10px 12px;font-size:12px;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0;">Thông tin xe & Hình thức</th>
                    <th align="right" style="padding:10px 12px;font-size:12px;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0;">Thanh toán</th>
                  </tr>
                </thead>
                <tbody>${itemRowsHtml}</tbody>
              </table>` : ''}
              ${summaryRows.length ? `
              <table width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border-radius:12px;padding:16px;border:1px solid #e2e8f0;">
                ${summaryHtml}
              </table>` : ''}
              ${stepsHtml}
              <p style="margin:24px 0 0;color:#64748b;font-size:12px;line-height:1.6;">
                Email được gửi tới: <strong>${escapeHtml(customerEmail)}</strong><br/>
                Mọi thắc mắc xin liên hệ Hotline <strong>${escapeHtml(brand.hotline)}</strong> hoặc Email <strong>${escapeHtml(brand.email)}</strong>.<br/>
                Địa chỉ trụ sở: ${escapeHtml(brand.address)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#0f172a;padding:16px 28px;text-align:center;color:#94a3b8;font-size:12px;">
              © ${new Date().getFullYear()} ${escapeHtml(brand.brandName)}. Hệ thống xe máy chính hãng đã kiểm định.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function getTransporter() {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();

  if (smtpUser && smtpPass) {
    return {
      mode: 'smtp',
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 587),
        secure: String(process.env.SMTP_SECURE || 'false') === 'true',
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 8000,
        greetingTimeout: 8000
      })
    };
  }

  if (!etherealAccountPromise) {
    etherealAccountPromise = Promise.race([
      nodemailer.createTestAccount(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Ethereal timeout')), 2500))
    ]).catch((err) => {
      etherealAccountPromise = null;
      throw err;
    });
  }

  const testAccount = await etherealAccountPromise;
  return {
    mode: 'ethereal',
    transporter: nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
      connectionTimeout: 3000,
      greetingTimeout: 3000
    })
  };
}

function appendHistory(entry) {
  ensureMailDir();
  let list = [];
  if (fs.existsSync(HISTORY_FILE)) {
    try {
      list = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }
  }
  list.unshift(entry);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(list.slice(0, 100), null, 2), 'utf8');
}

function readHistory(limit = 50, filterEmail = null) {
  ensureMailDir();
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    let list = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    if (!Array.isArray(list)) return [];
    if (filterEmail) {
      list = list.filter((e) => String(e.to || '').toLowerCase() === String(filterEmail).toLowerCase());
    }
    return list.slice(0, limit);
  } catch {
    return [];
  }
}

function normalizeRecipientEmail(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

async function resolveTransactionEmail({ payment = null, order = null, deposit = null, account = null }) {
  const direct =
    normalizeRecipientEmail(payment?.email_nhan) ||
    normalizeRecipientEmail(order?.email_nhan) ||
    normalizeRecipientEmail(deposit?.email_nhan);
  if (direct) return direct;

  if (order?.ma_dat_coc) {
    const { DatCoc } = require('../models');
    const linked = await DatCoc.findByPk(order.ma_dat_coc, { attributes: ['email_nhan'] }).catch(() => null);
    const linkedEmail = normalizeRecipientEmail(linked?.email_nhan);
    if (linkedEmail) return linkedEmail;
  }

  return normalizeRecipientEmail(account?.email) || '';
}

function isNonRoutableDomain(email) {
  const domain = String(email || '').trim().split('@')[1] || '';
  return /\.(local|test|invalid|example|localhost)$/i.test(domain) || !domain.includes('.');
}

async function deliverEmail({ brand, to, subject, html }) {
  if (isNonRoutableDomain(to)) {
    return {
      mode: 'local_file',
      previewUrl: null,
      messageId: null,
      smtpError: 'Bo qua gui SMTP ra ngoai cho mien test/noi bo'
    };
  }
  const { mode: txMode, transporter } = await getTransporter();
  const fromAddr = process.env.MAIL_FROM || `${brand.brandName} <no-reply@motovn.local>`;
  const info = await Promise.race([
    transporter.sendMail({
      from: fromAddr,
      to,
      subject,
      html
    }),
    new Promise((_, reject) => setTimeout(() => reject(new Error('SendMail timeout')), 10000))
  ]);
  return {
    mode: txMode,
    previewUrl: txMode === 'ethereal' ? nodemailer.getTestMessageUrl(info) || null : null,
    messageId: info.messageId || null,
    smtpError: null
  };
}

async function sendOrderEmail({ to, subject, title, badge, customerName, intro, items = [], summaryRows = [], nextSteps = [], userId = null }) {
  ensureMailDir();
  const brand = await getBrandConfig();
  const html = buildEmailHtml({
    brand,
    title: title || subject,
    badge,
    customerName,
    customerEmail: to,
    intro,
    items,
    summaryRows,
    nextSteps
  });

  const filename = `mail-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}.html`;
  const filePath = path.join(MAIL_DIR, filename);
  fs.writeFileSync(filePath, html, 'utf8');
  const localPreviewUrl = `/api/email/preview/${filename}`;

  let mode = 'local_file';
  let previewUrl = null;
  let messageId = null;
  let smtpError = null;

  try {
    const res = await deliverEmail({
      brand,
      to,
      subject: `[${brand.brandName}] ${subject}`,
      html
    });
    mode = res.mode;
    previewUrl = res.previewUrl;
    messageId = res.messageId;
    smtpError = res.smtpError;
  } catch (err) {
    smtpError = err.message;
  }

  const record = {
    id: filename.replace('.html', ''),
    filename,
    user_id: userId,
    to,
    subject: `[${brand.brandName}] ${subject}`,
    mode,
    sent: true,
    preview_url: previewUrl,
    local_preview_url: localPreviewUrl,
    message_id: messageId,
    smtp_note: smtpError,
    created_at: new Date().toISOString()
  };

  appendHistory(record);
  return record;
}

async function sendOtpEmail({ to, customerName, otp, expiresMinutes = 10, userId = null }) {
  ensureMailDir();
  const brand = await getBrandConfig();
  const buildOtpBody = (otpDisplay) => buildEmailHtml({
    brand,
    title: 'Mã OTP đặt lại mật khẩu',
    badge: 'BẢO MẬT TÀI KHOẢN',
    customerName,
    customerEmail: to,
    intro: `Bạn vừa yêu cầu đặt lại mật khẩu tại ${brand.brandName}. Mã xác thực OTP của bạn là: ${otpDisplay} (hiệu lực trong ${expiresMinutes} phút).`,
    summaryRows: [
      { label: 'Mã xác thực OTP', value: String(otpDisplay), highlight: true },
      { label: 'Thời hạn sử dụng', value: `${expiresMinutes} phút` },
      { label: 'Tài khoản nhận', value: to }
    ],
    nextSteps: [
      'Nhập chính xác mã OTP gồm 6 chữ số vào màn hình Đặt lại mật khẩu.',
      'Không chia sẻ mã OTP này cho bất kỳ ai, kể cả nhân viên cửa hàng.',
      'Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email và đổi mật khẩu ngay nếu nghi ngờ.'
    ]
  });

  const htmlToSend = buildOtpBody(otp);
  const htmlMasked = buildOtpBody('******');

  const filename = `mail-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}.html`;
  const filePath = path.join(MAIL_DIR, filename);
  fs.writeFileSync(filePath, htmlMasked, 'utf8');
  const localPreviewUrl = `/api/email/preview/${filename}`;

  let mode = 'local_file';
  let previewUrl = null;
  let messageId = null;
  let smtpError = null;

  try {
    const res = await deliverEmail({
      brand,
      to,
      subject: `[${brand.brandName}] Mã OTP đặt lại mật khẩu`,
      html: htmlToSend
    });
    mode = res.mode;
    previewUrl = res.previewUrl;
    messageId = res.messageId;
    smtpError = res.smtpError;
  } catch (err) {
    smtpError = err.message;
  }

  const record = {
    id: filename.replace('.html', ''),
    type: 'otp_reset',
    filename,
    user_id: userId,
    to,
    subject: `[${brand.brandName}] Mã OTP đặt lại mật khẩu`,
    mode,
    sent: mode !== 'local_file',
    preview_url: previewUrl,
    local_preview_url: localPreviewUrl,
    message_id: messageId,
    smtp_note: smtpError,
    created_at: new Date().toISOString()
  };

  appendHistory(record);
  return record;
}

module.exports = {
  sendOrderEmail,
  sendOtpEmail,
  readHistory,
  normalizeRecipientEmail,
  resolveTransactionEmail,
  MAIL_DIR
};
