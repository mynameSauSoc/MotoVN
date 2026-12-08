'use strict';

const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');

async function query(title, sql) {
  console.log('\n===== ' + title + ' =====');

  const rows = await sequelize.query(sql, {
    type: QueryTypes.SELECT
  });

  console.table(rows);
  return rows;
}

async function main() {
  await sequelize.authenticate();

  await query('TONG SO BAN GHI', `
    SELECT 'don_hang' AS bang, COUNT(*) AS so_luong FROM don_hang
    UNION ALL
    SELECT 'dat_coc', COUNT(*) FROM dat_coc
    UNION ALL
    SELECT 'thanh_toan', COUNT(*) FROM thanh_toan
    UNION ALL
    SELECT 'hop_dong_tra_gop', COUNT(*) FROM hop_dong_tra_gop
    UNION ALL
    SELECT 'lich_tra_gop', COUNT(*) FROM lich_tra_gop
  `);

  await query('DON HANG', `
    SELECT
      ma_don_hang,
      ma_tai_khoan,
      ma_xe_cu_the,
      ma_dat_coc,
      tong_tien,
      hinh_thuc_thanh_toan,
      trang_thai
    FROM don_hang
    ORDER BY ma_don_hang
  `);

  await query('DAT COC', `
    SELECT
      ma_dat_coc,
      ma_tai_khoan,
      ma_xe_cu_the,
      so_tien_coc,
      trang_thai
    FROM dat_coc
    ORDER BY ma_dat_coc
  `);

  await query('THANH TOAN', `
    SELECT
      ma_thanh_toan,
      ma_don_hang,
      ma_ky,
      so_tien,
      loai_thanh_toan,
      trang_thai
    FROM thanh_toan
    ORDER BY ma_thanh_toan
  `);

  const brokenOrders = await query('DON HANG THIEU TAI KHOAN', `
    SELECT d.ma_don_hang
    FROM don_hang d
    LEFT JOIN tai_khoan t
      ON t.ma_tai_khoan = d.ma_tai_khoan
    WHERE t.ma_tai_khoan IS NULL
  `);

  const brokenPayments = await query('THANH TOAN THIEU DON HANG', `
    SELECT p.ma_thanh_toan, p.ma_don_hang
    FROM thanh_toan p
    LEFT JOIN don_hang d
      ON d.ma_don_hang = p.ma_don_hang
    WHERE p.ma_don_hang IS NOT NULL
      AND d.ma_don_hang IS NULL
  `);

  const brokenContracts = await query('HOP DONG THIEU DON HANG', `
    SELECT h.ma_hop_dong, h.ma_don_hang
    FROM hop_dong_tra_gop h
    LEFT JOIN don_hang d
      ON d.ma_don_hang = h.ma_don_hang
    WHERE d.ma_don_hang IS NULL
  `);

  const brokenSchedules = await query('LICH TRA GOP THIEU HOP DONG', `
    SELECT l.ma_ky, l.ma_hop_dong
    FROM lich_tra_gop l
    LEFT JOIN hop_dong_tra_gop h
      ON h.ma_hop_dong = l.ma_hop_dong
    WHERE h.ma_hop_dong IS NULL
  `);

  const errors =
    brokenOrders.length +
    brokenPayments.length +
    brokenContracts.length +
    brokenSchedules.length;

  console.log('\n===== KET LUAN =====');

  if (errors === 0) {
    console.log('PASS - KHONG PHAT HIEN BAN GHI MO COI');
  } else {
    console.log('CHECK - PHAT HIEN ' + errors + ' BAN GHI MO COI');
  }

  console.log('PASS - CHI DOC DATABASE, KHONG SUA DU LIEU');
}

main()
  .catch(error => {
    console.error('FAIL:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());

