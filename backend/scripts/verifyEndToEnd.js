'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { sequelize } = require('../models');

const BASE = 'http://127.0.0.1:3002';

async function req(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { status: res.status, json };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  console.log('=== E2E API VERIFICATION START ===');

  // 1. Public endpoints
  const health = await req('/api/health');
  assert(health.status === 200 && health.json.success, 'Health check failed');

  const settings = await req('/api/cai-dat');
  assert(settings.status === 200 && settings.json.data.ten_thuong_hieu, 'Settings GET failed');

  const bikes = await req('/api/xe-may');
  assert(bikes.status === 200 && bikes.json.data.length >= 10, 'Catalog GET failed');
  const firstBike = bikes.json.data[0];
  const secondBike = bikes.json.data[1];

  const compare = await req(`/api/xe-may/so-sanh?ids=${firstBike.ma_xe},${secondBike.ma_xe}`);
  assert(compare.status === 200 && compare.json.data.length === 2, 'Compare GET failed');

  // 2. Admin login & CRUD round-trip
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@gmail.com', mat_khau: 'Admin@12345' }
  });
  assert(adminLogin.status === 200 && adminLogin.json.token, 'Admin login failed');
  const adminToken = adminLogin.json.token;

  const brandCreate = await req('/api/hang-xe', {
    method: 'POST',
    token: adminToken,
    body: { ten_hang: 'E2E Test Brand', quoc_gia: 'VN' }
  });
  assert(brandCreate.status === 201, 'Brand create failed');
  const brandId = brandCreate.json.data.ma_hang;

  const lineCreate = await req('/api/dong-xe', {
    method: 'POST',
    token: adminToken,
    body: { ma_hang: brandId, ten_dong: 'E2E Test Line', phan_khuc: 'Xe tay ga' }
  });
  assert(lineCreate.status === 201, 'Line create failed');
  const lineId = lineCreate.json.data.ma_dong;

  const bikeCreate = await req('/api/xe-may', {
    method: 'POST',
    token: adminToken,
    body: { ma_dong: lineId, ten_phien_ban: 'E2E Test Bike 2026', loai_xe: 'xe_xang', gia_niem_yet: 45000000 }
  });
  assert(bikeCreate.status === 201, 'Bike create failed');
  const testBikeId = bikeCreate.json.data.ma_xe;

  const bikeUpdate = await req(`/api/xe-may/${testBikeId}`, {
    method: 'PUT',
    token: adminToken,
    body: { gia_niem_yet: 46000000, trang_thai: 'tam_an' }
  });
  assert(bikeUpdate.status === 200, 'Bike update failed');

  const unitCreate = await req('/api/xe-cu-the', {
    method: 'POST',
    token: adminToken,
    body: { ma_xe: testBikeId, ma_cua_hang: 1, ghi_chu: 'E2E unit' }
  });
  assert(unitCreate.status === 201, 'Unit create failed');
  const unitId = unitCreate.json.data.ma_xe_cu_the;

  // Cleanup CRUD entities in reverse dependency order
  assert((await req(`/api/xe-cu-the/${unitId}`, { method: 'DELETE', token: adminToken })).status === 200, 'Unit delete failed');
  assert((await req(`/api/xe-may/${testBikeId}`, { method: 'DELETE', token: adminToken })).status === 200, 'Bike delete failed');
  assert((await req(`/api/dong-xe/${lineId}`, { method: 'DELETE', token: adminToken })).status === 200, 'Line delete failed');
  assert((await req(`/api/hang-xe/${brandId}`, { method: 'DELETE', token: adminToken })).status === 200, 'Brand delete failed');
  console.log('PASS - Admin CRUD round-trip (Brand -> Line -> Bike -> Unit -> Delete)');

  // 3. Customer Register + Login + Checkout Cart (10% deposit + 20% installment) + Email preview
  const tempEmail = `e2e.${Date.now()}@motovn.local`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: { ho_ten: 'E2E Customer', email: tempEmail, mat_khau: 'TestPass123', so_dien_thoai: '0909999888' }
  });
  assert(reg.status === 201, 'Customer register failed');

  const custLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: tempEmail, mat_khau: 'TestPass123' }
  });
  assert(custLogin.status === 200 && custLogin.json.token, 'Customer login failed');
  const custToken = custLogin.json.token;
  const custId = custLogin.json.data.ma_tai_khoan;

  const checkout = await req('/api/thanh-toan/chot-gio-hang', {
    method: 'POST',
    token: custToken,
    body: {
      items: [
        { ma_xe: firstBike.ma_xe, ma_cua_hang: 1, mode: 'dat_coc' },
        { ma_xe: secondBike.ma_xe, ma_cua_hang: 1, mode: 'tra_gop', ty_le_tra_truoc: 20, tong_so_ky: 12 }
      ],
      phuong_thuc: 'chuyen_khoan',
      dia_chi_nhan_xe: '68 Phố Huế, Hà Nội',
      email_nhan: tempEmail
    }
  });
  assert(checkout.status === 201 && checkout.json.data.items.length === 2, 'Cart checkout failed: ' + JSON.stringify(checkout.json));
  assert(checkout.json.data.email && checkout.json.data.email.local_preview_url, 'Email preview URL missing');

  const emailPreviewRes = await fetch(`${BASE}${checkout.json.data.email.local_preview_url}`);
  assert(emailPreviewRes.status === 200, 'Email HTML preview fetch failed');
  const emailHtml = await emailPreviewRes.text();
  assert(emailHtml.includes(firstBike.ten_phien_ban) && emailHtml.includes(secondBike.ten_phien_ban), 'Email HTML missing bike titles');
  console.log('PASS - Cart Checkout (Deposit + 20% Installment) & Email Preview');

  const depItem = checkout.json.data.items.find(i => i.mode === 'dat_coc');
  const instItem = checkout.json.data.items.find(i => i.mode === 'tra_gop');

  // 4. Admin approves deposit payment + down payment, creates & signs installment contract, completes order
  const appDepPay = await req(`/api/thanh-toan/${depItem.ma_thanh_toan}/trang-thai`, {
    method: 'PATCH',
    token: adminToken,
    body: { trang_thai: 'thanh_cong', ma_giao_dich: `E2E_DEP_${Date.now()}` }
  });
  assert(appDepPay.status === 200, 'Approve deposit payment failed: ' + JSON.stringify(appDepPay.json));

  const appDownPay = await req(`/api/thanh-toan/${instItem.ma_thanh_toan}/trang-thai`, {
    method: 'PATCH',
    token: adminToken,
    body: { trang_thai: 'thanh_cong', ma_giao_dich: `E2E_DOWN_${Date.now()}` }
  });
  assert(appDownPay.status === 200, 'Approve down payment failed: ' + JSON.stringify(appDownPay.json));

  const createContract = await req('/api/hop-dong-tra-gop', {
    method: 'POST',
    token: adminToken,
    body: { ma_don_hang: instItem.ma_don_hang }
  });
  assert(createContract.status === 201, 'Create installment contract failed: ' + JSON.stringify(createContract.json));
  const contractId = createContract.json.data.contract.ma_hop_dong;

  const signContract = await req(`/api/hop-dong-tra-gop/${contractId}/ky`, {
    method: 'PATCH',
    token: adminToken,
    body: {}
  });
  assert(signContract.status === 200, 'Sign installment contract failed: ' + JSON.stringify(signContract.json));

  for (const nextSt of ['da_xac_nhan', 'dang_xu_ly', 'hoan_thanh']) {
    const step = await req(`/api/don-hang/${instItem.ma_don_hang}/trang-thai`, {
      method: 'PATCH',
      token: adminToken,
      body: { trang_thai: nextSt }
    });
    assert(step.status === 200, `Order transition to ${nextSt} failed: ${JSON.stringify(step.json)}`);
  }
  console.log('PASS - Admin Payment Approval + 20% Installment Contract + Order Handover');

  // 5. Clean up temporary E2E test records so database remains spotless
  await sequelize.transaction(async (t) => {
    const q = (sql, rep) => sequelize.query(sql, { replacements: rep, transaction: t });
    await q('SET FOREIGN_KEY_CHECKS = 0', []);
    await q('DELETE FROM thanh_toan WHERE ma_don_hang = ? OR ma_dat_coc = ?', [instItem.ma_don_hang, depItem.ma_dat_coc]);
    await q('DELETE FROM cong_no_tra_gop WHERE ma_hop_dong = ?', [contractId]);
    await q('DELETE FROM lich_tra_gop WHERE ma_hop_dong = ?', [contractId]);
    await q('DELETE FROM hop_dong_tra_gop WHERE ma_hop_dong = ?', [contractId]);
    await q('DELETE FROM don_hang WHERE ma_don_hang = ?', [instItem.ma_don_hang]);
    await q('DELETE FROM dat_coc WHERE ma_dat_coc = ?', [depItem.ma_dat_coc]);
    await q('UPDATE xe_cu_the SET trang_thai = "con_ban" WHERE so_khung IN (?, ?)', [depItem.so_khung, instItem.so_khung]);
    await q('DELETE FROM thong_bao WHERE ma_tai_khoan = ?', [custId]);
    await q('DELETE FROM tai_khoan WHERE ma_tai_khoan = ?', [custId]);
    await q('SET FOREIGN_KEY_CHECKS = 1', []);
  });
  console.log('PASS - Temporary E2E records cleaned up');
  console.log('=== ALL E2E TESTS PASSED ===');
}

main()
  .catch((err) => {
    console.error('E2E FAILED:', err);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
