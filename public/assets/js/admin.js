import {
  apiFetch,
  getToken,
  setAuth,
  clearAuth,
  logoutSession,
  formatVnd,
  formatDateTime,
  formatDate,
  escapeHtml,
  showToast,
  renderStatusBadge,
  buildAppraisalSlipHtml,
  printHtmlSheet,
  fetchProtectedBlobUrl,
  downloadProtectedFile
} from './api.js';

const state = {
  user: null,
  activeSection: 'dashboard',
  brands: [],
  lines: [],
  bikes: [],
  units: [],
  stores: [],
  orders: [],
  deposits: [],
  payments: [],
  contracts: [],
  accounts: [],
  testDrives: [],
  reviews: [],
  chats: [],
  emails: [],
  vouchers: [],
  appraisals: [],
  settings: {}
};

const SECTION_META = {
  dashboard: ['Tổng quan hệ thống', 'Báo cáo nhanh doanh thu, tồn kho, đơn hàng và email gần nhất'],
  brands: ['Quản lý Hãng xe', 'Thêm, sửa, xóa các hãng sản xuất xe máy'],
  lines: ['Quản lý Dòng xe', 'Phân loại dòng xe và phân khúc (Xe tay ga, Xe số, Xe côn tay, Xe điện)'],
  bikes: ['Quản lý Mẫu xe & Hình ảnh', 'CRUD đầy đủ thông số kỹ thuật, giá niêm yết (bội số 10 VND) và thư viện ảnh'],
  units: ['Quản lý Kho xe cụ thể (Số khung / Biển số)', 'Nhập kho tự bốc số khung & biển số, theo dõi trạng thái từng chiếc'],
  stores: ['Quản lý Hệ thống Cửa hàng', 'Thêm, sửa, bật/tắt trạng thái hoạt động cửa hàng'],
  orders: ['Quản lý Đơn hàng & Hợp đồng Trả góp', 'Xác nhận đơn, lập hợp đồng trả góp 10–50%, ký kích hoạt & bàn giao xe'],
  appraisals: ['Thẩm định Hồ sơ Trả góp', 'Xem hồ sơ CCCD/Thu nhập khách nộp, duyệt đạt điều kiện & in phiếu hẹn'],
  payments: ['Quản lý Đặt cọc & Đối soát Thanh toán', 'Xác nhận phiếu đặt cọc và đối soát giao dịch tiền vào'],
  vouchers: ['Quản lý Voucher / Khuyến mãi', 'Tạo và điều chỉnh mã giảm giá cho khách hàng áp dụng khi thanh toán'],
  accounts: ['Quản lý Tài khoản Khách hàng', 'Xem danh sách tài khoản và khóa/mở khóa khi cần'],
  testdrives: ['Quản lý Lịch lái thử', 'Xác nhận hoặc hoàn thành lịch hẹn lái thử của khách'],
  reviews: ['Kiểm duyệt Đánh giá xe', 'Duyệt hoặc từ chối đánh giá hiển thị ra trang bán hàng'],
  chats: ['Tin nhắn Hỗ trợ Khách hàng', 'Xem hội thoại, phản hồi và đóng hội thoại hỗ trợ'],
  emails: ['Lịch sử Email Hệ thống', 'Tra cứu biên lai xác nhận & email đã gửi từ hệ thống'],
  settings: ['Cấu hình Thương hiệu White-label', 'Đổi tên shop, màu chủ đạo, tiêu đề Hero và thông tin liên hệ không cần sửa code']
};

function openAdminModal(title, html) {
  document.getElementById('admin-modal-title').textContent = title;
  document.getElementById('admin-modal-body').innerHTML = html;
  document.getElementById('admin-modal').classList.remove('hidden');
}

function closeAdminModal() {
  document.getElementById('admin-modal').classList.add('hidden');
}

const isAdmin = () => state.user?.vai_tro === 'admin';

function applyRoleNavVisibility() {
  const adminFlag = isAdmin();
  document.querySelectorAll('[data-admin-only="true"]').forEach(el => {
    el.classList.toggle('hidden', !adminFlag);
  });
}

async function checkAdminSession() {
  if (!getToken()) {
    showLoginGate();
    return false;
  }
  try {
    const res = await apiFetch('/api/auth/admin-check');
    state.user = res.data;
    document.getElementById('admin-login-gate').classList.add('hidden');
    document.getElementById('admin-shell').classList.remove('hidden');
    const roleLabel = state.user.vai_tro === 'admin' ? 'Admin' : 'Nhân viên';
    document.getElementById('admin-user-name').textContent = `${state.user.ho_ten} (${roleLabel})`;
    document.getElementById('admin-user-email').textContent = state.user.email;
    applyRoleNavVisibility();
    return true;
  } catch {
    showLoginGate();
    return false;
  }
}

function showLoginGate() {
  document.getElementById('admin-shell').classList.add('hidden');
  document.getElementById('admin-login-gate').classList.remove('hidden');
}

async function loadCoreLookups() {
  const [brands, lines, bikes, stores, settings] = await Promise.all([
    apiFetch('/api/hang-xe'),
    apiFetch('/api/dong-xe'),
    apiFetch('/api/xe-may/admin/danh-sach'),
    apiFetch('/api/cua-hang/admin/danh-sach'),
    apiFetch('/api/cai-dat')
  ]);
  state.brands = brands.data || [];
  state.lines = lines.data || [];
  state.bikes = bikes.data || [];
  state.stores = stores.data || [];
  state.settings = settings.data || {};
  if (state.settings.ten_thuong_hieu) {
    document.getElementById('admin-brand-name').textContent = `${state.settings.ten_thuong_hieu} Admin`;
  }
  if (state.settings.mau_chu_dao) {
    document.documentElement.style.setProperty('--brand-primary', state.settings.mau_chu_dao);
  }
}

async function switchSection(sec) {
  state.activeSection = sec;
  const [title, sub] = SECTION_META[sec] || ['Quản trị', ''];
  document.getElementById('sec-title').textContent = title;
  document.getElementById('sec-subtitle').textContent = sub;
  document.getElementById('sec-actions').innerHTML = '';

  document.querySelectorAll('.admin-nav-btn').forEach(btn => {
    const active = btn.dataset.sec === sec;
    btn.className = `admin-nav-btn w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 transition ${active ? 'bg-brand text-white font-bold shadow' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`;
  });

  await renderSection();
}

async function renderSection() {
  const content = document.getElementById('admin-content');
  content.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Đang tải dữ liệu...</div>`;

  try {
    await loadCoreLookups();
    const sec = state.activeSection;

    if (sec === 'dashboard') await renderDashboard();
    else if (sec === 'brands') renderBrands();
    else if (sec === 'lines') renderLines();
    else if (sec === 'bikes') renderBikes();
    else if (sec === 'units') await renderUnits();
    else if (sec === 'stores') renderStores();
    else if (sec === 'orders') await renderOrders();
    else if (sec === 'appraisals') await renderAppraisals();
    else if (sec === 'payments') await renderPayments();
    else if (sec === 'vouchers') await renderVouchers();
    else if (sec === 'accounts') await renderAccounts();
    else if (sec === 'testdrives') await renderTestDrives();
    else if (sec === 'reviews') await renderReviews();
    else if (sec === 'chats') await renderChats();
    else if (sec === 'emails') await renderEmails();
    else if (sec === 'settings') renderSettings();
  } catch (err) {
    content.innerHTML = `<div class="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">${escapeHtml(err.message)}</div>`;
  }
}

// ==================== 1. DASHBOARD ====================
async function renderDashboard() {
  const [unitsRes, ordersRes, depositsRes, paymentsRes, emailsRes] = await Promise.all([
    apiFetch('/api/xe-cu-the'),
    apiFetch('/api/don-hang'),
    isAdmin() ? apiFetch('/api/dat-coc') : Promise.resolve({ data: [] }),
    isAdmin() ? apiFetch('/api/thanh-toan') : Promise.resolve({ data: [] }),
    apiFetch('/api/email/lich-su')
  ]);
  const units = unitsRes.data || [];
  const orders = ordersRes.data || [];
  const deposits = depositsRes.data || [];
  const payments = paymentsRes.data || [];
  const emails = emailsRes.data || [];

  const conBan = units.filter(u => u.trang_thai === 'con_ban').length;
  const daCoc = units.filter(u => u.trang_thai === 'da_dat_coc').length;
  const daBan = units.filter(u => u.trang_thai === 'da_ban').length;
  const revenue = payments.filter(p => p.trang_thai === 'thanh_cong').reduce((s, p) => s + Number(p.so_tien || 0), 0);

  if (isAdmin()) {
    document.getElementById('sec-actions').innerHTML = `
      <button type="button" data-xlsx-export="/api/xuat/excel/doanh-thu" data-xlsx-name="bao-cao-doanh-thu.xlsx" class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">📊 Excel Doanh thu</button>
      <button type="button" data-xlsx-export="/api/xuat/excel/ton-kho" data-xlsx-name="bao-cao-ton-kho.xlsx" class="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">📦 Excel Tồn kho</button>
      <button type="button" data-xlsx-export="/api/xuat/excel/cong-no" data-xlsx-name="bao-cao-cong-no.xlsx" class="bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">💳 Excel Công nợ</button>
    `;
    document.querySelectorAll('[data-xlsx-export]').forEach(btn => {
      btn.onclick = async () => {
        try {
          await downloadProtectedFile(btn.dataset.xlsxExport, btn.dataset.xlsxName);
          showToast(`Đã xuất ${btn.dataset.xlsxName}`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });
  }

  document.getElementById('admin-content').innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div class="text-xs font-bold uppercase text-slate-400">Mẫu xe đang kinh doanh</div>
        <div class="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">${state.bikes.length}</div>
        <div class="text-xs text-slate-500 mt-1">${state.brands.length} hãng • ${state.lines.length} dòng xe</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div class="text-xs font-bold uppercase text-slate-400">Kho xe cụ thể</div>
        <div class="text-3xl font-extrabold text-emerald-600 mt-1 tabular-nums">${conBan} sẵn</div>
        <div class="text-xs text-slate-500 mt-1">${daCoc} đang giữ/cọc • ${daBan} đã bán</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div class="text-xs font-bold uppercase text-slate-400">Đơn hàng &amp; Phiếu cọc</div>
        <div class="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">${orders.length} / ${deposits.length}</div>
        <div class="text-xs text-slate-500 mt-1">${orders.filter(o => o.trang_thai === 'cho_xac_nhan').length} đơn chờ xác nhận</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div class="text-xs font-bold uppercase text-slate-400">Tổng thu đã đối soát</div>
        <div class="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">${formatVnd(revenue)}</div>
        <div class="text-xs text-slate-500 mt-1">${payments.filter(p => p.trang_thai === 'cho_thanh_toan').length} giao dịch chờ duyệt</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h3 class="text-sm font-extrabold text-slate-900">Đơn hàng gần nhất</h3>
        <div class="divide-y divide-slate-100 text-xs">
          ${orders.slice(0, 6).map(o => `
            <div class="py-2.5 flex items-center justify-between gap-2">
              <div>
                <span class="font-mono font-bold">#DH-${o.ma_don_hang}</span>
                <span class="text-slate-500 ml-2">${o.hinh_thuc_thanh_toan === 'tra_gop' ? 'Trả góp' : 'Một lần'}</span>
              </div>
              <div class="flex items-center gap-2">
                <strong class="tabular-nums">${formatVnd(o.tong_tien)}</strong>
                ${renderStatusBadge(o.trang_thai)}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h3 class="text-sm font-extrabold text-slate-900">Nhật ký Email thông báo khách hàng (${emails.length})</h3>
        <div class="divide-y divide-slate-100 text-xs">
          ${emails.length === 0 ? '<p class="text-slate-400 py-4">Chưa có email nào được gửi.</p>' : emails.slice(0, 6).map(m => `
            <div class="py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-bold text-slate-900 truncate">${escapeHtml(m.subject)}</div>
                <div class="text-slate-500">${escapeHtml(m.to)} • ${formatDateTime(m.created_at)}</div>
              </div>
              <a href="${escapeHtml(m.local_preview_url)}" target="_blank" class="bg-slate-900 text-white px-2.5 py-1 rounded-lg font-bold shrink-0">Xem ↗</a>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// ==================== 2. BRANDS CRUD ====================
function renderBrands() {
  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-add-brand" class="bg-brand text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow">+ Thêm Hãng xe</button>
  `;
  document.getElementById('btn-add-brand').onclick = () => openBrandForm(null);

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">ID</th>
            <th class="p-4">Tên hãng</th>
            <th class="p-4">Quốc gia</th>
            <th class="p-4">Mô tả</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.brands.map(b => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4 font-mono text-xs text-slate-500">#${b.ma_hang}</td>
              <td class="p-4 font-bold text-slate-900">${escapeHtml(b.ten_hang)}</td>
              <td class="p-4 text-slate-600">${escapeHtml(b.quoc_gia || '—')}</td>
              <td class="p-4 text-slate-500 text-xs max-w-xs truncate">${escapeHtml(b.mo_ta || '—')}</td>
              <td class="p-4 text-right space-x-2">
                <button type="button" data-edit-brand="${b.ma_hang}" class="text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 px-3 py-1.5 rounded-lg">Sửa</button>
                <button type="button" data-del-brand="${b.ma_hang}" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg">Xóa</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-brand]').forEach(btn => {
    btn.onclick = () => openBrandForm(state.brands.find(x => Number(x.ma_hang) === Number(btn.dataset.editBrand)));
  });
  document.querySelectorAll('[data-del-brand]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa hãng xe này?')) return;
      try {
        await apiFetch(`/api/hang-xe/${btn.dataset.delBrand}`, { method: 'DELETE' });
        showToast('Đã xóa hãng xe', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openBrandForm(brand) {
  openAdminModal(brand ? `Sửa hãng: ${brand.ten_hang}` : 'Thêm Hãng xe mới', `
    <form id="form-brand-crud" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tên hãng xe *</label>
        <input type="text" name="ten_hang" required value="${escapeHtml(brand?.ten_hang || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Quốc gia</label>
        <input type="text" name="quoc_gia" value="${escapeHtml(brand?.quoc_gia || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mô tả</label>
        <textarea name="mo_ta" rows="2" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${escapeHtml(brand?.mo_ta || '')}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${brand ? 'Lưu thay đổi' : 'Thêm hãng xe'}</button>
      </div>
    </form>
  `);
  document.getElementById('form-brand-crud').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      ten_hang: fd.get('ten_hang'),
      quoc_gia: fd.get('quoc_gia') || null,
      mo_ta: fd.get('mo_ta') || null
    };
    try {
      if (brand) await apiFetch(`/api/hang-xe/${brand.ma_hang}`, { method: 'PUT', body });
      else await apiFetch('/api/hang-xe', { method: 'POST', body });
      closeAdminModal();
      showToast(brand ? 'Cập nhật hãng xe thành công' : 'Thêm hãng xe thành công', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 3. LINES CRUD ====================
function renderLines() {
  const brandMap = new Map(state.brands.map(b => [Number(b.ma_hang), b.ten_hang]));
  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-add-line" class="bg-brand text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow">+ Thêm Dòng xe</button>
  `;
  document.getElementById('btn-add-line').onclick = () => openLineForm(null);

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">ID</th>
            <th class="p-4">Tên dòng xe</th>
            <th class="p-4">Hãng xe</th>
            <th class="p-4">Phân khúc</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.lines.map(l => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4 font-mono text-xs text-slate-500">#${l.ma_dong}</td>
              <td class="p-4 font-bold text-slate-900">${escapeHtml(l.ten_dong)}</td>
              <td class="p-4 text-slate-700">${escapeHtml(brandMap.get(Number(l.ma_hang)) || `#${l.ma_hang}`)}</td>
              <td class="p-4"><span class="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold">${escapeHtml(l.phan_khuc || '—')}</span></td>
              <td class="p-4 text-right space-x-2">
                <button type="button" data-edit-line="${l.ma_dong}" class="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">Sửa</button>
                <button type="button" data-del-line="${l.ma_dong}" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg">Xóa</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-line]').forEach(btn => {
    btn.onclick = () => openLineForm(state.lines.find(x => Number(x.ma_dong) === Number(btn.dataset.editLine)));
  });
  document.querySelectorAll('[data-del-line]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa dòng xe này?')) return;
      try {
        await apiFetch(`/api/dong-xe/${btn.dataset.delLine}`, { method: 'DELETE' });
        showToast('Đã xóa dòng xe', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openLineForm(line) {
  openAdminModal(line ? `Sửa dòng xe: ${line.ten_dong}` : 'Thêm Dòng xe mới', `
    <form id="form-line-crud" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Hãng xe *</label>
        <select name="ma_hang" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
          ${state.brands.map(b => `<option value="${b.ma_hang}" ${Number(line?.ma_hang) === Number(b.ma_hang) ? 'selected' : ''}>${escapeHtml(b.ten_hang)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tên dòng xe *</label>
        <input type="text" name="ten_dong" required value="${escapeHtml(line?.ten_dong || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Phân khúc</label>
        <select name="phan_khuc" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
          ${['Xe tay ga', 'Xe số', 'Xe côn tay', 'Xe điện'].map(seg => `<option value="${seg}" ${line?.phan_khuc === seg ? 'selected' : ''}>${seg}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mô tả</label>
        <textarea name="mo_ta" rows="2" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${escapeHtml(line?.mo_ta || '')}</textarea>
      </div>
      <div class="flex justify-end pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${line ? 'Lưu thay đổi' : 'Thêm dòng xe'}</button>
      </div>
    </form>
  `);
  document.getElementById('form-line-crud').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      ma_hang: Number(fd.get('ma_hang')),
      ten_dong: fd.get('ten_dong'),
      phan_khuc: fd.get('phan_khuc'),
      mo_ta: fd.get('mo_ta') || null
    };
    try {
      if (line) await apiFetch(`/api/dong-xe/${line.ma_dong}`, { method: 'PUT', body });
      else await apiFetch('/api/dong-xe', { method: 'POST', body });
      closeAdminModal();
      showToast(line ? 'Cập nhật dòng xe thành công' : 'Thêm dòng xe thành công', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 4. BIKES & IMAGES CRUD ====================
function renderBikes() {
  if (isAdmin()) {
    document.getElementById('sec-actions').innerHTML = `
      <button type="button" id="btn-add-bike" class="bg-brand text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow">+ Thêm Mẫu xe mới</button>
    `;
    document.getElementById('btn-add-bike').onclick = () => openBikeForm(null);
  } else {
    document.getElementById('sec-actions').innerHTML = `<span class="text-xs text-slate-500 font-medium">Chế độ Nhân viên: Chỉ quản lý Ảnh xe</span>`;
  }

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Mẫu xe</th>
            <th class="p-4">Hãng / Dòng</th>
            <th class="p-4">Giá niêm yết</th>
            <th class="p-4">Kho thực tế</th>
            <th class="p-4">Trạng thái</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.bikes.map(b => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4">
                <div class="flex items-center gap-3">
                  <img src="${escapeHtml(b.anh_dai_dien)}" class="w-14 h-10 object-cover rounded-lg bg-slate-100 border border-slate-200 shrink-0" />
                  <div>
                    <div class="font-bold text-slate-900">${escapeHtml(b.ten_phien_ban)}</div>
                    <div class="text-xs text-slate-500">#${b.ma_xe} • ${b.loai_xe === 'xe_dien' ? 'Xe điện' : 'Xe xăng'} • ${b.nam_san_xuat || 2026}</div>
                  </div>
                </div>
              </td>
              <td class="p-4 text-xs">
                <div class="font-semibold text-slate-800">${escapeHtml(b.ten_hang || '—')}</div>
                <div class="text-slate-500">${escapeHtml(b.ten_dong || '—')} (${escapeHtml(b.phan_khuc || '')})</div>
              </td>
              <td class="p-4 font-extrabold text-rose-600 tabular-nums whitespace-nowrap">${formatVnd(b.gia_niem_yet)}</td>
              <td class="p-4 text-xs">
                <span class="font-bold text-emerald-700">${b.thong_ke_kho?.con_ban ?? b.so_luong_ton} sẵn</span>
                <span class="text-slate-400"> / ${b.thong_ke_kho?.da_dat_coc ?? 0} giữ / ${b.thong_ke_kho?.da_ban ?? 0} bán</span>
              </td>
              <td class="p-4">${renderStatusBadge(b.trang_thai)}</td>
              <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                <button type="button" data-bike-imgs="${b.ma_xe}" class="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1.5 rounded-lg">Ảnh (${(b.danh_sach_anh || []).length})</button>
                ${isAdmin() ? `
                  <button type="button" data-edit-bike="${b.ma_xe}" class="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-lg">Sửa</button>
                  <button type="button" data-del-bike="${b.ma_xe}" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg">Xóa</button>
                ` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-bike]').forEach(btn => {
    btn.onclick = () => openBikeForm(state.bikes.find(x => Number(x.ma_xe) === Number(btn.dataset.editBike)));
  });
  document.querySelectorAll('[data-bike-imgs]').forEach(btn => {
    btn.onclick = () => openBikeImagesModal(Number(btn.dataset.bikeImgs));
  });
  document.querySelectorAll('[data-del-bike]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa mẫu xe này? (Không thể xóa nếu đã có xe cụ thể hoặc đơn hàng)')) return;
      try {
        await apiFetch(`/api/xe-may/${btn.dataset.delBike}`, { method: 'DELETE' });
        showToast('Đã xóa mẫu xe', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openBikeForm(bike) {
  openAdminModal(bike ? `Sửa mẫu xe: ${bike.ten_phien_ban}` : 'Thêm Mẫu xe mới', `
    <form id="form-bike-crud" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Dòng xe *</label>
          <select name="ma_dong" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            ${state.lines.map(l => `<option value="${l.ma_dong}" ${Number(bike?.ma_dong) === Number(l.ma_dong) ? 'selected' : ''}>${escapeHtml(l.ten_dong)} (${escapeHtml(l.phan_khuc || '')})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tên phiên bản *</label>
          <input type="text" name="ten_phien_ban" required value="${escapeHtml(bike?.ten_phien_ban || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Loại nhiên liệu</label>
          <select name="loai_xe" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="xe_xang" ${bike?.loai_xe !== 'xe_dien' ? 'selected' : ''}>Xe xăng</option>
            <option value="xe_dien" ${bike?.loai_xe === 'xe_dien' ? 'selected' : ''}>Xe điện</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Giá niêm yết (VND, chia hết cho 10) *</label>
          <input type="number" step="10" min="1000000" name="gia_niem_yet" required value="${bike ? Math.round(Number(bike.gia_niem_yet)) : 32500000}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Trạng thái bán</label>
          <select name="trang_thai" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="dang_ban" ${!bike || bike.trang_thai === 'dang_ban' ? 'selected' : ''}>Đang bán</option>
            <option value="tam_an" ${bike?.trang_thai === 'tam_an' ? 'selected' : ''}>Tạm ẩn</option>
            <option value="ngung_ban" ${bike?.trang_thai === 'ngung_ban' ? 'selected' : ''}>Ngừng bán</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Năm SX</label>
          <input type="number" name="nam_san_xuat" value="${bike?.nam_san_xuat || 2026}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Màu sắc</label>
          <input type="text" name="mau_sac" value="${escapeHtml(bike?.mau_sac || '')}" placeholder="Trắng / Đen" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Dung tích (cc)</label>
          <input type="number" name="dung_tich_xi_lanh_cc" value="${bike?.dung_tich_xi_lanh_cc || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Hộp số</label>
          <input type="text" name="hop_so" value="${escapeHtml(bike?.hop_so || '')}" placeholder="Vô cấp CVT / 6 cấp" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pin (kWh) — Xe điện</label>
          <input type="number" step="0.1" name="dung_luong_pin_kwh" value="${bike?.dung_luong_pin_kwh || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Quãng đường (km)</label>
          <input type="number" name="quang_duong_km" value="${bike?.quang_duong_km || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mô tả chi tiết</label>
        <textarea name="mo_ta" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(bike?.mo_ta || '')}</textarea>
      </div>

      <div class="flex justify-end pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${bike ? 'Lưu cập nhật' : 'Tạo mẫu xe'}</button>
      </div>
    </form>
  `);

  document.getElementById('form-bike-crud').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const numOrNull = (v) => (v === '' || v === null ? null : Number(v));
    const body = {
      ma_dong: Number(fd.get('ma_dong')),
      ten_phien_ban: fd.get('ten_phien_ban'),
      loai_xe: fd.get('loai_xe'),
      gia_niem_yet: Number(fd.get('gia_niem_yet')),
      trang_thai: fd.get('trang_thai'),
      nam_san_xuat: numOrNull(fd.get('nam_san_xuat')),
      mau_sac: fd.get('mau_sac') || null,
      dung_tich_xi_lanh_cc: numOrNull(fd.get('dung_tich_xi_lanh_cc')),
      hop_so: fd.get('hop_so') || null,
      dung_luong_pin_kwh: numOrNull(fd.get('dung_luong_pin_kwh')),
      quang_duong_km: numOrNull(fd.get('quang_duong_km')),
      mo_ta: fd.get('mo_ta') || null
    };
    try {
      if (bike) await apiFetch(`/api/xe-may/${bike.ma_xe}`, { method: 'PUT', body });
      else await apiFetch('/api/xe-may', { method: 'POST', body });
      closeAdminModal();
      showToast(bike ? 'Đã cập nhật mẫu xe' : 'Đã thêm mẫu xe mới', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

async function openBikeImagesModal(maXe) {
  const res = await apiFetch(`/api/tien-ich/hinh-anh/${maXe}`);
  const imgs = res.data || [];
  const bike = state.bikes.find(b => Number(b.ma_xe) === Number(maXe));

  openAdminModal(`Hình ảnh: ${bike?.ten_phien_ban || `#${maXe}`}`, `
    <div class="space-y-4">
      <form id="form-upload-bike-img" class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <label class="text-xs font-bold text-slate-800">Tải ảnh từ máy lên Server (JPG, PNG, WEBP ≤ 5MB)</label>
          <label class="inline-flex items-center gap-1.5 text-xs text-slate-700 font-medium cursor-pointer">
            <input type="checkbox" name="anh_dai_dien" class="rounded border-slate-300" />
            Đặt làm ảnh đại diện
          </label>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input type="file" id="input-upload-bike-file" name="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" required class="flex-1 min-w-[200px] text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-900 file:text-white hover:file:bg-slate-800" />
          <img id="upload-bike-preview" class="hidden w-14 h-10 object-cover rounded-lg border border-slate-300 bg-white" alt="Preview" />
          <button type="submit" id="btn-upload-bike-submit" class="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0 transition">⬆️ Tải ảnh lên</button>
        </div>
      </form>
      <form id="form-add-bike-img" class="flex gap-2">
        <input type="text" name="duong_dan_anh" required placeholder="Hoặc dán URL: /assets/images/bikes/... hoặc https://..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        <button type="submit" class="bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0">+ Thêm URL</button>
      </form>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${imgs.length === 0 ? '<p class="text-xs text-slate-500 col-span-full">Chưa có ảnh nào.</p>' : imgs.map(img => `
          <div class="rounded-2xl border border-slate-200 p-3 flex items-center gap-3 bg-slate-50">
            <img src="${escapeHtml(img.duong_dan_anh)}" class="w-20 h-14 object-cover rounded-xl bg-white border" />
            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="text-[11px] text-slate-500 truncate">${escapeHtml(img.duong_dan_anh)}</div>
              <div class="flex items-center gap-2">
                ${img.anh_dai_dien
                  ? '<span class="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Ảnh đại diện</span>'
                  : `<button type="button" data-set-cover="${img.ma_anh}" class="text-[11px] font-bold text-sky-700 hover:underline">Đặt làm đại diện</button>`}
                <button type="button" data-del-img="${img.ma_anh}" class="text-[11px] font-bold text-rose-600 hover:underline">Xóa</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `);

  const fileInp = document.getElementById('input-upload-bike-file');
  const previewImg = document.getElementById('upload-bike-preview');
  let previewObjectUrl = null;
  const revokePreview = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  };
  fileInp?.addEventListener('change', () => {
    revokePreview();
    const f = fileInp.files?.[0];
    if (!f) {
      previewImg?.classList.add('hidden');
      return;
    }
    previewObjectUrl = URL.createObjectURL(f);
    if (previewImg) {
      previewImg.src = previewObjectUrl;
      previewImg.classList.remove('hidden');
    }
  });
  document.getElementById('admin-modal-close')?.addEventListener('click', revokePreview, { once: true });

  document.getElementById('form-upload-bike-img').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = fileInp?.files?.[0];
    if (!f) return showToast('Vui lòng chọn file ảnh', 'error');
    const fd = new FormData();
    fd.append('ma_xe', String(maXe));
    fd.append('file', f);
    if (form.anh_dai_dien?.checked) fd.append('anh_dai_dien', 'true');
    const submitBtn = document.getElementById('btn-upload-bike-submit');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await apiFetch('/api/tien-ich/hinh-anh/upload', { method: 'POST', body: fd });
      revokePreview();
      showToast('Đã tải ảnh lên server thành công', 'success');
      await openBikeImagesModal(maXe);
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  };

  document.getElementById('form-add-bike-img').onsubmit = async (e) => {
    e.preventDefault();
    const url = new FormData(e.target).get('duong_dan_anh');
    try {
      await apiFetch('/api/tien-ich/hinh-anh', { method: 'POST', body: { ma_xe: maXe, duong_dan_anh: url } });
      revokePreview();
      showToast('Đã thêm ảnh xe', 'success');
      await openBikeImagesModal(maXe);
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
  document.querySelectorAll('[data-set-cover]').forEach(btn => {
    btn.onclick = async () => {
      await apiFetch(`/api/tien-ich/hinh-anh/${btn.dataset.setCover}/dai-dien`, { method: 'PATCH' });
      revokePreview();
      await openBikeImagesModal(maXe);
      renderSection();
    };
  });
  document.querySelectorAll('[data-del-img]').forEach(btn => {
    btn.onclick = async () => {
      await apiFetch(`/api/tien-ich/hinh-anh/${btn.dataset.delImg}`, { method: 'DELETE' });
      revokePreview();
      await openBikeImagesModal(maXe);
      renderSection();
    };
  });
}

// ==================== 5. UNITS (XE CU THE) CRUD ====================
async function renderUnits() {
  const res = await apiFetch('/api/xe-cu-the');
  state.units = res.data || [];
  const bikeMap = new Map(state.bikes.map(b => [Number(b.ma_xe), b.ten_phien_ban]));
  const storeMap = new Map(state.stores.map(s => [Number(s.ma_cua_hang), s.ten_cua_hang]));

  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-add-unit" class="bg-brand text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow">+ Nhập kho xe (Tự bốc số khung)</button>
  `;
  document.getElementById('btn-add-unit').onclick = () => openUnitForm(null);

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">ID</th>
            <th class="p-4">Mẫu xe</th>
            <th class="p-4">Cửa hàng</th>
            <th class="p-4">Số khung / Số máy / Biển số</th>
            <th class="p-4">Trạng thái</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.units.map(u => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4 font-mono text-xs text-slate-500">#${u.ma_xe_cu_the}</td>
              <td class="p-4 font-bold text-slate-900">${escapeHtml(bikeMap.get(Number(u.ma_xe)) || `#${u.ma_xe}`)}</td>
              <td class="p-4 text-xs text-slate-600">${escapeHtml(storeMap.get(Number(u.ma_cua_hang)) || '—')}</td>
              <td class="p-4 text-xs font-mono">
                <div class="font-bold text-slate-900">SK: ${escapeHtml(u.so_khung)}</div>
                <div class="text-slate-500">SM: ${escapeHtml(u.so_may || '—')} • BS: ${escapeHtml(u.bien_so || '—')}</div>
              </td>
              <td class="p-4">${renderStatusBadge(u.trang_thai)}</td>
              <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                <button type="button" data-edit-unit="${u.ma_xe_cu_the}" class="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">Sửa</button>
                ${isAdmin() && u.trang_thai === 'con_ban' ? `<button type="button" data-del-unit="${u.ma_xe_cu_the}" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg">Xóa</button>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-unit]').forEach(btn => {
    btn.onclick = () => openUnitForm(state.units.find(x => Number(x.ma_xe_cu_the) === Number(btn.dataset.editUnit)));
  });
  document.querySelectorAll('[data-del-unit]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa xe cụ thể khỏi kho?')) return;
      try {
        await apiFetch(`/api/xe-cu-the/${btn.dataset.delUnit}`, { method: 'DELETE' });
        showToast('Đã xóa xe cụ thể', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openUnitForm(unit) {
  const locked = unit && unit.trang_thai !== 'con_ban';
  openAdminModal(unit ? `Sửa xe cụ thể #${unit.ma_xe_cu_the}` : 'Nhập kho xe mới (Tự bốc số khung & biển số)', `
    <form id="form-unit-crud" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mẫu xe *</label>
        <select name="ma_xe" ${locked ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          ${state.bikes.map(b => `<option value="${b.ma_xe}" ${Number(unit?.ma_xe) === Number(b.ma_xe) ? 'selected' : ''}>${escapeHtml(b.ten_phien_ban)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Cửa hàng *</label>
        <select name="ma_cua_hang" ${locked ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          ${state.stores.filter(s => s.trang_thai === 'hoat_dong').map(s => `<option value="${s.ma_cua_hang}" ${Number(unit?.ma_cua_hang) === Number(s.ma_cua_hang) ? 'selected' : ''}>${escapeHtml(s.ten_cua_hang)}</option>`).join('')}
        </select>
      </div>
      ${unit ? `
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Số khung</label>
            <input type="text" name="so_khung" ${locked ? 'disabled' : ''} value="${escapeHtml(unit.so_khung)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Biển số</label>
            <input type="text" name="bien_so" value="${escapeHtml(unit.bien_so || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
        </div>
      ` : ''}
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Số máy</label>
        <input type="text" name="so_may" value="${escapeHtml(unit?.so_may || '')}" placeholder="Ví dụ: ENG2026001" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú</label>
        <input type="text" name="ghi_chu" value="${escapeHtml(unit?.ghi_chu || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div class="flex justify-end pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${unit ? 'Lưu thay đổi' : 'Nhập kho ngay'}</button>
      </div>
    </form>
  `);
  document.getElementById('form-unit-crud').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      if (unit) {
        const body = {
          so_may: fd.get('so_may') || null,
          bien_so: fd.get('bien_so') || null,
          ghi_chu: fd.get('ghi_chu') || null
        };
        if (!locked) {
          body.ma_xe = Number(fd.get('ma_xe'));
          body.ma_cua_hang = Number(fd.get('ma_cua_hang'));
          body.so_khung = fd.get('so_khung');
        }
        await apiFetch(`/api/xe-cu-the/${unit.ma_xe_cu_the}`, { method: 'PUT', body });
      } else {
        await apiFetch('/api/xe-cu-the', {
          method: 'POST',
          body: {
            ma_xe: Number(fd.get('ma_xe')),
            ma_cua_hang: Number(fd.get('ma_cua_hang')),
            so_may: fd.get('so_may') || null,
            ghi_chu: fd.get('ghi_chu') || null
          }
        });
      }
      closeAdminModal();
      showToast(unit ? 'Cập nhật xe cụ thể thành công' : 'Đã nhập kho & bốc số khung thành công', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 6. STORES CRUD ====================
function renderStores() {
  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-add-store" class="bg-brand text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow">+ Thêm Cửa hàng</button>
  `;
  document.getElementById('btn-add-store').onclick = () => openStoreForm(null);

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">ID</th>
            <th class="p-4">Tên cửa hàng</th>
            <th class="p-4">Địa chỉ</th>
            <th class="p-4">SĐT</th>
            <th class="p-4">Admin QL</th>
            <th class="p-4">Trạng thái</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.stores.map(s => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4 font-mono text-xs text-slate-500">#${s.ma_cua_hang}</td>
              <td class="p-4 font-bold text-slate-900">${escapeHtml(s.ten_cua_hang)}</td>
              <td class="p-4 text-xs text-slate-600">${escapeHtml(s.dia_chi)}</td>
              <td class="p-4 text-xs">${escapeHtml(s.so_dien_thoai || '—')}</td>
              <td class="p-4 font-mono text-xs">#${s.ma_admin}</td>
              <td class="p-4">${renderStatusBadge(s.trang_thai)}</td>
              <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                <button type="button" data-edit-store="${s.ma_cua_hang}" class="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1.5 rounded-lg">Sửa</button>
                <button type="button" data-toggle-store="${s.ma_cua_hang}" data-next-st="${s.trang_thai === 'hoat_dong' ? 'ngung_hoat_dong' : 'hoat_dong'}" class="text-xs font-bold bg-amber-50 text-amber-800 px-2.5 py-1.5 rounded-lg">
                  ${s.trang_thai === 'hoat_dong' ? 'Tạm ngừng' : 'Kích hoạt'}
                </button>
                <button type="button" data-del-store="${s.ma_cua_hang}" class="text-xs font-bold text-rose-600 px-2.5 py-1.5 rounded-lg">Xóa</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-store]').forEach(btn => {
    btn.onclick = () => openStoreForm(state.stores.find(x => Number(x.ma_cua_hang) === Number(btn.dataset.editStore)));
  });
  document.querySelectorAll('[data-toggle-store]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/cua-hang/${btn.dataset.toggleStore}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: btn.dataset.nextSt }
        });
        showToast('Đã cập nhật trạng thái cửa hàng', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
  document.querySelectorAll('[data-del-store]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa cửa hàng?')) return;
      try {
        await apiFetch(`/api/cua-hang/${btn.dataset.delStore}`, { method: 'DELETE' });
        showToast('Đã xóa cửa hàng', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openStoreForm(store) {
  openAdminModal(store ? `Sửa cửa hàng: ${store.ten_cua_hang}` : 'Thêm Cửa hàng mới', `
    <form id="form-store-crud" class="space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tên cửa hàng *</label>
        <input type="text" name="ten_cua_hang" required value="${escapeHtml(store?.ten_cua_hang || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ *</label>
        <input type="text" name="dia_chi" required value="${escapeHtml(store?.dia_chi || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
          <input type="text" name="so_dien_thoai" value="${escapeHtml(store?.so_dien_thoai || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mã Admin phụ trách *</label>
          <input type="number" name="ma_admin" required value="${store?.ma_admin || state.user.ma_tai_khoan}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div class="flex justify-end pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${store ? 'Lưu thay đổi' : 'Thêm cửa hàng'}</button>
      </div>
    </form>
  `);
  document.getElementById('form-store-crud').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      ten_cua_hang: fd.get('ten_cua_hang'),
      dia_chi: fd.get('dia_chi'),
      so_dien_thoai: fd.get('so_dien_thoai') || null,
      ma_admin: Number(fd.get('ma_admin'))
    };
    try {
      if (store) await apiFetch(`/api/cua-hang/${store.ma_cua_hang}`, { method: 'PUT', body });
      else await apiFetch('/api/cua-hang', { method: 'POST', body });
      closeAdminModal();
      showToast(store ? 'Đã cập nhật cửa hàng' : 'Đã thêm cửa hàng', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 7. ORDERS & INSTALLMENT CONTRACTS ====================
async function renderOrders() {
  const [ordersRes, contractsRes] = await Promise.all([
    apiFetch('/api/don-hang'),
    apiFetch('/api/hop-dong-tra-gop')
  ]);
  const orders = ordersRes.data || [];
  const contracts = contractsRes.data || [];
  const contractByOrder = new Map(contracts.map(c => [Number(c.ma_don_hang), c]));
  const bikeMap = new Map(state.bikes.map(b => [Number(b.ma_xe), b.ten_phien_ban]));

  const nextTransitions = {
    cho_xac_nhan: ['da_xac_nhan', 'da_huy'],
    da_xac_nhan: ['dang_xu_ly', 'da_huy'],
    dang_xu_ly: ['hoan_thanh', 'da_huy'],
    hoan_thanh: [],
    da_huy: []
  };

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Đơn hàng</th>
            <th class="p-4">Mẫu xe / Hình thức</th>
            <th class="p-4">Tổng tiền</th>
            <th class="p-4">Trạng thái</th>
            <th class="p-4">Hợp đồng trả góp</th>
            <th class="p-4 text-right">Cập nhật trạng thái</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${orders.map(o => {
            const c = contractByOrder.get(Number(o.ma_don_hang));
            const nexts = nextTransitions[o.trang_thai] || [];
            return `
              <tr class="hover:bg-slate-50/70">
                <td class="p-4">
                  <div class="font-mono font-bold text-slate-900">#DH-${o.ma_don_hang}</div>
                  <div class="text-xs text-slate-500">KH #${o.ma_tai_khoan} • Xe cụ thể #${o.ma_xe_cu_the}</div>
                  <div class="text-[11px] text-slate-400">${formatDateTime(o.ngay_dat)}</div>
                </td>
                <td class="p-4 text-xs">
                  <div class="font-bold text-slate-900">${escapeHtml(bikeMap.get(Number(o.ma_xe)) || `#${o.ma_xe}`)}</div>
                  <div class="text-slate-500">${o.hinh_thuc_thanh_toan === 'tra_gop' ? `Trả góp ${o.tong_so_ky} kỳ (${o.ty_le_tra_truoc || 10}%)` : 'Thanh toán 1 lần'}</div>
                </td>
                <td class="p-4 font-extrabold text-rose-600 tabular-nums">${formatVnd(o.tong_tien)}</td>
                <td class="p-4">${renderStatusBadge(o.trang_thai)}</td>
                <td class="p-4 text-xs space-y-1">
                  ${o.hinh_thuc_thanh_toan !== 'tra_gop' ? '<span class="text-slate-400">—</span>' : !c ? (isAdmin() ? `
                    <button type="button" data-create-contract="${o.ma_don_hang}" class="bg-sky-600 text-white font-bold px-2.5 py-1 rounded-lg">Lập hợp đồng</button>
                  ` : '<span class="text-slate-400">Chờ Admin lập HĐ</span>') : `
                    <div><strong class="font-mono">${escapeHtml(c.so_hop_dong)}</strong> ${renderStatusBadge(c.trang_thai)}</div>
                    <div class="flex flex-wrap gap-1 pt-1">
                      <button type="button" data-view-contract="${c.ma_hop_dong}" class="bg-sky-50 text-sky-700 border border-sky-200 font-bold px-2 py-1 rounded">Lịch &amp; Công nợ</button>
                      <button type="button" data-pdf-contract="${c.ma_hop_dong}" class="bg-rose-50 text-rose-700 border border-rose-200 font-bold px-2 py-1 rounded">PDF Hợp đồng</button>
                      ${isAdmin() && c.trang_thai === 'cho_ky' ? `<button type="button" data-sign-contract="${c.ma_hop_dong}" class="bg-emerald-600 text-white font-bold px-2 py-1 rounded">Ký kích hoạt</button>` : ''}
                      ${isAdmin() && c.trang_thai === 'dang_hieu_luc' ? `<button type="button" data-settle-contract="${c.ma_hop_dong}" class="bg-slate-900 text-white font-bold px-2 py-1 rounded">Tất toán</button>` : ''}
                    </div>
                  `}
                </td>
                <td class="p-4 text-right space-x-1 whitespace-nowrap">
                  <button type="button" data-pdf-order="${o.ma_don_hang}" class="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200">PDF Hóa đơn</button>
                  ${nexts.filter(st => isAdmin() || st !== 'da_huy').map(st => `
                    <button type="button" data-order-st="${o.ma_don_hang}" data-next="${st}" class="text-xs font-bold px-2.5 py-1.5 rounded-lg ${st === 'da_huy' ? 'bg-rose-50 text-rose-700' : st === 'hoan_thanh' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}">
                      ${st === 'da_xac_nhan' ? 'Xác nhận' : st === 'dang_xu_ly' ? 'Xử lý' : st === 'hoan_thanh' ? 'Bàn giao xe' : 'Hủy đơn'}
                    </button>
                  `).join('') || '<span class="text-xs text-slate-400">Đã khóa</span>'}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-order-st]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/don-hang/${btn.dataset.orderSt}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: btn.dataset.next }
        });
        showToast('Cập nhật trạng thái đơn hàng thành công', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-create-contract]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch('/api/hop-dong-tra-gop', {
          method: 'POST',
          body: { ma_don_hang: Number(btn.dataset.createContract) }
        });
        showToast('Đã tạo hợp đồng & lịch trả góp thành công', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-sign-contract]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/hop-dong-tra-gop/${btn.dataset.signContract}/ky`, { method: 'PATCH', body: {} });
        showToast('Ký kích hoạt hợp đồng thành công', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-view-contract]').forEach(btn => {
    btn.onclick = async () => {
      try {
        const cid = Number(btn.dataset.viewContract);
        const contract = contracts.find(x => Number(x.ma_hop_dong) === cid);
        const res = await apiFetch(`/api/lich-tra-gop/hop-dong/${cid}`);
        const schedule = res.data || [];
        const debt = res.cong_no;
        openAdminModal(`Chi tiết Trả góp — ${escapeHtml(contract?.so_hop_dong || `#${cid}`)}`, `
          <div class="space-y-4">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div class="text-slate-500">Tổng gốc phải trả</div>
                <div class="font-extrabold text-slate-900 mt-0.5 tabular-nums">${formatVnd(debt?.tong_goc_phai_tra ?? contract?.du_no_ban_dau ?? 0)}</div>
              </div>
              <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div class="text-emerald-700">Gốc đã trả</div>
                <div class="font-extrabold text-emerald-900 mt-0.5 tabular-nums">${formatVnd(debt?.tong_goc_da_tra ?? 0)}</div>
              </div>
              <div class="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <div class="text-sky-700">Lãi đã trả</div>
                <div class="font-extrabold text-sky-900 mt-0.5 tabular-nums">${formatVnd(debt?.tong_lai_da_tra ?? 0)}</div>
              </div>
              <div class="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <div class="text-rose-700">Dư nợ gốc còn lại</div>
                <div class="font-extrabold text-rose-700 mt-0.5 tabular-nums">${formatVnd(debt?.du_no_goc ?? 0)}</div>
              </div>
            </div>
            <div class="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
              <table class="w-full text-xs text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                  <tr><th class="p-2.5">Kỳ</th><th class="p-2.5">Hạn trả</th><th class="p-2.5">Tiền gốc</th><th class="p-2.5">Tiền lãi</th><th class="p-2.5">Tổng kỳ</th><th class="p-2.5">Trạng thái</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${schedule.map(k => `
                    <tr>
                      <td class="p-2.5 font-bold">Kỳ ${k.so_ky}</td>
                      <td class="p-2.5">${formatDate(k.ngay_den_han)}</td>
                      <td class="p-2.5 tabular-nums">${formatVnd(k.tien_goc)}</td>
                      <td class="p-2.5 tabular-nums">${formatVnd(k.tien_lai)}</td>
                      <td class="p-2.5 font-bold tabular-nums">${formatVnd(k.so_tien_phai_tra)}</td>
                      <td class="p-2.5">${renderStatusBadge(k.trang_thai)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-settle-contract]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/hop-dong-tra-gop/${btn.dataset.settleContract}/tat-toan`, { method: 'PATCH', body: {} });
        showToast('Tất toán hợp đồng trả góp thành công', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-pdf-order]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await downloadProtectedFile(`/api/xuat/pdf/hoa-don/${btn.dataset.pdfOrder}`, `hoa-don-DH-${btn.dataset.pdfOrder}.pdf`);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-pdf-contract]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await downloadProtectedFile(`/api/xuat/pdf/hop-dong/${btn.dataset.pdfContract}`, `hop-dong-${btn.dataset.pdfContract}.pdf`);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

// ==================== 8. DEPOSITS & PAYMENTS ====================
async function renderPayments() {
  const [depRes, payRes] = await Promise.all([apiFetch('/api/dat-coc'), apiFetch('/api/thanh-toan')]);
  const deposits = depRes.data || [];
  const payments = payRes.data || [];

  document.getElementById('admin-content').innerHTML = `
    <div class="space-y-6">
      <!-- Pending & Recent Payments -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span class="font-extrabold text-sm text-slate-900">Đối soát Giao dịch Thanh toán (${payments.length})</span>
          <button type="button" id="btn-payos-reconcile" class="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">🔄 Đối soát PayOS ngay</button>
        </div>
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="p-4">Mã TT</th>
              <th class="p-4">Đối tượng / Loại</th>
              <th class="p-4">Số tiền</th>
              <th class="p-4">Phương thức</th>
              <th class="p-4">Trạng thái</th>
              <th class="p-4 text-right">Đối soát</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${payments.map(p => `
              <tr>
                <td class="p-4 font-mono text-xs font-bold">#TT-${p.ma_thanh_toan}</td>
                <td class="p-4 text-xs">
                  <div class="font-bold">${p.ma_don_hang ? `Đơn #DH-${p.ma_don_hang}` : `Phiếu cọc #DC-${p.ma_dat_coc}`}</div>
                  <div class="text-slate-500">${escapeHtml(p.loai_thanh_toan)}</div>
                </td>
                <td class="p-4 font-extrabold text-rose-600 tabular-nums">${formatVnd(p.so_tien)}</td>
                <td class="p-4 text-xs">${escapeHtml(p.phuong_thuc)}</td>
                <td class="p-4">${renderStatusBadge(p.trang_thai)}</td>
                <td class="p-4 text-right space-x-1 whitespace-nowrap">
                  ${p.trang_thai === 'cho_thanh_toan' ? `
                    <button type="button" data-approve-pay="${p.ma_thanh_toan}" class="bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Xác nhận thu tiền</button>
                    <button type="button" data-fail-pay="${p.ma_thanh_toan}" class="bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1.5 rounded-lg">Từ chối</button>
                  ` : `<span class="text-xs font-mono text-slate-400">${escapeHtml(p.ma_giao_dich || 'Đã xử lý')}</span>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Deposits Table -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span class="font-extrabold text-sm text-slate-900">Danh sách Phiếu Đặt cọc 10% (${deposits.length})</span>
          <button type="button" id="btn-sweep-expired-deposits" class="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">⏱️ Quét &amp; Hủy cọc quá hạn</button>
        </div>
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="p-4">Mã cọc</th>
              <th class="p-4">KH / Xe</th>
              <th class="p-4">Tiền cọc</th>
              <th class="p-4">Hạn giữ xe</th>
              <th class="p-4">Trạng thái</th>
              <th class="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${deposits.map(d => {
              const expired = d.han_giu_xe && ['cho_xac_nhan', 'da_xac_nhan'].includes(d.trang_thai) && new Date(d.han_giu_xe) <= new Date();
              return `
              <tr>
                <td class="p-4 font-mono text-xs font-bold">#DC-${d.ma_dat_coc}</td>
                <td class="p-4 text-xs">KH #${d.ma_tai_khoan} • Mẫu #${d.ma_xe} • Xe #${d.ma_xe_cu_the}</td>
                <td class="p-4 font-bold tabular-nums">${formatVnd(d.so_tien_coc)}</td>
                <td class="p-4 text-xs ${expired ? 'text-rose-600 font-bold' : 'text-slate-500'}">${d.han_giu_xe ? escapeHtml(formatDateTime(d.han_giu_xe)) : '—'}${expired ? ' (Quá hạn)' : ''}</td>
                <td class="p-4">${renderStatusBadge(d.trang_thai)}</td>
                <td class="p-4 text-right space-x-1">
                  <button type="button" data-pdf-deposit="${d.ma_dat_coc}" class="bg-slate-100 text-slate-800 text-xs font-bold px-2.5 py-1.5 rounded-lg">PDF Phiếu cọc</button>
                  ${d.trang_thai === 'cho_xac_nhan' ? `<button type="button" data-confirm-dep="${d.ma_dat_coc}" class="bg-slate-900 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg">Xác nhận</button>` : ''}
                  ${['cho_xac_nhan', 'da_xac_nhan'].includes(d.trang_thai) ? `<button type="button" data-cancel-dep-adm="${d.ma_dat_coc}" class="bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1.5 rounded-lg">Hủy cọc</button>` : ''}
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-approve-pay]').forEach(btn => {
    btn.onclick = async () => {
      const code = prompt('Nhập mã giao dịch ngân hàng/phiếu thu (tùy chọn):', `TXN-${btn.dataset.approvePay}-${Date.now().toString().slice(-4)}`);
      if (code === null) return;
      try {
        await apiFetch(`/api/thanh-toan/${btn.dataset.approvePay}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: 'thanh_cong', ma_giao_dich: code.trim() || undefined }
        });
        showToast('Đã xác nhận thanh toán thành công & gửi biên lai Email!', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-fail-pay]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/thanh-toan/${btn.dataset.failPay}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: 'that_bai' }
        });
        showToast('Đã đánh dấu giao dịch thất bại', 'info');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  const payosBtn = document.getElementById('btn-payos-reconcile');
  if (payosBtn) {
    payosBtn.onclick = async () => {
      payosBtn.disabled = true;
      try {
        const r = await apiFetch('/api/thanh-toan/gateway/payos-doi-soat', { method: 'POST', body: {} });
        const d = r.data || {};
        if (d.skipped) {
          showToast(d.reason || 'Bỏ qua đối soát PayOS', 'info');
        } else {
          showToast(`Đã kiểm tra ${d.checked || 0} giao dịch PayOS: xác nhận ${d.confirmed || 0}, giải phóng ${d.released || 0}`, (d.confirmed || 0) > 0 ? 'success' : 'info');
          if ((d.confirmed || 0) > 0 || (d.released || 0) > 0) renderSection();
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        payosBtn.disabled = false;
      }
    };
  }

  const sweepBtn = document.getElementById('btn-sweep-expired-deposits');
  if (sweepBtn) {
    sweepBtn.onclick = async () => {
      sweepBtn.disabled = true;
      try {
        const r = await apiFetch('/api/dat-coc/quet-qua-han', { method: 'POST', body: {} });
        const cnt = r.data?.cancelled_count || 0;
        showToast(cnt > 0 ? `Đã hủy ${cnt} phiếu cọc quá hạn & giải phóng xe` : 'Không có phiếu cọc quá hạn nào cần hủy', cnt > 0 ? 'success' : 'info');
        if (cnt > 0) renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        sweepBtn.disabled = false;
      }
    };
  }

  document.querySelectorAll('[data-pdf-deposit]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await downloadProtectedFile(`/api/xuat/pdf/phieu-coc/${btn.dataset.pdfDeposit}`, `phieu-coc-DC-${btn.dataset.pdfDeposit}.pdf`);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-confirm-dep]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/dat-coc/${btn.dataset.confirmDep}/xac-nhan`, { method: 'PATCH' });
        showToast('Đã xác nhận phiếu đặt cọc', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-cancel-dep-adm]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/dat-coc/${btn.dataset.cancelDepAdm}/huy`, { method: 'PATCH' });
        showToast('Đã hủy phiếu đặt cọc', 'info');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

// ==================== 9. BASIC SECONDARY MODULES ====================
async function renderAccounts() {
  const [res, rolesRes] = await Promise.all([
    apiFetch('/api/quan-ly/tai-khoan'),
    apiFetch('/api/quan-ly/vai-tro')
  ]);
  const rows = res.data || [];
  const roles = rolesRes.data || [];
  const roleMap = new Map(roles.map(r => [Number(r.ma_vai_tro), r.ten_vai_tro]));
  const storeMap = new Map(state.stores.map(s => [Number(s.ma_cua_hang), s.ten_cua_hang]));

  const openNotifModal = (defaultUserId = '') => {
    openAdminModal('Gửi Thông báo cho Khách hàng', `
      <form id="form-send-notif" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold mb-1">Tài khoản nhận *</label>
          <select name="ma_tai_khoan" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            ${rows.map(u => `<option value="${u.ma_tai_khoan}" ${Number(defaultUserId) === Number(u.ma_tai_khoan) ? 'selected' : ''}>#${u.ma_tai_khoan} — ${escapeHtml(u.ho_ten)} (${escapeHtml(u.email)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Tiêu đề *</label>
          <input type="text" name="tieu_de" required maxlength="200" placeholder="Ví dụ: Cập nhật lịch giao xe..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Nội dung thông báo *</label>
          <textarea name="noi_dung" required rows="3" maxlength="5000" placeholder="Nhập nội dung chi tiết..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea>
        </div>
        <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-sm">Gửi thông báo</button>
      </form>
    `);
    document.getElementById('form-send-notif').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiFetch('/api/tien-ich/thong-bao', {
          method: 'POST',
          body: {
            ma_tai_khoan: Number(fd.get('ma_tai_khoan')),
            tieu_de: fd.get('tieu_de'),
            noi_dung: fd.get('noi_dung')
          }
        });
        closeAdminModal();
        showToast('Đã gửi thông báo đến tài khoản khách hàng', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  };

  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-open-send-notif" class="bg-brand text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow">+ Gửi thông báo</button>
  `;
  document.getElementById('btn-open-send-notif').onclick = () => openNotifModal();

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr><th class="p-4">ID</th><th class="p-4">Họ tên</th><th class="p-4">Email</th><th class="p-4">Vai trò / Chi nhánh</th><th class="p-4">Trạng thái</th><th class="p-4 text-right">Thao tác</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${rows.map(u => {
            const rName = roleMap.get(Number(u.ma_vai_tro)) || `#${u.ma_vai_tro}`;
            const sName = u.ma_cua_hang ? (storeMap.get(Number(u.ma_cua_hang)) || `CH #${u.ma_cua_hang}`) : '';
            return `
            <tr>
              <td class="p-4 font-mono text-xs">#${u.ma_tai_khoan}</td>
              <td class="p-4">
                <div class="font-bold">${escapeHtml(u.ho_ten)}</div>
                <div class="text-xs text-slate-500">${escapeHtml(u.so_dien_thoai || '—')}</div>
              </td>
              <td class="p-4 text-xs">${escapeHtml(u.email)}</td>
              <td class="p-4 text-xs">
                <span class="px-2 py-0.5 rounded-full font-bold ${rName === 'admin' ? 'bg-rose-50 text-rose-700' : rName === 'nhan_vien' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'}">${escapeHtml(rName)}</span>
                ${sName ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(sName)}</div>` : ''}
              </td>
              <td class="p-4">${renderStatusBadge(u.trang_thai === 'bi_khoa' ? 'da_huy' : 'dang_ban')}</td>
              <td class="p-4 text-right space-x-1 whitespace-nowrap">
                <button type="button" data-send-notif="${u.ma_tai_khoan}" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700">Gửi TB</button>
                ${Number(u.ma_tai_khoan) !== Number(state.user.ma_tai_khoan) ? `
                  <button type="button" data-role-acc="${u.ma_tai_khoan}" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800">Phân quyền</button>
                  <button type="button" data-acc-st="${u.ma_tai_khoan}" data-next="${u.trang_thai === 'hoat_dong' ? 'bi_khoa' : 'hoat_dong'}" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100">
                    ${u.trang_thai === 'hoat_dong' ? 'Khóa TK' : 'Mở khóa'}
                  </button>
                ` : '<span class="text-xs text-slate-400">Bạn</span>'}
              </td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.querySelectorAll('[data-send-notif]').forEach(btn => {
    btn.onclick = () => openNotifModal(btn.dataset.sendNotif);
  });
  document.querySelectorAll('[data-role-acc]').forEach(btn => {
    btn.onclick = () => {
      const u = rows.find(x => Number(x.ma_tai_khoan) === Number(btn.dataset.roleAcc));
      const curRole = roleMap.get(Number(u?.ma_vai_tro)) || 'khach_hang';
      openAdminModal(`Phân quyền: ${escapeHtml(u?.ho_ten || '')}`, `
        <form id="form-acc-role" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold mb-1">Vai trò *</label>
            <select name="ten_vai_tro" id="sel-role-name" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${roles.map(r => `<option value="${escapeHtml(r.ten_vai_tro)}" ${r.ten_vai_tro === curRole ? 'selected' : ''}>${escapeHtml(r.ten_vai_tro)}</option>`).join('')}
            </select>
          </div>
          <div id="wrap-role-store" class="${curRole === 'nhan_vien' ? '' : 'hidden'}">
            <label class="block text-xs font-semibold mb-1">Chi nhánh phụ trách (Nhân viên)</label>
            <select name="ma_cua_hang" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="">-- Tất cả chi nhánh --</option>
              ${state.stores.map(s => `<option value="${s.ma_cua_hang}" ${Number(u?.ma_cua_hang) === Number(s.ma_cua_hang) ? 'selected' : ''}>${escapeHtml(s.ten_cua_hang)}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-sm">Lưu phân quyền</button>
        </form>
      `);
      document.getElementById('sel-role-name').onchange = (ev) => {
        document.getElementById('wrap-role-store').classList.toggle('hidden', ev.target.value !== 'nhan_vien');
      };
      document.getElementById('form-acc-role').onsubmit = async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        try {
          await apiFetch(`/api/quan-ly/tai-khoan/${u.ma_tai_khoan}/vai-tro`, {
            method: 'PATCH',
            body: {
              ten_vai_tro: fd.get('ten_vai_tro'),
              ma_cua_hang: fd.get('ma_cua_hang') ? Number(fd.get('ma_cua_hang')) : null
            }
          });
          closeAdminModal();
          showToast('Đã cập nhật vai trò tài khoản', 'success');
          renderSection();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    };
  });
  document.querySelectorAll('[data-acc-st]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/quan-ly/tai-khoan/${btn.dataset.accSt}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: btn.dataset.next }
        });
        showToast('Đã cập nhật trạng thái tài khoản', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

async function renderTestDrives() {
  const res = await apiFetch('/api/tien-ich/lai-thu');
  const rows = res.data || [];
  const bikeMap = new Map(state.bikes.map(b => [Number(b.ma_xe), b.ten_phien_ban]));
  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr><th class="p-4">Lịch</th><th class="p-4">Mẫu xe</th><th class="p-4">Ngày / Giờ</th><th class="p-4">Địa điểm</th><th class="p-4">Trạng thái</th><th class="p-4 text-right">Thao tác</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${rows.length === 0 ? '<tr><td colspan="6" class="p-6 text-center text-slate-500">Chưa có lịch lái thử.</td></tr>' : rows.map(r => `
            <tr>
              <td class="p-4 font-mono text-xs">#${r.ma_lich} (KH #${r.ma_tai_khoan})</td>
              <td class="p-4 font-bold">${escapeHtml(bikeMap.get(Number(r.ma_xe)) || `#${r.ma_xe}`)}</td>
              <td class="p-4 text-xs">${formatDate(r.ngay_lai_thu)} • ${escapeHtml(String(r.gio_lai_thu).slice(0, 5))}</td>
              <td class="p-4 text-xs">${escapeHtml(r.dia_diem || '—')}</td>
              <td class="p-4">${renderStatusBadge(r.trang_thai)}</td>
              <td class="p-4 text-right space-x-1">
                ${r.trang_thai === 'cho_xac_nhan' ? `<button type="button" data-td-st="${r.ma_lich}" data-next="da_xac_nhan" class="bg-slate-900 text-white text-xs font-bold px-2.5 py-1 rounded-lg">Xác nhận</button>` : ''}
                ${r.trang_thai === 'da_xac_nhan' ? `<button type="button" data-td-st="${r.ma_lich}" data-next="hoan_thanh" class="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">Hoàn thành</button>` : ''}
                ${['cho_xac_nhan', 'da_xac_nhan'].includes(r.trang_thai) ? `<button type="button" data-td-st="${r.ma_lich}" data-next="da_huy" class="bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-lg">Hủy</button>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.querySelectorAll('[data-td-st]').forEach(btn => {
    btn.onclick = async () => {
      await apiFetch(`/api/tien-ich/lai-thu/${btn.dataset.tdSt}/trang-thai`, {
        method: 'PATCH',
        body: { trang_thai: btn.dataset.next }
      });
      showToast('Đã cập nhật lịch lái thử', 'success');
      renderSection();
    };
  });
}

async function renderReviews() {
  const [pend, appr] = await Promise.all([
    apiFetch('/api/tien-ich/danh-gia/quan-ly?trang_thai=cho_duyet'),
    apiFetch('/api/tien-ich/danh-gia/quan-ly?trang_thai=da_duyet')
  ]);
  const rows = [...(pend.data || []), ...(appr.data || [])];
  const bikeMap = new Map(state.bikes.map(b => [Number(b.ma_xe), b.ten_phien_ban]));
  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr><th class="p-4">Xe</th><th class="p-4">Sao</th><th class="p-4">Nội dung</th><th class="p-4">Trạng thái</th><th class="p-4 text-right">Duyệt</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${rows.map(r => `
            <tr>
              <td class="p-4 font-bold text-xs">${escapeHtml(bikeMap.get(Number(r.ma_xe)) || `#${r.ma_xe}`)}</td>
              <td class="p-4 text-amber-500 font-bold">${'★'.repeat(r.so_sao)}</td>
              <td class="p-4 text-xs text-slate-600">${escapeHtml(r.noi_dung || '')}</td>
              <td class="p-4">${renderStatusBadge(r.trang_thai)}</td>
              <td class="p-4 text-right space-x-1">
                ${r.trang_thai === 'cho_duyet' ? `
                  <button type="button" data-rev-st="${r.ma_danh_gia}" data-next="da_duyet" class="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">Duyệt</button>
                  <button type="button" data-rev-st="${r.ma_danh_gia}" data-next="tu_choi" class="bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-lg">Từ chối</button>
                ` : '—'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.querySelectorAll('[data-rev-st]').forEach(btn => {
    btn.onclick = async () => {
      await apiFetch(`/api/tien-ich/danh-gia/${btn.dataset.revSt}/duyet`, {
        method: 'PATCH',
        body: { trang_thai: btn.dataset.next }
      });
      showToast('Đã xử lý đánh giá', 'success');
      renderSection();
    };
  });
}

async function renderChats() {
  const res = await apiFetch('/api/quan-ly/hoi-thoai');
  const convs = res.data || [];
  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
      ${convs.length === 0 ? '<p class="text-sm text-slate-500 text-center py-6">Chưa có hội thoại nào từ khách hàng.</p>' : convs.map(c => `
        <div class="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
          <div>
            <div class="font-bold text-sm flex items-center gap-2">
              <span>Hội thoại #${c.ma_hoi_thoai} — Khách hàng #${c.ma_tai_khoan}</span>
              ${renderStatusBadge(c.trang_thai)}
            </div>
            <div class="text-xs text-slate-500 mt-0.5">Cập nhật: ${formatDateTime(c.ngay_cap_nhat)}</div>
          </div>
          <div class="flex items-center gap-2">
            ${c.trang_thai !== 'da_dong' ? `<button type="button" data-close-conv="${c.ma_hoi_thoai}" class="bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl">Đóng hội thoại</button>` : ''}
            <button type="button" data-open-conv="${c.ma_hoi_thoai}" class="bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl">${c.trang_thai === 'da_dong' ? 'Xem lại' : 'Mở & Trả lời'}</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  document.querySelectorAll('[data-close-conv]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiFetch(`/api/quan-ly/hoi-thoai/${btn.dataset.closeConv}/dong`, { method: 'PATCH' });
        showToast('Đã đóng hội thoại hỗ trợ', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
  document.querySelectorAll('[data-open-conv]').forEach(btn => {
    btn.onclick = async () => {
      const cid = btn.dataset.openConv;
      const conv = convs.find(x => String(x.ma_hoi_thoai) === String(cid));
      const isClosed = conv?.trang_thai === 'da_dong';
      const msgRes = await apiFetch(`/api/quan-ly/hoi-thoai/${cid}/tin-nhan`);
      const msgs = msgRes.data || [];
      openAdminModal(`Hội thoại #${cid}`, `
        <div class="space-y-4">
          <div class="h-60 overflow-y-auto bg-slate-50 p-3 rounded-xl border space-y-2">
            ${msgs.map(m => `
              <div class="text-xs p-2.5 rounded-xl ${Number(m.ma_nguoi_gui) === Number(state.user.ma_tai_khoan) ? 'bg-slate-900 text-white ml-10' : 'bg-white border mr-10'}">
                <div>${escapeHtml(m.noi_dung)}</div>
                <div class="text-[10px] opacity-60 mt-1">${formatDateTime(m.ngay_gui)}</div>
              </div>
            `).join('')}
          </div>
          ${isClosed ? `<div class="text-xs text-center text-slate-500 bg-slate-100 rounded-xl py-2.5">Hội thoại này đã đóng</div>` : `
            <form id="form-admin-reply" class="flex gap-2">
              <input type="text" name="noi_dung" required placeholder="Nhập phản hồi..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <button type="submit" class="bg-brand text-white text-xs font-bold px-4 py-2 rounded-xl">Gửi</button>
            </form>
          `}
        </div>
      `);
      const replyForm = document.getElementById('form-admin-reply');
      if (replyForm) {
        replyForm.onsubmit = async (e) => {
          e.preventDefault();
          const text = new FormData(e.target).get('noi_dung');
          await apiFetch(`/api/quan-ly/hoi-thoai/${cid}/tin-nhan`, { method: 'POST', body: { noi_dung: text } });
          closeAdminModal();
          showToast('Đã gửi phản hồi', 'success');
          renderSection();
        };
      }
    };
  });
}

// ==================== 9B. EMAIL HISTORY ====================
async function renderEmails() {
  const res = await apiFetch('/api/email/lich-su');
  const emails = res.data || [];
  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div class="text-xs text-slate-500">Tổng số: <strong class="text-slate-900">${emails.length}</strong> email gần nhất</div>
        <input type="text" id="email-search-input" placeholder="Lọc theo email nhận hoặc tiêu đề..." class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs w-full sm:w-72" />
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr><th class="p-4">Thời gian</th><th class="p-4">Người nhận</th><th class="p-4">Tiêu đề</th><th class="p-4">Chế độ</th><th class="p-4 text-right">Xem trước</th></tr>
          </thead>
          <tbody id="email-table-body" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
    </div>
  `;

  const renderRows = (keyword = '') => {
    const q = keyword.trim().toLowerCase();
    const filtered = !q ? emails : emails.filter(e =>
      String(e.to || '').toLowerCase().includes(q) ||
      String(e.subject || '').toLowerCase().includes(q)
    );
    document.getElementById('email-table-body').innerHTML = filtered.length === 0
      ? '<tr><td colspan="5" class="p-6 text-center text-xs text-slate-500">Không có email phù hợp.</td></tr>'
      : filtered.map(e => `
        <tr>
          <td class="p-4 text-xs text-slate-500 whitespace-nowrap">${formatDateTime(e.sent_at)}</td>
          <td class="p-4 text-xs font-semibold">${escapeHtml(e.to || '—')}</td>
          <td class="p-4 text-xs">${escapeHtml(e.subject || '—')}</td>
          <td class="p-4 text-xs"><span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">${escapeHtml(e.mode || 'local')}</span></td>
          <td class="p-4 text-right whitespace-nowrap">
            ${e.preview_file ? `<a href="/api/email/preview/${encodeURIComponent(e.preview_file)}" target="_blank" class="text-xs font-bold text-rose-600 hover:underline">Mở xem ↗</a>` : '<span class="text-xs text-slate-400">—</span>'}
          </td>
        </tr>
      `).join('');
  };

  renderRows();
  document.getElementById('email-search-input').oninput = (ev) => renderRows(ev.target.value);
}

// ==================== 10. WHITE-LABEL SETTINGS ====================
function renderSettings() {
  const s = state.settings;
  document.getElementById('admin-content').innerHTML = `
    <form id="form-whitelabel-settings" class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 max-w-3xl">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tên thương hiệu</label>
          <input type="text" name="ten_thuong_hieu" value="${escapeHtml(s.ten_thuong_hieu || 'MotoVN')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Logo Text</label>
          <input type="text" name="logo_text" value="${escapeHtml(s.logo_text || 'MotoVN')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Màu chủ đạo (Hex)</label>
          <input type="color" name="mau_chu_dao" value="${escapeHtml(s.mau_chu_dao || '#E11D48')}" class="w-full h-11 p-1 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Hotline</label>
          <input type="text" name="hotline" value="${escapeHtml(s.hotline || '1900 6868')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Email liên hệ</label>
          <input type="email" name="email_lien_he" value="${escapeHtml(s.email_lien_he || 'cskh@motovn.vn')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ trụ sở</label>
          <input type="text" name="dia_chi_tru_so" value="${escapeHtml(s.dia_chi_tru_so || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề Hero trang chủ</label>
        <input type="text" name="hero_title" value="${escapeHtml(s.hero_title || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mô tả ngắn Hero</label>
        <input type="text" name="hero_subtitle" value="${escapeHtml(s.hero_subtitle || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nhãn nút Đặt cọc</label>
          <input type="text" name="nut_dat_coc" value="${escapeHtml(s.nut_dat_coc || 'Đặt cọc giữ xe (10%)')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nhãn nút Mua trả góp</label>
          <input type="text" name="nut_mua_ngay" value="${escapeHtml(s.nut_mua_ngay || 'Mua trả góp / Tạo đơn')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div class="flex justify-end">
        <button type="submit" class="bg-brand text-white text-sm font-bold px-6 py-3 rounded-xl shadow">Lưu cấu hình White-label</button>
      </div>
    </form>
  `;
  document.getElementById('form-whitelabel-settings').onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiFetch('/api/cai-dat', { method: 'PUT', body });
      showToast('Đã cập nhật thương hiệu White-label!', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 14. VOUCHERS CRUD ====================
async function renderVouchers() {
  const res = await apiFetch('/api/khuyen-mai');
  state.vouchers = res.data || [];

  document.getElementById('sec-actions').innerHTML = `
    <button type="button" id="btn-add-voucher" class="bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl">+ Thêm Voucher</button>
  `;
  document.getElementById('btn-add-voucher').onclick = () => openVoucherForm(null);

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
          <tr>
            <th class="p-4">Mã Voucher</th>
            <th class="p-4">Chương trình</th>
            <th class="p-4">Mức giảm</th>
            <th class="p-4">Đơn tối thiểu</th>
            <th class="p-4">Lượt dùng</th>
            <th class="p-4">Hiệu lực</th>
            <th class="p-4">Trạng thái</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.vouchers.length === 0 ? '<tr><td colspan="8" class="p-6 text-center text-slate-500">Chưa có voucher nào.</td></tr>' : state.vouchers.map(v => `
            <tr class="hover:bg-slate-50/70">
              <td class="p-4 font-mono font-extrabold text-rose-600">${escapeHtml(v.ma_voucher)}</td>
              <td class="p-4">
                <div class="font-bold text-slate-900">${escapeHtml(v.ten_chuong_trinh)}</div>
                ${v.mo_ta ? `<div class="text-xs text-slate-500">${escapeHtml(v.mo_ta)}</div>` : ''}
              </td>
              <td class="p-4 text-xs font-bold text-slate-800 tabular-nums">
                ${v.loai_giam === 'phan_tram'
                  ? `${Number(v.gia_tri_giam)}%${v.giam_toi_da ? ` (tối đa ${formatVnd(v.giam_toi_da)})` : ''}`
                  : formatVnd(v.gia_tri_giam)}
              </td>
              <td class="p-4 text-xs tabular-nums">${formatVnd(v.don_toi_thieu)}</td>
              <td class="p-4 text-xs font-semibold tabular-nums">${v.da_su_dung} / ${v.so_luot_toi_da ?? '∞'}</td>
              <td class="p-4 text-xs text-slate-500 whitespace-nowrap">${formatDate(v.ngay_bat_dau)} → ${formatDate(v.ngay_ket_thuc)}</td>
              <td class="p-4">${renderStatusBadge(v.trang_thai)}</td>
              <td class="p-4 text-right whitespace-nowrap space-x-2">
                <button type="button" data-edit-voucher="${v.ma_khuyen_mai}" class="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">Sửa</button>
                <button type="button" data-del-voucher="${v.ma_khuyen_mai}" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg">Xóa</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-edit-voucher]').forEach(btn => {
    btn.onclick = () => openVoucherForm(state.vouchers.find(x => Number(x.ma_khuyen_mai) === Number(btn.dataset.editVoucher)));
  });
  document.querySelectorAll('[data-del-voucher]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Xác nhận xóa voucher này?')) return;
      try {
        await apiFetch(`/api/khuyen-mai/${btn.dataset.delVoucher}`, { method: 'DELETE' });
        showToast('Đã xóa voucher', 'success');
        renderSection();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openVoucherForm(v) {
  const toInputDt = (val, fallback) => {
    const d = val ? new Date(val) : new Date(fallback);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  const nowMs = Date.now();
  openAdminModal(v ? `Sửa Voucher: ${v.ma_voucher}` : 'Thêm Voucher mới', `
    <form id="form-voucher-crud" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mã Voucher * (viết liền không dấu)</label>
          <input type="text" name="ma_voucher" required maxlength="40" value="${escapeHtml(v?.ma_voucher || '')}" placeholder="MOTOVN2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono uppercase" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tên chương trình *</label>
          <input type="text" name="ten_chuong_trinh" required maxlength="150" value="${escapeHtml(v?.ten_chuong_trinh || '')}" placeholder="Ưu đãi cuối năm" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Loại giảm *</label>
          <select name="loai_giam" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="so_tien" ${(!v || v.loai_giam === 'so_tien') ? 'selected' : ''}>Số tiền (VNĐ)</option>
            <option value="phan_tram" ${v?.loai_giam === 'phan_tram' ? 'selected' : ''}>Phần trăm (%)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Giá trị giảm *</label>
          <input type="number" name="gia_tri_giam" required min="1" step="any" value="${escapeHtml(v?.gia_tri_giam ?? '500000')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Giảm tối đa (cho %)</label>
          <input type="number" name="giam_toi_da" min="1" step="any" value="${escapeHtml(v?.giam_toi_da ?? '')}" placeholder="Không giới hạn" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Đơn tối thiểu (VNĐ)</label>
          <input type="number" name="don_toi_thieu" min="0" step="any" value="${escapeHtml(v?.don_toi_thieu ?? '0')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Số lượt tối đa</label>
          <input type="number" name="so_luot_toi_da" min="1" value="${escapeHtml(v?.so_luot_toi_da ?? '')}" placeholder="Không giới hạn" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Trạng thái</label>
          <select name="trang_thai" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="hoat_dong" ${(!v || v.trang_thai === 'hoat_dong') ? 'selected' : ''}>Hoạt động</option>
            <option value="tam_dung" ${v?.trang_thai === 'tam_dung' ? 'selected' : ''}>Tạm dừng</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Bắt đầu *</label>
          <input type="datetime-local" name="ngay_bat_dau" required value="${toInputDt(v?.ngay_bat_dau, nowMs)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kết thúc *</label>
          <input type="datetime-local" name="ngay_ket_thuc" required value="${toInputDt(v?.ngay_ket_thuc, nowMs + 90 * 86400000)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
        <input type="text" name="mo_ta" maxlength="255" value="${escapeHtml(v?.mo_ta || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">${v ? 'Lưu thay đổi' : 'Tạo Voucher'}</button>
      </div>
    </form>
  `);

  document.getElementById('form-voucher-crud').onsubmit = async (e) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.target).entries());
    const body = {
      ma_voucher: raw.ma_voucher.trim().toUpperCase(),
      ten_chuong_trinh: raw.ten_chuong_trinh.trim(),
      loai_giam: raw.loai_giam,
      gia_tri_giam: Number(raw.gia_tri_giam),
      giam_toi_da: raw.giam_toi_da ? Number(raw.giam_toi_da) : null,
      don_toi_thieu: raw.don_toi_thieu ? Number(raw.don_toi_thieu) : 0,
      so_luot_toi_da: raw.so_luot_toi_da ? Number(raw.so_luot_toi_da) : null,
      trang_thai: raw.trang_thai,
      ngay_bat_dau: new Date(raw.ngay_bat_dau).toISOString(),
      ngay_ket_thuc: new Date(raw.ngay_ket_thuc).toISOString(),
      mo_ta: raw.mo_ta?.trim() || null
    };
    try {
      if (v) await apiFetch(`/api/khuyen-mai/${v.ma_khuyen_mai}`, { method: 'PUT', body });
      else await apiFetch('/api/khuyen-mai', { method: 'POST', body });
      closeAdminModal();
      showToast(v ? 'Đã cập nhật voucher' : 'Đã tạo voucher mới', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== 15. INSTALLMENT APPRAISALS ====================
async function renderAppraisals() {
  const res = await apiFetch('/api/tham-dinh');
  state.appraisals = res.data || [];
  const bikeMap = new Map(state.bikes.map(b => [Number(b.ma_xe), b.ten_phien_ban]));

  document.getElementById('admin-content').innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Hồ sơ / Đơn hàng</th>
            <th class="p-4">Người vay &amp; CCCD</th>
            <th class="p-4">Thu nhập &amp; Điểm</th>
            <th class="p-4">Tài liệu đính kèm</th>
            <th class="p-4">Trạng thái / Ngày hẹn</th>
            <th class="p-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.appraisals.length === 0 ? '<tr><td colspan="6" class="p-6 text-center text-slate-500">Chưa có hồ sơ thẩm định trả góp nào.</td></tr>' : state.appraisals.map(a => {
            const ord = a.ma_don_hang_ref || {};
            return `
              <tr class="hover:bg-slate-50/70">
                <td class="p-4 text-xs">
                  <div class="font-mono font-bold text-slate-900">#HS-${a.ma_ho_so} • #DH-${a.ma_don_hang}</div>
                  <div class="text-slate-600 font-semibold">${escapeHtml(bikeMap.get(Number(ord.ma_xe)) || '')}</div>
                  <div class="text-slate-400">${ord.tong_tien ? `${formatVnd(ord.tong_tien)} (${ord.tong_so_ky}T)` : ''}</div>
                </td>
                <td class="p-4 text-xs">
                  <div class="font-bold text-slate-900">${escapeHtml(a.ho_ten_nguoi_vay)}</div>
                  <div class="font-mono text-slate-600">CCCD: ${escapeHtml(a.so_cccd)}</div>
                  <div class="text-slate-500">SĐT: ${escapeHtml(a.so_dien_thoai)}</div>
                </td>
                <td class="p-4 text-xs tabular-nums">
                  <div class="font-bold text-slate-900">${formatVnd(a.thu_nhap_hang_thang)}/th</div>
                  <div class="text-sky-700 font-semibold">Điểm: ${a.diem_tham_dinh ?? '—'}/100</div>
                </td>
                <td class="p-4 text-xs space-x-1.5 whitespace-nowrap">
                  ${a.anh_cccd_truoc ? `<button type="button" data-open-doc="${escapeHtml(a.anh_cccd_truoc)}" class="text-sky-700 underline font-semibold">CCCD trước</button>` : ''}
                  ${a.anh_cccd_sau ? `<button type="button" data-open-doc="${escapeHtml(a.anh_cccd_sau)}" class="text-sky-700 underline font-semibold">CCCD sau</button>` : ''}
                  ${a.anh_chung_minh_thu_nhap ? `<button type="button" data-open-doc="${escapeHtml(a.anh_chung_minh_thu_nhap)}" class="text-sky-700 underline font-semibold">Thu nhập</button>` : ''}
                  ${!a.anh_cccd_truoc && !a.anh_cccd_sau && !a.anh_chung_minh_thu_nhap ? '<span class="text-slate-400">Chưa có ảnh</span>' : ''}
                </td>
                <td class="p-4 text-xs space-y-1">
                  <div>${renderStatusBadge(a.trang_thai)}</div>
                  ${a.ngay_hen_nhan_xe ? `<div class="text-slate-500">Hẹn: <strong>${escapeHtml(formatDate(a.ngay_hen_nhan_xe))}</strong></div>` : ''}
                </td>
                <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                  <button type="button" data-review-appraisal="${a.ma_ho_so}" class="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Thẩm định</button>
                  <button type="button" data-print-appraisal="${a.ma_ho_so}" class="bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold px-3 py-1.5 rounded-lg">In phiếu</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('[data-open-doc]').forEach(btn => {
    btn.onclick = async () => {
      try {
        const blobUrl = await fetchProtectedBlobUrl(btn.dataset.openDoc);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.querySelectorAll('[data-review-appraisal]').forEach(btn => {
    btn.onclick = () => {
      const a = state.appraisals.find(x => Number(x.ma_ho_so) === Number(btn.dataset.reviewAppraisal));
      if (!a) return;
      openAppraisalReviewModal(a);
    };
  });

  document.querySelectorAll('[data-print-appraisal]').forEach(btn => {
    btn.onclick = async () => {
      try {
        const r = await apiFetch(`/api/tham-dinh/${btn.dataset.printAppraisal}/phieu-in?format=json`);
        const slipHtml = buildAppraisalSlipHtml(r.data);
        openAdminModal(`Phiếu thẩm định & Giấy hẹn #HS-${btn.dataset.printAppraisal}`, `
          <div class="space-y-4">
            ${slipHtml}
            <div class="flex justify-end gap-2">
              <button type="button" id="btn-admin-print-slip" class="bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl">🖨️ In phiếu / Lưu PDF</button>
            </div>
          </div>
        `);
        document.getElementById('btn-admin-print-slip').onclick = () => {
          printHtmlSheet(`Phieu tham dinh #HS-${btn.dataset.printAppraisal}`, slipHtml);
        };
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}

function openAppraisalReviewModal(a) {
  const defaultDate = a.ngay_hen_nhan_xe || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  openAdminModal(`Thẩm định Hồ sơ #HS-${a.ma_ho_so} (#DH-${a.ma_don_hang})`, `
    <div class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>Người vay: <strong>${escapeHtml(a.ho_ten_nguoi_vay)}</strong></div>
        <div>CCCD: <strong class="font-mono">${escapeHtml(a.so_cccd)}</strong></div>
        <div>Nghề nghiệp: <strong>${escapeHtml(a.nghe_nghiep || '—')}</strong></div>
        <div>Thu nhập: <strong class="tabular-nums">${formatVnd(a.thu_nhap_hang_thang)}/tháng</strong></div>
        <div>Nơi làm việc: ${escapeHtml(a.noi_lam_viec || '—')}</div>
        <div>Điểm tham chiếu: <strong class="text-sky-700">${a.diem_tham_dinh ?? '—'}/100</strong></div>
        ${a.ghi_chu_khach ? `<div class="sm:col-span-2 text-slate-600">Ghi chú KH: ${escapeHtml(a.ghi_chu_khach)}</div>` : ''}
      </div>

      ${(a.anh_cccd_truoc || a.anh_cccd_sau || a.anh_chung_minh_thu_nhap) ? `
        <div class="grid grid-cols-3 gap-2">
          ${[
            ['CCCD trước', a.anh_cccd_truoc],
            ['CCCD sau', a.anh_cccd_sau],
            ['Chứng minh thu nhập', a.anh_chung_minh_thu_nhap]
          ].filter(([, u]) => Boolean(u)).map(([lbl, u]) => `
            <button type="button" data-modal-doc="${escapeHtml(u)}" class="block w-full rounded-xl border border-slate-200 p-1.5 text-center hover:border-slate-900 bg-white">
              <img data-auth-img="${escapeHtml(u)}" alt="${lbl}" class="w-full h-20 object-cover rounded-lg mb-1 bg-slate-100" />
              <span class="text-[10px] font-bold text-slate-700">${lbl} ↗</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <form id="form-review-appraisal" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kết quả thẩm định *</label>
            <select name="trang_thai" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="dat_dieu_kien" ${a.trang_thai === 'dat_dieu_kien' ? 'selected' : ''}>✅ Đạt điều kiện trả góp</option>
              <option value="bo_sung" ${a.trang_thai === 'bo_sung' ? 'selected' : ''}>📝 Yêu cầu bổ sung hồ sơ</option>
              <option value="khong_dat" ${a.trang_thai === 'khong_dat' ? 'selected' : ''}>❌ Không đạt điều kiện</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Ngày hẹn ký HĐ / Nhận xe</label>
            <input type="date" name="ngay_hen_nhan_xe" value="${escapeHtml(defaultDate)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nhận xét / Lý do thẩm định</label>
          <textarea name="ly_do_tham_dinh" rows="2" placeholder="Đạt điều kiện thu nhập, hẹn khách mang CCCD bản gốc tới showroom ký hợp đồng..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(a.ly_do_tham_dinh || '')}</textarea>
        </div>
        <div class="flex justify-end gap-2">
          <button type="submit" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">Lưu kết quả thẩm định</button>
        </div>
      </form>
    </div>
  `);

  document.querySelectorAll('[data-auth-img]').forEach(async (imgEl) => {
    try {
      const blobUrl = await fetchProtectedBlobUrl(imgEl.dataset.authImg);
      imgEl.onload = () => URL.revokeObjectURL(blobUrl);
      imgEl.src = blobUrl;
    } catch {}
  });
  document.querySelectorAll('[data-modal-doc]').forEach(btn => {
    btn.onclick = async () => {
      try {
        const blobUrl = await fetchProtectedBlobUrl(btn.dataset.modalDoc);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });

  document.getElementById('form-review-appraisal').onsubmit = async (e) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiFetch(`/api/tham-dinh/${a.ma_ho_so}/duyet`, {
        method: 'PATCH',
        body: {
          trang_thai: raw.trang_thai,
          ngay_hen_nhan_xe: raw.ngay_hen_nhan_xe || null,
          ly_do_tham_dinh: raw.ly_do_tham_dinh?.trim() || null
        }
      });
      closeAdminModal();
      showToast('Đã lưu kết quả thẩm định hồ sơ', 'success');
      renderSection();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('admin-modal-close').onclick = closeAdminModal;
  document.getElementById('admin-modal').onclick = (e) => {
    if (e.target.id === 'admin-modal') closeAdminModal();
  };

  document.getElementById('btn-fill-admin').onclick = () => {
    const f = document.getElementById('admin-login-form');
    f.email.value = 'admin@gmail.com';
    f.mat_khau.value = 'Admin@12345';
  };
  document.getElementById('btn-fill-staff').onclick = () => {
    const f = document.getElementById('admin-login-form');
    f.email.value = 'nhanvien@gmail.com';
    f.mat_khau.value = 'NhanVien@12345';
  };

  document.getElementById('admin-login-form').onsubmit = async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('admin-login-err');
    errBox.classList.add('hidden');
    const fd = new FormData(e.target);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email: fd.get('email'), mat_khau: fd.get('mat_khau') }
      });
      if (!['admin', 'nhan_vien'].includes(res.data?.vai_tro)) {
        throw new Error('Tài khoản này không có quyền Quản trị hoặc Nhân viên');
      }
      setAuth(res.token, res.data, res.refresh_token);
      const ok = await checkAdminSession();
      if (ok) await switchSection('dashboard');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  };

  document.getElementById('btn-admin-logout').onclick = async () => {
    await logoutSession();
    showLoginGate();
  };

  document.querySelectorAll('.admin-nav-btn').forEach(btn => {
    btn.onclick = () => switchSection(btn.dataset.sec);
  });

  apiFetch('/api/cai-dat')
    .then((r) => {
      if (r?.meta?.demo_enabled === false) {
        document.getElementById('admin-demo-box')?.classList.add('hidden');
      }
    })
    .catch(() => {});

  const ok = await checkAdminSession();
  if (ok) await switchSection('dashboard');
});
