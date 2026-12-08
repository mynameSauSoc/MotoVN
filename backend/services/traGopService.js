'use strict';

function toMoney(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw new Error('Tong tien phai la so nguyen VND duong va an toan');
  }
  return n;
}

function addMonthsUTC(date, months) {
  const day = date.getUTCDate();
  const result = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth() + months,
    1
  ));

  const lastDay = new Date(Date.UTC(
    result.getUTCFullYear(),
    result.getUTCMonth() + 1,
    0
  )).getUTCDate();

  result.setUTCDate(Math.min(day, lastDay));
  return result.toISOString().slice(0, 10);
}

function tinhLichTraGop({ tongTien, tongSoKy, ngayBatDau, tyLeTraTruoc }) {
  const total = toMoney(tongTien);
  const periods = Number(tongSoKy);

  if (!Number.isSafeInteger(periods) || periods < 1 || periods > 120) {
    throw new Error('So ky phai tu 1 den 120');
  }

  if (typeof ngayBatDau !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(ngayBatDau)) {
    throw new Error('Ngay bat dau phai co dang YYYY-MM-DD');
  }

  const date = new Date(ngayBatDau + 'T00:00:00Z');

  if (Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== ngayBatDau) {
    throw new Error('Ngay bat dau khong hop le');
  }

  const ratio = Number(tyLeTraTruoc);

  if (!Number.isInteger(ratio) || ratio < 10 || ratio > 50) {
    throw new Error('Ty le tra truoc phai la so nguyen tu 10 den 50');
  }

  const traTruoc = Math.round(total * ratio / 100);
  const duNoBanDau = total - traTruoc;

  if (duNoBanDau < periods) {
    throw new Error('So ky vuot qua so tien goc co the phan bo');
  }

  const gocMoiKy = Math.floor(duNoBanDau / periods);
  let duNo = duNoBanDau;

  const lich = [];

  for (let ky = 1; ky <= periods; ky++) {
    const tienGoc = ky === periods ? duNo : gocMoiKy;
    const tienLai = Math.round(duNo * 0.08 / 12);

    duNo -= tienGoc;

    lich.push({
      so_ky: ky,
      tien_goc: tienGoc,
      tien_lai: tienLai,
      so_tien_phai_tra: tienGoc + tienLai,
      du_no_con_lai: duNo,
      han_thanh_toan: addMonthsUTC(date, ky)
    });
  }

  return {
    so_tien_tra_truoc: traTruoc,
    so_tien_con_lai: duNoBanDau,
    lai_suat_nam: 8,
    phuong_phap_tinh_lai: 'du_no_giam_dan',
    tong_so_ky: periods,
    lich
  };
}

module.exports = { tinhLichTraGop };
