'use strict';

const fs = require('fs');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

const FONT_REGULAR_PATH = 'C:\\Windows\\Fonts\\arial.ttf';
const FONT_BOLD_PATH = 'C:\\Windows\\Fonts\\arialbd.ttf';

function createPdfBuffer(buildFn) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 42 });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    let fontReg = 'Helvetica';
    let fontBold = 'Helvetica-Bold';
    if (fs.existsSync(FONT_REGULAR_PATH) && fs.existsSync(FONT_BOLD_PATH)) {
      doc.registerFont('VN', FONT_REGULAR_PATH);
      doc.registerFont('VNBold', FONT_BOLD_PATH);
      fontReg = 'VN';
      fontBold = 'VNBold';
    }
    doc.font(fontReg);

    Promise.resolve(buildFn(doc, { fontReg, fontBold }))
      .then(() => doc.end())
      .catch(reject);
  });
}

function vnd(n) {
  return `${Math.round(Number(n || 0)).toLocaleString('vi-VN')} d`;
}

function fmtDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('vi-VN');
}

function safeCellStr(val) {
  if (val === null || val === undefined) return '';
  const s = String(val);
  return /^[\t\r\n ]*[=+\-@]/.test(s) ? `'${s}` : s;
}

function drawHeader(doc, fonts, brand, docTitle, docCode) {
  doc.font(fonts.fontBold).fontSize(15).fillColor('#0f172a')
    .text(brand.ten || 'MotoVN Showroom', 42, 42);
  doc.font(fonts.fontReg).fontSize(9).fillColor('#475569')
    .text(`${brand.dia_chi || 'Hệ thống Showroom MotoVN'} • Hotline: ${brand.hotline || '1900 6868'}`, 42, 62);
  doc.font(fonts.fontBold).fontSize(11).fillColor('#e11d48')
    .text(docCode, 380, 42, { width: 173, align: 'right' });
  doc.font(fonts.fontReg).fontSize(9).fillColor('#64748b')
    .text(`Ngày xuất: ${fmtDate(new Date())}`, 380, 58, { width: 173, align: 'right' });

  doc.moveTo(42, 82).lineTo(553, 82).strokeColor('#0f172a').lineWidth(1.5).stroke();

  doc.font(fonts.fontBold).fontSize(14).fillColor('#0f172a')
    .text(docTitle, 42, 94, { width: 511, align: 'center' });
  doc.moveDown(0.8);
}

function drawKeyValues(doc, fonts, rows) {
  for (const [k, v] of rows) {
    const y = doc.y;
    doc.font(fonts.fontReg).fontSize(10).fillColor('#475569').text(`${k}:`, 48, y, { width: 170 });
    doc.font(fonts.fontBold).fontSize(10).fillColor('#0f172a').text(String(v ?? '—'), 224, y, { width: 325 });
    doc.moveDown(0.25);
  }
}

function drawSignatures(doc, fonts, leftTitle = 'KHÁCH HÀNG', rightTitle = 'ĐẠI DIỆN SHOWROOM') {
  if (doc.y > 680) doc.addPage();
  doc.moveDown(1.5);
  const y = doc.y;
  doc.font(fonts.fontBold).fontSize(10).fillColor('#0f172a')
    .text(leftTitle, 60, y, { width: 180, align: 'center' })
    .text(rightTitle, 350, y, { width: 180, align: 'center' });
  doc.font(fonts.fontReg).fontSize(8.5).fillColor('#64748b')
    .text('(Ký, ghi rõ họ tên)', 60, y + 16, { width: 180, align: 'center' })
    .text('(Ký, đóng dấu)', 350, y + 16, { width: 180, align: 'center' });
}

async function generateInvoicePdf({ brand, order, customer, bike, unit, store, payments }) {
  return createPdfBuffer((doc, fonts) => {
    drawHeader(doc, fonts, brand, 'HÓA ĐƠN / CHỨNG TỪ ĐƠN HÀNG XE MÁY', `#DH-${order.ma_don_hang}`);

    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('1. Thông tin khách hàng & giao nhận', 42);
    doc.moveDown(0.3);
    drawKeyValues(doc, fonts, [
      ['Khách hàng', `${customer?.ho_ten || '—'} (${customer?.email || '—'})`],
      ['Số điện thoại', customer?.so_dien_thoai || '—'],
      ['Showroom', store ? `${store.ten_cua_hang} (${store.dia_chi})` : '—'],
      ['Địa chỉ nhận xe', order.dia_chi_nhan_xe || 'Nhận tại showroom'],
      ['Ngày đặt hàng', fmtDate(order.ngay_dat)],
      ['Trạng thái đơn', order.trang_thai]
    ]);

    doc.moveDown(0.6);
    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('2. Chi tiết xe & giá trị thanh toán', 42);
    doc.moveDown(0.3);
    drawKeyValues(doc, fonts, [
      ['Mẫu xe', bike?.ten_phien_ban || `#${order.ma_xe}`],
      ['Số khung / Số máy', `${unit?.so_khung || '—'} / ${unit?.so_may || '—'}`],
      ['Hình thức thanh toán', order.hinh_thuc_thanh_toan === 'tra_gop' ? `Trả góp ${order.tong_so_ky} kỳ (trả trước ${order.ty_le_tra_truoc || 20}%)` : 'Thanh toán 1 lần'],
      ['Giá niêm yết gốc', vnd(bike?.gia_niem_yet || order.don_gia)],
      ...(Number(order.so_tien_giam || 0) > 0 ? [[`Giảm giá Voucher (${order.ma_voucher})`, `-${vnd(order.so_tien_giam)}`]] : []),
      ['Tổng giá trị đơn hàng', vnd(order.tong_tien)]
    ]);

    if (payments && payments.length > 0) {
      doc.moveDown(0.6);
      doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('3. Lịch sử giao dịch thanh toán', 42);
      doc.moveDown(0.3);
      for (const p of payments) {
        doc.font(fonts.fontReg).fontSize(9.5).fillColor('#334155')
          .text(`• #TT-${p.ma_thanh_toan} (${p.loai_thanh_toan} • ${p.phuong_thuc}): ${vnd(p.so_tien)} — ${p.trang_thai}${p.ma_giao_dich ? ` [GD: ${p.ma_giao_dich}]` : ''}`, 48);
      }
    }

    drawSignatures(doc, fonts);
  });
}

async function generateDepositPdf({ brand, deposit, customer, bike, unit, store, payments }) {
  return createPdfBuffer((doc, fonts) => {
    drawHeader(doc, fonts, brand, 'PHIẾU XÁC NHẬN ĐẶT CỌC GIỮ XE (10%)', `#DC-${deposit.ma_dat_coc}`);

    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('1. Thông tin người đặt cọc & showroom', 42);
    doc.moveDown(0.3);
    drawKeyValues(doc, fonts, [
      ['Khách hàng', `${customer?.ho_ten || '—'} (${customer?.email || '—'})`],
      ['Số điện thoại', customer?.so_dien_thoai || '—'],
      ['Showroom giữ xe', store ? `${store.ten_cua_hang} (${store.dia_chi})` : '—'],
      ['Ngày đặt cọc', fmtDate(deposit.ngay_dat)],
      ['Hạn giữ xe', fmtDate(deposit.han_giu_xe)],
      ['Trạng thái phiếu cọc', deposit.trang_thai]
    ]);

    doc.moveDown(0.6);
    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('2. Thông tin xe khóa số khung & số tiền cọc', 42);
    doc.moveDown(0.3);
    drawKeyValues(doc, fonts, [
      ['Mẫu xe', bike?.ten_phien_ban || `#${deposit.ma_xe}`],
      ['Số khung / Số máy', `${unit?.so_khung || '—'} / ${unit?.so_may || '—'}`],
      ['Giá xe tại thời điểm cọc', vnd(deposit.gia_xe_khi_coc)],
      ['Số tiền đặt cọc (10%)', vnd(deposit.so_tien_coc)],
      ['Ghi chú', deposit.ghi_chu || '—']
    ]);

    if (payments && payments.length > 0) {
      doc.moveDown(0.6);
      doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('3. Giao dịch đặt cọc', 42);
      doc.moveDown(0.3);
      for (const p of payments) {
        doc.font(fonts.fontReg).fontSize(9.5).fillColor('#334155')
          .text(`• #TT-${p.ma_thanh_toan} (${p.phuong_thuc}): ${vnd(p.so_tien)} — ${p.trang_thai}`, 48);
      }
    }

    drawSignatures(doc, fonts);
  });
}

async function generateContractPdf({ brand, contract, order, customer, bike, unit, store, schedule, debt }) {
  return createPdfBuffer((doc, fonts) => {
    drawHeader(doc, fonts, brand, 'HỢP ĐỒNG MUA XE TRẢ GÓP & LỊCH THANH TOÁN', `#${contract.so_hop_dong}`);

    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('1. Bên mua & thông tin tài sản', 42);
    doc.moveDown(0.3);
    drawKeyValues(doc, fonts, [
      ['Khách hàng', `${customer?.ho_ten || '—'} (${customer?.email || '—'})`],
      ['Số điện thoại', customer?.so_dien_thoai || '—'],
      ['Đơn hàng liên kết', `#DH-${order.ma_don_hang}`],
      ['Showroom', store ? `${store.ten_cua_hang} (${store.dia_chi})` : '—'],
      ['Mẫu xe / Số khung', `${bike?.ten_phien_ban || `#${order.ma_xe}`} • ${unit?.so_khung || '—'}`],
      ['Giá trị đơn hàng', vnd(order.tong_tien)],
      ['Số tiền trả trước', vnd(contract.so_tien_tra_truoc)],
      ['Số tiền vay (gốc)', vnd(contract.so_tien_con_lai)],
      ['Kỳ hạn / Lãi suất', `${contract.tong_so_ky} tháng • ${contract.lai_suat_nam}%/năm (dư nợ giảm dần)`],
      ['Ngày ký / Trạng thái', `${fmtDate(contract.ngay_ky)} • ${contract.trang_thai}`],
      ...(debt ? [['Dư nợ gốc hiện tại', vnd(debt.du_no_goc)]] : [])
    ]);

    doc.moveDown(0.6);
    doc.font(fonts.fontBold).fontSize(11).fillColor('#0f172a').text('2. Lịch thanh toán các kỳ trả góp', 42);
    doc.moveDown(0.3);

    const cols = [44, 92, 175, 268, 362, 465];
    const yHead = doc.y;
    doc.font(fonts.fontBold).fontSize(9).fillColor('#0f172a')
      .text('Kỳ', cols[0], yHead)
      .text('Hạn TT', cols[1], yHead)
      .text('Tiền gốc', cols[2], yHead)
      .text('Tiền lãi', cols[3], yHead)
      .text('Tổng kỳ', cols[4], yHead)
      .text('Trạng thái', cols[5], yHead);
    doc.moveTo(42, yHead + 13).lineTo(553, yHead + 13).strokeColor('#cbd5e1').lineWidth(0.8).stroke();
    doc.y = yHead + 17;

    for (const row of schedule) {
      if (doc.y > 750) doc.addPage();
      const y = doc.y;
      doc.font(fonts.fontReg).fontSize(8.5).fillColor('#334155')
        .text(`Kỳ ${row.so_ky}`, cols[0], y)
        .text(fmtDate(row.han_thanh_toan), cols[1], y)
        .text(vnd(row.tien_goc), cols[2], y)
        .text(vnd(row.tien_lai), cols[3], y)
        .text(vnd(row.so_tien_phai_tra), cols[4], y)
        .text(row.trang_thai, cols[5], y);
      doc.moveDown(0.3);
    }

    drawSignatures(doc, fonts, 'BÊN MUA (KHÁCH HÀNG)', 'BÊN BÁN (SHOWROOM)');
  });
}

function styleHeaderRow(sheet) {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
}

async function generateRevenueWorkbook({ orders, payments, bikeMap, storeMap, userMap }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'MotoVN';
  wb.created = new Date();

  const s1 = wb.addWorksheet('Tong hop doanh thu');
  const paidPayments = payments.filter(p => p.trang_thai === 'thanh_cong');
  const totalRevenue = paidPayments.reduce((s, p) => s + Number(p.so_tien || 0), 0);
  const pendingRevenue = payments.filter(p => p.trang_thai === 'cho_thanh_toan').reduce((s, p) => s + Number(p.so_tien || 0), 0);
  s1.columns = [
    { header: 'Chỉ tiêu', key: 'metric', width: 38 },
    { header: 'Giá trị', key: 'val', width: 24 }
  ];
  styleHeaderRow(s1);
  s1.addRows([
    { metric: 'Tổng số đơn hàng', val: orders.length },
    { metric: 'Đơn hoàn thành', val: orders.filter(o => o.trang_thai === 'hoan_thanh').length },
    { metric: 'Đơn đang chờ / xử lý', val: orders.filter(o => ['cho_xac_nhan', 'da_xac_nhan', 'dang_xu_ly'].includes(o.trang_thai)).length },
    { metric: 'Tổng doanh thu đã thu (VNĐ)', val: totalRevenue },
    { metric: 'Giao dịch chờ đối soát (VNĐ)', val: pendingRevenue }
  ]);

  const s2 = wb.addWorksheet('Giao dich thanh toan');
  s2.columns = [
    { header: 'Mã TT', key: 'id', width: 10 },
    { header: 'Loại TT', key: 'type', width: 22 },
    { header: 'Mã Đơn / Cọc', key: 'ref', width: 16 },
    { header: 'Số tiền (VNĐ)', key: 'amt', width: 18 },
    { header: 'Phương thức', key: 'method', width: 18 },
    { header: 'Trạng thái', key: 'st', width: 18 },
    { header: 'Mã giao dịch', key: 'txn', width: 24 },
    { header: 'Ngày tạo', key: 'dt', width: 16 }
  ];
  styleHeaderRow(s2);
  for (const p of payments) {
    s2.addRow({
      id: Number(p.ma_thanh_toan),
      type: safeCellStr(p.loai_thanh_toan),
      ref: p.ma_don_hang ? `DH-${p.ma_don_hang}` : `DC-${p.ma_dat_coc}`,
      amt: Number(p.so_tien || 0),
      method: safeCellStr(p.phuong_thuc),
      st: safeCellStr(p.trang_thai),
      txn: safeCellStr(p.ma_giao_dich || ''),
      dt: fmtDate(p.ngay_tao)
    });
  }

  const s3 = wb.addWorksheet('Don hang');
  s3.columns = [
    { header: 'Mã ĐH', key: 'id', width: 10 },
    { header: 'Khách hàng', key: 'cust', width: 24 },
    { header: 'Mẫu xe', key: 'bike', width: 28 },
    { header: 'Cửa hàng', key: 'store', width: 24 },
    { header: 'Hình thức', key: 'mode', width: 14 },
    { header: 'Voucher', key: 'voucher', width: 14 },
    { header: 'Giảm giá', key: 'disc', width: 16 },
    { header: 'Tổng tiền (VNĐ)', key: 'total', width: 18 },
    { header: 'Trạng thái', key: 'st', width: 16 }
  ];
  styleHeaderRow(s3);
  for (const o of orders) {
    s3.addRow({
      id: Number(o.ma_don_hang),
      cust: safeCellStr(userMap.get(Number(o.ma_tai_khoan))?.ho_ten || `#${o.ma_tai_khoan}`),
      bike: safeCellStr(bikeMap.get(Number(o.ma_xe))?.ten_phien_ban || `#${o.ma_xe}`),
      store: safeCellStr(storeMap.get(Number(o.ma_cua_hang))?.ten_cua_hang || ''),
      mode: safeCellStr(o.hinh_thuc_thanh_toan),
      voucher: safeCellStr(o.ma_voucher || ''),
      disc: Number(o.so_tien_giam || 0),
      total: Number(o.tong_tien || 0),
      st: safeCellStr(o.trang_thai)
    });
  }

  return wb.xlsx.writeBuffer();
}

async function generateInventoryWorkbook({ bikes, units, storeMap }) {
  const wb = new ExcelJS.Workbook();
  const s1 = wb.addWorksheet('Ton kho theo mau xe');
  s1.columns = [
    { header: 'Mã xe', key: 'id', width: 10 },
    { header: 'Tên phiên bản', key: 'name', width: 32 },
    { header: 'Loại xe', key: 'type', width: 12 },
    { header: 'Giá niêm yết (VNĐ)', key: 'price', width: 20 },
    { header: 'Sẵn bán', key: 'avail', width: 12 },
    { header: 'Đang giữ/cọc', key: 'dep', width: 14 },
    { header: 'Đã bán', key: 'sold', width: 12 },
    { header: 'Trạng thái', key: 'st', width: 14 }
  ];
  styleHeaderRow(s1);

  const bikeMap = new Map();
  for (const b of bikes) {
    bikeMap.set(Number(b.ma_xe), b);
    const bu = units.filter(u => Number(u.ma_xe) === Number(b.ma_xe));
    s1.addRow({
      id: Number(b.ma_xe),
      name: safeCellStr(b.ten_phien_ban),
      type: safeCellStr(b.loai_xe),
      price: Number(b.gia_niem_yet || 0),
      avail: bu.filter(u => u.trang_thai === 'con_ban').length,
      dep: bu.filter(u => u.trang_thai === 'da_dat_coc').length,
      sold: bu.filter(u => u.trang_thai === 'da_ban').length,
      st: safeCellStr(b.trang_thai)
    });
  }

  const s2 = wb.addWorksheet('Chi tiet so khung');
  s2.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Mẫu xe', key: 'bike', width: 30 },
    { header: 'Cửa hàng', key: 'store', width: 24 },
    { header: 'Số khung', key: 'vin', width: 22 },
    { header: 'Số máy', key: 'eng', width: 20 },
    { header: 'Màu sắc', key: 'color', width: 16 },
    { header: 'Trạng thái', key: 'st', width: 16 }
  ];
  styleHeaderRow(s2);
  for (const u of units) {
    s2.addRow({
      id: Number(u.ma_xe_cu_the),
      bike: safeCellStr(bikeMap.get(Number(u.ma_xe))?.ten_phien_ban || `#${u.ma_xe}`),
      store: safeCellStr(storeMap.get(Number(u.ma_cua_hang))?.ten_cua_hang || `#${u.ma_cua_hang}`),
      vin: safeCellStr(u.so_khung),
      eng: safeCellStr(u.so_may),
      color: safeCellStr(u.mau_sac || ''),
      st: safeCellStr(u.trang_thai)
    });
  }

  return wb.xlsx.writeBuffer();
}

async function generateDebtWorkbook({ contracts, debts, schedules, orderMap, userMap }) {
  const wb = new ExcelJS.Workbook();
  const debtByContract = new Map(debts.map(d => [Number(d.ma_hop_dong), d]));
  const contractById = new Map(contracts.map(c => [Number(c.ma_hop_dong), c]));

  const s1 = wb.addWorksheet('Cong no hop dong');
  s1.columns = [
    { header: 'Số hợp đồng', key: 'code', width: 16 },
    { header: 'Mã ĐH', key: 'ord', width: 10 },
    { header: 'Khách hàng', key: 'cust', width: 24 },
    { header: 'Tổng gốc vay', key: 'total', width: 18 },
    { header: 'Gốc đã trả', key: 'paidP', width: 18 },
    { header: 'Lãi đã trả', key: 'paidI', width: 18 },
    { header: 'Dư nợ gốc còn lại', key: 'rem', width: 20 },
    { header: 'Trạng thái HĐ', key: 'st', width: 16 }
  ];
  styleHeaderRow(s1);
  for (const c of contracts) {
    const d = debtByContract.get(Number(c.ma_hop_dong));
    const ord = orderMap.get(Number(c.ma_don_hang));
    const cust = ord ? userMap.get(Number(ord.ma_tai_khoan)) : null;
    s1.addRow({
      code: safeCellStr(c.so_hop_dong),
      ord: Number(c.ma_don_hang),
      cust: safeCellStr(cust?.ho_ten || (ord ? `#${ord.ma_tai_khoan}` : '')),
      total: Number(d?.tong_goc_phai_tra ?? c.so_tien_con_lai ?? 0),
      paidP: Number(d?.tong_goc_da_tra ?? 0),
      paidI: Number(d?.tong_lai_da_tra ?? 0),
      rem: Number(d?.du_no_goc ?? c.so_tien_con_lai ?? 0),
      st: safeCellStr(c.trang_thai)
    });
  }

  const s2 = wb.addWorksheet('Lich ky tra gop');
  s2.columns = [
    { header: 'Số hợp đồng', key: 'code', width: 16 },
    { header: 'Kỳ', key: 'ky', width: 8 },
    { header: 'Hạn thanh toán', key: 'due', width: 16 },
    { header: 'Tiền gốc', key: 'prin', width: 16 },
    { header: 'Tiền lãi', key: 'intr', width: 16 },
    { header: 'Tổng phải trả', key: 'tot', width: 18 },
    { header: 'Trạng thái', key: 'st', width: 18 }
  ];
  styleHeaderRow(s2);
  for (const r of schedules) {
    const c = contractById.get(Number(r.ma_hop_dong));
    s2.addRow({
      code: safeCellStr(c?.so_hop_dong || `#${r.ma_hop_dong}`),
      ky: Number(r.so_ky),
      due: fmtDate(r.han_thanh_toan),
      prin: Number(r.tien_goc || 0),
      intr: Number(r.tien_lai || 0),
      tot: Number(r.so_tien_phai_tra || 0),
      st: safeCellStr(r.trang_thai)
    });
  }

  return wb.xlsx.writeBuffer();
}

module.exports = {
  generateInvoicePdf,
  generateDepositPdf,
  generateContractPdf,
  generateRevenueWorkbook,
  generateInventoryWorkbook,
  generateDebtWorkbook
};
