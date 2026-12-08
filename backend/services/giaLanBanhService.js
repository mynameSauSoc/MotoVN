'use strict';

const ON_ROAD_REGIONS = [
  { code: 'hanoi', label: 'Hà Nội (Khu vực I)', shortLabel: 'Hà Nội', area: 1, regTaxRate: 0.05 },
  { code: 'hcm', label: 'TP. Hồ Chí Minh (Khu vực I)', shortLabel: 'TP.HCM', area: 1, regTaxRate: 0.05 },
  { code: 'haiphong', label: 'Hải Phòng (Khu vực II)', shortLabel: 'Hải Phòng', area: 2, regTaxRate: 0.05 },
  { code: 'danang', label: 'Đà Nẵng (Khu vực II)', shortLabel: 'Đà Nẵng', area: 2, regTaxRate: 0.05 },
  { code: 'cantho', label: 'Cần Thơ (Khu vực II)', shortLabel: 'Cần Thơ', area: 2, regTaxRate: 0.05 },
  { code: 'tp_tinh', label: 'TP / Thị xã thuộc tỉnh (Khu vực II)', shortLabel: 'TP thuộc tỉnh', area: 2, regTaxRate: 0.05 },
  { code: 'tinh_huyen', label: 'Huyện / Xã các tỉnh khác (Khu vực III)', shortLabel: 'Khu vực III', area: 3, regTaxRate: 0.02 }
];

const REGION_MAP = new Map(ON_ROAD_REGIONS.map(r => [r.code, r]));

function calcLicenseFee(giaNiemYet, area) {
  if (area === 1) {
    if (giaNiemYet <= 15000000) return 1000000;
    if (giaNiemYet <= 40000000) return 2000000;
    return 4000000;
  }
  if (area === 2) {
    if (giaNiemYet <= 15000000) return 200000;
    if (giaNiemYet <= 40000000) return 400000;
    return 800000;
  }
  return 150000;
}

function calcTndsInsurance(loaiXe, cc) {
  const numCc = cc !== null && cc !== undefined && cc !== '' ? Number(cc) : null;
  if (loaiXe === 'xe_dien' || (Number.isFinite(numCc) && numCc > 0 && numCc <= 50)) {
    return 60500;
  }
  return 66000;
}

function tinhGiaLanBanh({
  giaNiemYet,
  loaiXe = 'xe_xang',
  cc = null,
  regionCode = 'hcm',
  includeInsurance = true
}) {
  const price = Math.round(Number(giaNiemYet || 0));
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Gia niem yet khong hop le');
  }
  const region = REGION_MAP.get(String(regionCode || '').toLowerCase());
  if (!region) {
    throw new Error('Ma tinh/thanh pho khong hop le');
  }

  const thueTruocBa = Math.round(price * region.regTaxRate);
  const phiBienSo = calcLicenseFee(price, region.area);
  const baoHiemTnds = includeInsurance ? calcTndsInsurance(loaiXe, cc) : 0;
  const tongChiPhiDangKy = thueTruocBa + phiBienSo + baoHiemTnds;

  return {
    region,
    gia_niem_yet: price,
    ty_le_truoc_ba_pct: Math.round(region.regTaxRate * 100),
    thue_truoc_ba: thueTruocBa,
    phi_bien_so: phiBienSo,
    bao_hiem_tnds: baoHiemTnds,
    tong_chi_phi_dang_ky: tongChiPhiDangKy,
    tong_gia_lan_banh: price + tongChiPhiDangKy
  };
}

module.exports = { ON_ROAD_REGIONS, tinhGiaLanBanh };
