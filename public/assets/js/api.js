const TOKEN_KEY = 'motovn_jwt_token';
const REFRESH_KEY = 'motovn_refresh_token';
const USER_KEY = 'motovn_auth_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY) || '';
}

export function getAuthUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuth(token, user, refreshToken) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

let refreshPromise = null;
async function tryRefreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken })
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data?.success && data?.token) {
          setAuth(data.token, data.data, data.refresh_token);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function logoutSession() {
  const token = getToken();
  const refreshToken = getRefreshToken();
  try {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ refresh_token: refreshToken || undefined })
      });
    }
  } catch {
    // Bo qua loi mang khi logout
  } finally {
    clearAuth();
  }
}

export async function apiFetch(path, options = {}) {
  const buildHeaders = () => {
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = getToken();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const bodyPayload = options.body && typeof options.body === 'object' && !(options.body instanceof FormData)
    ? JSON.stringify(options.body)
    : options.body;

  let res = await fetch(path, {
    ...options,
    headers: buildHeaders(),
    body: bodyPayload
  });

  if (res.status === 401 && !options._retried && !String(path).startsWith('/api/auth/login') && !String(path).startsWith('/api/auth/refresh')) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      res = await fetch(path, {
        ...options,
        _retried: true,
        headers: buildHeaders(),
        body: bodyPayload
      });
    }
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = { success: false, message: `Lỗi kết nối máy chủ (HTTP ${res.status})` };
  }

  if (!res.ok || (payload && payload.success === false)) {
    const err = new Error(payload?.message || `Yêu cầu thất bại (HTTP ${res.status})`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export function formatVnd(value, unit = '₫') {
  const n = Number(value || 0);
  if (!Number.isFinite(n)) return `0 ${unit}`;
  return `${Math.round(n).toLocaleString('vi-VN')} ${unit}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('vi-VN');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Khớp chính xác thuật toán backend/services/traGopService.js (lãi 8%/năm dư nợ giảm dần)
export function calcInstallmentPreview(tongTien, tyLeTraTruoc = 20, tongSoKy = 12, laiSuatNam = 8) {
  const total = Math.round(Number(tongTien || 0));
  const ratio = Number(tyLeTraTruoc || 10);
  const periods = Number(tongSoKy || 12);
  const traTruoc = Math.round((total * ratio) / 100);
  const duNoBanDau = total - traTruoc;
  const gocMoiKy = Math.floor(duNoBanDau / periods);
  let duNo = duNoBanDau;
  const lich = [];
  let tongLai = 0;

  for (let ky = 1; ky <= periods; ky++) {
    const tienGoc = ky === periods ? duNo : gocMoiKy;
    const tienLai = Math.round((duNo * (laiSuatNam / 100)) / 12);
    duNo -= tienGoc;
    tongLai += tienLai;
    lich.push({
      so_ky: ky,
      tien_goc: tienGoc,
      tien_lai: tienLai,
      so_tien_phai_tra: tienGoc + tienLai,
      du_no_con_lai: duNo
    });
  }

  return {
    traTruoc,
    duNoBanDau,
    tongLai,
    kyDau: lich[0]?.so_tien_phai_tra || 0,
    kyCuoi: lich[lich.length - 1]?.so_tien_phai_tra || 0,
    trungBinhThang: Math.round((duNoBanDau + tongLai) / periods),
    lich
  };
}

// Khớp chính xác thuật toán backend/services/giaLanBanhService.js
export const ON_ROAD_REGIONS = [
  { code: 'hanoi', label: 'Hà Nội (Khu vực I)', shortLabel: 'Hà Nội', area: 1, regTaxRate: 0.05 },
  { code: 'hcm', label: 'TP. Hồ Chí Minh (Khu vực I)', shortLabel: 'TP.HCM', area: 1, regTaxRate: 0.05 },
  { code: 'haiphong', label: 'Hải Phòng (Khu vực II)', shortLabel: 'Hải Phòng', area: 2, regTaxRate: 0.05 },
  { code: 'danang', label: 'Đà Nẵng (Khu vực II)', shortLabel: 'Đà Nẵng', area: 2, regTaxRate: 0.05 },
  { code: 'cantho', label: 'Cần Thơ (Khu vực II)', shortLabel: 'Cần Thơ', area: 2, regTaxRate: 0.05 },
  { code: 'tp_tinh', label: 'TP / Thị xã thuộc tỉnh (Khu vực II)', shortLabel: 'TP thuộc tỉnh', area: 2, regTaxRate: 0.05 },
  { code: 'tinh_huyen', label: 'Huyện / Xã các tỉnh khác (Khu vực III)', shortLabel: 'Khu vực III', area: 3, regTaxRate: 0.02 }
];

export function calcOnRoadPrice(giaNiemYet, { loaiXe = 'xe_xang', cc = null, regionCode = 'hcm', includeInsurance = true } = {}) {
  const numPrice = Number(giaNiemYet);
  const price = Number.isFinite(numPrice) ? Math.max(0, Math.round(numPrice)) : 0;
  const code = String(regionCode || 'hcm').toLowerCase();
  const region = ON_ROAD_REGIONS.find(r => r.code === code) || ON_ROAD_REGIONS[1];
  const thueTruocBa = Math.round(price * region.regTaxRate);

  let phiBienSo = 150000;
  if (region.area === 1) {
    phiBienSo = price <= 15000000 ? 1000000 : (price <= 40000000 ? 2000000 : 4000000);
  } else if (region.area === 2) {
    phiBienSo = price <= 15000000 ? 200000 : (price <= 40000000 ? 400000 : 800000);
  }

  const numCc = cc !== null && cc !== undefined && cc !== '' ? Number(cc) : null;
  const tndsRate = (loaiXe === 'xe_dien' || (Number.isFinite(numCc) && numCc > 0 && numCc <= 50)) ? 60500 : 66000;
  const baoHiemTnds = includeInsurance ? tndsRate : 0;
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

export function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0';
    document.body.appendChild(container);
  }

  const palette = {
    success: 'bg-slate-900 text-white border-l-4 border-emerald-500',
    error: 'bg-slate-900 text-white border-l-4 border-rose-500',
    warning: 'bg-slate-900 text-white border-l-4 border-amber-500',
    info: 'bg-slate-900 text-white border-l-4 border-sky-500'
  };

  const el = document.createElement('div');
  el.className = `toast-item pointer-events-auto rounded-xl px-4 py-3 shadow-2xl text-sm font-medium flex items-start justify-between gap-3 ${palette[type] || palette.info}`;
  el.innerHTML = `
    <span class="leading-snug">${escapeHtml(message)}</span>
    <button type="button" class="text-slate-400 hover:text-white text-xs shrink-0 mt-0.5">✕</button>
  `;
  el.querySelector('button').addEventListener('click', () => el.remove());
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 4000);
}

export const STATUS_BADGES = {
  cho_xac_nhan: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  da_xac_nhan: { label: 'Đã xác nhận', cls: 'bg-sky-50 text-sky-700 border border-sky-200' },
  dang_xu_ly: { label: 'Đang xử lý', cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200' },
  hoan_thanh: { label: 'Hoàn thành', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  da_huy: { label: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  da_thanh_toan: { label: 'Đã thanh toán', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  da_hoan_coc: { label: 'Đã hoàn cọc', cls: 'bg-slate-100 text-slate-700 border border-slate-200' },
  cho_thanh_toan: { label: 'Chờ thanh toán', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  thanh_cong: { label: 'Thành công', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  that_bai: { label: 'Thất bại', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  chua_thanh_toan: { label: 'Chưa thanh toán', cls: 'bg-slate-100 text-slate-700 border border-slate-200' },
  cho_ky: { label: 'Chờ ký', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  dang_hieu_luc: { label: 'Đang hiệu lực', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  da_tat_toan: { label: 'Đã tất toán', cls: 'bg-sky-50 text-sky-700 border border-sky-200' },
  con_ban: { label: 'Sẵn bán', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  da_dat_coc: { label: 'Đã giữ/cọc', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  da_ban: { label: 'Đã bán', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
  dang_ban: { label: 'Đang bán', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  tam_an: { label: 'Tạm ẩn', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  ngung_ban: { label: 'Ngừng bán', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  cho_duyet: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  da_duyet: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  tu_choi: { label: 'Từ chối', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  hoat_dong: { label: 'Hoạt động', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  tam_dung: { label: 'Tạm dừng', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  cho_tham_dinh: { label: 'Chờ thẩm định', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  dat_dieu_kien: { label: 'Đạt điều kiện', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  khong_dat: { label: 'Không đạt', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  bo_sung: { label: 'Cần bổ sung', cls: 'bg-sky-50 text-sky-700 border border-sky-200' }
};

export function renderStatusBadge(status) {
  const info = STATUS_BADGES[status] || { label: status || '—', cls: 'bg-slate-100 text-slate-700' };
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${info.cls}">${escapeHtml(info.label)}</span>`;
}

export function buildAppraisalSlipHtml(data) {
  const h = data?.ho_so || {};
  const o = data?.don_hang || {};
  const bike = data?.xe || {};
  const store = data?.cua_hang || {};
  const brand = data?.thuong_hieu || {};
  const est = data?.du_toan_tra_gop || {};
  const contract = data?.hop_dong;
  const statusLabels = {
    cho_tham_dinh: 'CHỜ THẨM ĐỊNH',
    dat_dieu_kien: 'ĐẠT ĐIỀU KIỆN TRẢ GÓP',
    bo_sung: 'YÊU CẦU BỔ SUNG HỒ SƠ',
    khong_dat: 'KHÔNG ĐẠT ĐIỀU KIỆN'
  };

  return `
    <div id="appraisal-print-sheet" class="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 text-slate-900 text-xs sm:text-sm">
      <div class="flex flex-wrap items-start justify-between gap-3 border-b-2 border-slate-900 pb-4">
        <div>
          <h3 class="text-lg font-extrabold">${escapeHtml(brand.ten || 'MotoVN')} — PHIẾU THẨM ĐỊNH &amp; GIẤY HẸN</h3>
          <div class="text-xs text-slate-600">${escapeHtml(store.ten_cua_hang || brand.dia_chi || 'Showroom MotoVN')} • Hotline: ${escapeHtml(brand.hotline || '1900 6868')}</div>
        </div>
        <div class="text-right text-xs">
          <div>Mã hồ sơ: <strong class="font-mono">#HS-${escapeHtml(h.ma_ho_so)}</strong></div>
          <div>Đơn hàng: <strong class="font-mono">#DH-${escapeHtml(o.ma_don_hang)}</strong></div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <strong class="text-sm">1. Kết quả thẩm định hồ sơ</strong>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 border border-slate-300">${escapeHtml(statusLabels[h.trang_thai] || h.trang_thai)}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div>Người vay: <strong>${escapeHtml(h.ho_ten_nguoi_vay)}</strong></div>
          <div>Số CCCD/CMND: <strong class="font-mono">${escapeHtml(h.so_cccd)}</strong></div>
          <div>Điện thoại: <strong>${escapeHtml(h.so_dien_thoai)}</strong></div>
          <div>Thu nhập/tháng: <strong class="tabular-nums">${formatVnd(h.thu_nhap_hang_thang)}</strong></div>
          <div>Nghề nghiệp: ${escapeHtml(h.nghe_nghiep || '—')}</div>
          <div>Điểm thẩm định: <strong>${h.diem_tham_dinh ?? '—'}/100</strong></div>
          <div class="sm:col-span-2">Nhận xét / Lý do: <strong>${escapeHtml(h.ly_do_tham_dinh || 'Đang chờ xử lý')}</strong></div>
          <div class="sm:col-span-2 text-rose-700 font-bold">Ngày hẹn ký hợp đồng &amp; nhận xe: ${escapeHtml(h.ngay_hen_nhan_xe ? formatDate(h.ngay_hen_nhan_xe) : 'Theo lịch thông báo của showroom')}</div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 p-4 space-y-2.5">
        <strong class="text-sm">2. Thông tin xe &amp; Phương án trả góp</strong>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
          <div>Mẫu xe: <strong>${escapeHtml(bike.ten_phien_ban || `#${o.ma_xe}`)}</strong></div>
          <div>Giá trị đơn hàng: <strong>${formatVnd(o.tong_tien)}</strong></div>
          <div>Trả trước (${escapeHtml(o.ty_le_tra_truoc || 20)}%): <strong>${formatVnd(est.so_tien_tra_truoc)}</strong></div>
          <div>Gốc vay (${escapeHtml(o.tong_so_ky || 12)} tháng): <strong>${formatVnd(est.so_tien_con_lai)}</strong></div>
          <div>Góp dự kiến kỳ đầu: <strong>~${formatVnd(est.ky_dau)}/tháng</strong></div>
          <div>Hợp đồng: <strong class="font-mono">${escapeHtml(contract?.so_hop_dong || 'Lập khi ký tại quầy')}</strong></div>
        </div>
      </div>

      <div class="grid grid-cols-2 text-center pt-4 text-xs">
        <div><strong>KHÁCH HÀNG</strong><div class="text-slate-500 mt-1">(Ký, ghi rõ họ tên)</div></div>
        <div><strong>ĐẠI DIỆN SHOWROOM</strong><div class="text-slate-500 mt-1">${escapeHtml(data?.nguoi_tham_dinh_ten || 'Bộ phận Thẩm định')}</div></div>
      </div>
    </div>
  `;
}

export async function fetchProtectedBlobUrl(url) {
  let token = getToken();
  let res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (res.status === 401 && await tryRefreshSession()) {
    token = getToken();
    res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  }
  if (!res.ok) throw new Error(`Không thể tải tài liệu (HTTP ${res.status})`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadProtectedFile(url, fallbackFilename = 'chung-tu') {
  let token = getToken();
  let res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (res.status === 401 && await tryRefreshSession()) {
    token = getToken();
    res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  }
  if (!res.ok) {
    let msg = `Không thể xuất file (HTTP ${res.status})`;
    try {
      const j = await res.json();
      if (j?.message) msg = j.message;
    } catch {}
    throw new Error(msg);
  }
  const disp = res.headers.get('content-disposition') || '';
  const match = /filename="?([^"]+)"?/i.exec(disp);
  const filename = match ? match[1] : fallbackFilename;
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

export function printHtmlSheet(title, innerHtml) {
  const win = window.open('', '_blank', 'width=900,height=720');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" /><title>${escapeHtml(title)}</title>
    <script src="https://cdn.tailwindcss.com"><\/script>
    <style>
      body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; background: #fff; }
      .grid { display: grid; gap: 8px 16px; }
      .grid-cols-2 { grid-template-columns: 1fr 1fr; }
      .rounded-xl, .rounded-2xl { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 12px; }
      @media print { .no-print { display:none !important; } body { padding:0; } }
    </style>
  </head><body class="p-6 bg-white text-slate-900">
    <div class="no-print" style="text-align:right;margin-bottom:14px;"><button onclick="window.print()" style="padding:8px 16px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">In / Lưu PDF</button></div>
    ${innerHtml}
  </body></html>`);
  win.document.close();
}
