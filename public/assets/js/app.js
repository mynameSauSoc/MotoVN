import {
  apiFetch,
  getToken,
  getAuthUser,
  setAuth,
  clearAuth,
  logoutSession,
  formatVnd,
  formatDateTime,
  formatDate,
  escapeHtml,
  calcInstallmentPreview,
  ON_ROAD_REGIONS,
  calcOnRoadPrice,
  showToast,
  renderStatusBadge,
  buildAppraisalSlipHtml,
  printHtmlSheet,
  downloadProtectedFile
} from './api.js';

import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  mergeGuestCartToUser,
  getItemDueNow,
  getCartTotals
} from './cart.js';

const COMPARE_KEY = 'motovn_compare_ids';
const GUEST_WISH_KEY = 'motovn_guest_wishlist';

const state = {
  settings: {},
  brands: [],
  stores: [],
  allBikes: [],
  filteredBikes: [],
  wishlistIds: new Set(),
  wishlistRecordMap: new Map(),
  compareIds: JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]'),
  filters: {
    q: '',
    brands: new Set(),
    segments: new Set(),
    priceRange: '',
    onlyInStock: false,
    sort: 'default'
  },
  heroIndex: 0,
  heroTimer: null,
  pendingActionAfterAuth: null,
  detailState: {
    bike: null,
    selectedStoreId: null,
    downPercent: 20,
    months: 12,
    showSchedule: false,
    activeImg: ''
  },
  checkoutMethod: 'chuyen_khoan',
  accountTab: 'orders',
  onRoadRegion: 'hcm',
  includeTnds: true,
  publicVouchers: [],
  appliedVoucher: null
};

// ==================== MODAL HELPERS ====================
function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('hidden');
    const anyOpen = [...document.querySelectorAll('.modal-overlay')].some(m => !m.classList.contains('hidden'));
    if (!anyOpen) document.body.style.overflow = '';
  }
}

// ==================== WHITE-LABEL SETTINGS ====================
function applySettings(settings) {
  state.settings = settings || {};
  const primary = settings.mau_chu_dao || '#E11D48';
  document.documentElement.style.setProperty('--brand-primary', primary);

  const brandName = settings.ten_thuong_hieu || 'MotoVN';
  document.title = `${brandName} — Showroom Xe Máy Chính Hãng & Trả Góp Trực Tuyến`;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setText('brand-logo-text', settings.logo_text || brandName);
  setText('footer-brand-name', brandName);
  setText('auth-brand-title', brandName);
  setText('footer-slogan', settings.slogan);
  setText('footer-hotline', settings.hotline);
  setText('footer-email', settings.email_lien_he);
  setText('footer-address', settings.dia_chi_tru_so);
  setText('hero-badge-text', settings.hero_badge);
  setText('hero-subtitle-text', settings.hero_subtitle);

  const heroTitleEl = document.getElementById('hero-title-text');
  if (heroTitleEl && settings.hero_title) {
    const parts = settings.hero_title.split('.');
    if (parts.length >= 2 && parts[1].trim()) {
      heroTitleEl.innerHTML = `${escapeHtml(parts[0])}.<br/>${escapeHtml(parts.slice(1).join('.').trim())}`;
    } else {
      heroTitleEl.textContent = settings.hero_title;
    }
  }
}

// ==================== AUTH & HEADER ====================
async function syncSessionOnLoad() {
  if (!getToken()) {
    renderHeaderAuth();
    return;
  }
  try {
    const res = await apiFetch('/api/auth/me');
    if (res.data) {
      setAuth(getToken(), res.data);
      mergeGuestCartToUser(res.data.ma_tai_khoan);
    }
  } catch {
    clearAuth();
  }
  renderHeaderAuth();
}

function renderHeaderAuth() {
  const container = document.getElementById('auth-area');
  const user = getAuthUser();
  if (!user) {
    container.innerHTML = `
      <button type="button" id="btn-open-auth" class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white transition">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
        <span class="hidden sm:inline">Đăng nhập</span>
      </button>
    `;
    document.getElementById('btn-open-auth')?.addEventListener('click', () => openAuthModal('login'));
    return;
  }

  const isAdmin = user.vai_tro === 'admin';
  container.innerHTML = `
    <div class="relative">
      <button type="button" id="btn-user-menu-toggle" class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-white transition">
        <span class="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs uppercase">${escapeHtml((user.ho_ten || 'U').charAt(0))}</span>
        <span class="hidden md:inline max-w-[110px] truncate">${escapeHtml(user.ho_ten)}</span>
        <svg class="w-3.5 h-3.5 text-slate-300" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div id="user-dropdown" class="hidden absolute right-0 mt-2 w-60 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
        <div class="px-4 py-2.5 border-b border-slate-100">
          <div class="text-sm font-bold truncate">${escapeHtml(user.ho_ten)}</div>
          <div class="text-xs text-slate-500 truncate">${escapeHtml(user.email)}</div>
          <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAdmin ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}">
            ${isAdmin ? 'Quản trị viên (Admin)' : 'Khách hàng'}
          </span>
        </div>
        ${isAdmin ? `<a href="/admin.html" class="flex items-center justify-between px-4 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 transition">Trang Quản trị Admin <span>→</span></a>` : ''}
        <button type="button" data-acct-open="orders" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Đơn hàng &amp; Thanh toán</button>
        <button type="button" data-acct-open="deposits" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Phiếu đặt cọc giữ xe</button>
        <button type="button" data-acct-open="installments" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Hợp đồng &amp; Lịch trả góp</button>
        <button type="button" data-acct-open="testdrives" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Lịch lái thử của tôi</button>
        <button type="button" data-acct-open="emails" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Thông báo &amp; Email</button>
        <button type="button" data-acct-open="profile" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 font-medium">Hồ sơ &amp; Đổi mật khẩu</button>
        <div class="border-t border-slate-100 mt-1 pt-1">
          <button type="button" id="btn-logout" class="w-full text-left px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50">Đăng xuất</button>
        </div>
      </div>
    </div>
  `;

  const toggle = document.getElementById('btn-user-menu-toggle');
  const dropdown = document.getElementById('user-dropdown');
  toggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });
  if (!window.__motovnUserMenuBound) {
    window.__motovnUserMenuBound = true;
    document.addEventListener('click', () => document.getElementById('user-dropdown')?.classList.add('hidden'));
  }

  dropdown?.querySelectorAll('[data-acct-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dropdown.classList.add('hidden');
      openAccountHub(btn.dataset.acctOpen);
    });
  });

  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    await logoutSession();
    state.wishlistIds = new Set(JSON.parse(localStorage.getItem(GUEST_WISH_KEY) || '[]'));
    state.wishlistRecordMap.clear();
    renderHeaderAuth();
    updateBadges();
    renderCatalog();
    showToast('Đã đăng xuất tài khoản', 'info');
  });
}

let otpResendTimer = null;
let forgotTargetEmail = '';

function startOtpResendCountdown(seconds = 60) {
  const btn = document.getElementById('btn-resend-otp');
  if (!btn) return;
  if (otpResendTimer) clearInterval(otpResendTimer);
  let left = seconds;
  btn.disabled = true;
  btn.textContent = `Gửi lại OTP (${left}s)`;
  otpResendTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(otpResendTimer);
      otpResendTimer = null;
      btn.disabled = false;
      btn.textContent = 'Gửi lại mã OTP';
    } else {
      btn.textContent = `Gửi lại OTP (${left}s)`;
    }
  }, 1000);
}

function openAuthModal(tab = 'login', pendingAction = null) {
  state.pendingActionAfterAuth = pendingAction;
  switchAuthTab(tab);
  document.getElementById('login-error')?.classList.add('hidden');
  document.getElementById('register-error')?.classList.add('hidden');
  document.getElementById('forgot-req-error')?.classList.add('hidden');
  document.getElementById('forgot-reset-error')?.classList.add('hidden');
  openModal('modal-auth');
}

function switchAuthTab(tab) {
  const tabsBar = document.getElementById('auth-tabs-bar');
  const loginTab = document.getElementById('auth-tab-login');
  const regTab = document.getElementById('auth-tab-register');
  const loginForm = document.getElementById('form-login');
  const regForm = document.getElementById('form-register');
  const forgotReqForm = document.getElementById('form-forgot-request');
  const forgotResetForm = document.getElementById('form-forgot-reset');

  [loginForm, regForm, forgotReqForm, forgotResetForm].forEach((f) => f?.classList.add('hidden'));

  if (tab === 'forgot-request' || tab === 'forgot-reset') {
    tabsBar?.classList.add('hidden');
    if (tab === 'forgot-request') {
      forgotReqForm?.classList.remove('hidden');
    } else {
      forgotResetForm?.classList.remove('hidden');
    }
    return;
  }

  tabsBar?.classList.remove('hidden');
  if (tab === 'register') {
    regTab.className = 'py-2 rounded-full text-sm font-bold bg-white text-slate-900 shadow-sm transition';
    loginTab.className = 'py-2 rounded-full text-sm font-semibold text-slate-600 transition';
    regForm?.classList.remove('hidden');
  } else {
    loginTab.className = 'py-2 rounded-full text-sm font-bold bg-white text-slate-900 shadow-sm transition';
    regTab.className = 'py-2 rounded-full text-sm font-semibold text-slate-600 transition';
    loginForm?.classList.remove('hidden');
  }
}

async function handleAfterAuthSuccess(user) {
  mergeGuestCartToUser(user.ma_tai_khoan);
  await loadWishlist();
  renderHeaderAuth();
  updateBadges();
  closeModal('modal-auth');
  showToast(`Chào mừng ${user.ho_ten}!`, 'success');

  const pending = state.pendingActionAfterAuth;
  state.pendingActionAfterAuth = null;
  if (typeof pending === 'function') {
    pending();
  }
}

// ==================== DATA LOADING ====================
async function bootstrapData() {
  try {
    const [settingsRes, brandsRes, storesRes, bikesRes, vouchersRes] = await Promise.all([
      apiFetch('/api/cai-dat'),
      apiFetch('/api/hang-xe'),
      apiFetch('/api/cua-hang'),
      apiFetch('/api/xe-may'),
      apiFetch('/api/khuyen-mai/cong-khai').catch(() => ({ data: [] }))
    ]);

    applySettings(settingsRes.data || {});
    if (settingsRes.meta?.demo_enabled === false) {
      document.getElementById('demo-auth-box')?.classList.add('hidden');
    }
    state.brands = brandsRes.data || [];
    state.stores = storesRes.data || [];
    state.allBikes = bikesRes.data || [];
    state.publicVouchers = vouchersRes.data || [];

    if (state.allBikes.length > 0) {
      const minPrice = Math.min(...state.allBikes.map(b => Number(b.gia_niem_yet || 0)));
      const minPriceEl = document.getElementById('hero-min-price');
      if (minPriceEl && minPrice > 0) {
        minPriceEl.textContent = formatVnd(minPrice, state.settings.don_vi_tien_te || '₫');
      }
    }

    await loadWishlist();
    renderBrandFilters();
    initHeroSlideshow();
    applyFilters();
    updateBadges();
  } catch (err) {
    showToast(err.message || 'Không thể tải dữ liệu cửa hàng', 'error');
  }
}

async function loadWishlist() {
  const user = getAuthUser();
  if (!user || user.vai_tro !== 'khach_hang') {
    const guest = JSON.parse(localStorage.getItem(GUEST_WISH_KEY) || '[]');
    state.wishlistIds = new Set(guest.map(Number));
    state.wishlistRecordMap.clear();
    return;
  }
  try {
    const res = await apiFetch('/api/tien-ich/yeu-thich');
    state.wishlistIds = new Set();
    state.wishlistRecordMap.clear();
    for (const row of (res.data || [])) {
      state.wishlistIds.add(Number(row.ma_xe));
      state.wishlistRecordMap.set(Number(row.ma_xe), Number(row.ma_yeu_thich));
    }
    // Sync any guest wishlist items
    const guest = JSON.parse(localStorage.getItem(GUEST_WISH_KEY) || '[]');
    if (guest.length > 0) {
      for (const id of guest) {
        if (!state.wishlistIds.has(Number(id))) {
          try {
            const added = await apiFetch('/api/tien-ich/yeu-thich', { method: 'POST', body: { ma_xe: Number(id) } });
            state.wishlistIds.add(Number(id));
            state.wishlistRecordMap.set(Number(id), Number(added.data.ma_yeu_thich));
          } catch {}
        }
      }
      localStorage.removeItem(GUEST_WISH_KEY);
    }
  } catch {}
}

function updateBadges() {
  const { count } = getCartTotals();
  const cartBadge = document.getElementById('badge-cart');
  cartBadge.textContent = count;
  cartBadge.classList.toggle('hidden', count === 0);

  const wishBadge = document.getElementById('badge-wishlist');
  wishBadge.textContent = state.wishlistIds.size;
  wishBadge.classList.toggle('hidden', state.wishlistIds.size === 0);

  const cmpBadge = document.getElementById('badge-compare');
  cmpBadge.textContent = state.compareIds.length;
  cmpBadge.classList.toggle('hidden', state.compareIds.length === 0);
}

// ==================== HERO CAROUSEL ====================
function initHeroSlideshow() {
  const sortedForHero = [...state.allBikes].sort((a, b) => {
    const aSh = String(a.anh_dai_dien || '').includes('sh-160i') ? 1 : 0;
    const bSh = String(b.anh_dai_dien || '').includes('sh-160i') ? 1 : 0;
    return bSh - aSh;
  });
  const featured = sortedForHero.slice(0, 4);
  if (featured.length === 0) return;

  const dotsEl = document.getElementById('hero-dots');
  const renderSlide = (idx) => {
    state.heroIndex = idx % featured.length;
    const bike = featured[state.heroIndex];
    const imgEl = document.getElementById('hero-slide-img');
    imgEl.style.opacity = '0.35';
    setTimeout(() => {
      imgEl.src = bike.anh_dai_dien;
      imgEl.alt = bike.ten_phien_ban;
      imgEl.style.opacity = '1';
    }, 120);
    document.getElementById('hero-slide-name').textContent = bike.ten_phien_ban;
    document.getElementById('hero-slide-price').textContent = formatVnd(bike.gia_niem_yet);
    document.getElementById('hero-slide-detail-btn').onclick = () => openBikeDetail(bike.ma_xe);

    dotsEl.innerHTML = featured.map((_, i) => `
      <button type="button" data-hero-dot="${i}" class="h-1.5 rounded-full transition-all ${i === state.heroIndex ? 'w-7 bg-brand' : 'w-2 bg-white/30 hover:bg-white/60'}"></button>
    `).join('');
    dotsEl.querySelectorAll('[data-hero-dot]').forEach((btn) => {
      btn.addEventListener('click', () => renderSlide(Number(btn.dataset.heroDot)));
    });
  };

  renderSlide(0);
  if (state.heroTimer) clearInterval(state.heroTimer);
  state.heroTimer = setInterval(() => renderSlide(state.heroIndex + 1), 5000);
}

// ==================== FILTERS & CATALOG ====================
function renderBrandFilters() {
  const box = document.getElementById('filter-brands');
  box.innerHTML = state.brands.map(b => `
    <label class="flex items-center justify-between cursor-pointer hover:text-slate-950">
      <span class="flex items-center gap-2.5">
        <input type="checkbox" value="${b.ma_hang}" class="filter-brand rounded border-slate-300 text-rose-600 focus:ring-rose-500" ${state.filters.brands.has(Number(b.ma_hang)) ? 'checked' : ''} />
        <span>${escapeHtml(b.ten_hang)}</span>
      </span>
      <span class="text-xs text-slate-400">${escapeHtml(b.quoc_gia || '')}</span>
    </label>
  `).join('');

  box.querySelectorAll('.filter-brand').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = Number(cb.value);
      if (cb.checked) state.filters.brands.add(id);
      else state.filters.brands.delete(id);
      applyFilters();
    });
  });
}

function applyFilters() {
  let list = [...state.allBikes];
  const { q, brands, segments, priceRange, onlyInStock, sort } = state.filters;

  if (q) {
    const qLow = q.toLowerCase();
    list = list.filter(b =>
      String(b.ten_phien_ban || '').toLowerCase().includes(qLow) ||
      String(b.ten_hang || '').toLowerCase().includes(qLow) ||
      String(b.ten_dong || '').toLowerCase().includes(qLow) ||
      String(b.phan_khuc || '').toLowerCase().includes(qLow)
    );
  }

  if (brands.size > 0) {
    list = list.filter(b => brands.has(Number(b.ma_hang)));
  }

  if (segments.size > 0) {
    list = list.filter(b => segments.has(b.phan_khuc));
  }

  if (priceRange) {
    const [minStr, maxStr] = priceRange.split('-');
    const min = minStr ? Number(minStr) : 0;
    const max = maxStr ? Number(maxStr) : Infinity;
    list = list.filter(b => Number(b.gia_niem_yet) >= min && Number(b.gia_niem_yet) <= max);
  }

  if (onlyInStock) {
    list = list.filter(b => Number(b.so_luong_ton) > 0);
  }

  if (sort === 'price_asc') list.sort((a, b) => Number(a.gia_niem_yet) - Number(b.gia_niem_yet));
  else if (sort === 'price_desc') list.sort((a, b) => Number(b.gia_niem_yet) - Number(a.gia_niem_yet));
  else if (sort === 'stock_desc') list.sort((a, b) => Number(b.so_luong_ton) - Number(a.so_luong_ton));

  state.filteredBikes = list;
  renderCatalog();
}

function renderCatalog() {
  const grid = document.getElementById('catalog-grid');
  const countEl = document.getElementById('catalog-count');
  const searchTag = document.getElementById('active-search-tag');

  countEl.textContent = state.filteredBikes.length;
  if (state.filters.q) {
    searchTag.classList.remove('hidden');
    searchTag.innerHTML = `Từ khóa: "${escapeHtml(state.filters.q)}" <button type="button" id="clear-q-btn" class="text-rose-600 font-bold ml-1">✕</button>`;
    document.getElementById('clear-q-btn')?.addEventListener('click', () => {
      state.filters.q = '';
      document.getElementById('header-search-input').value = '';
      applyFilters();
    });
  } else {
    searchTag.classList.add('hidden');
  }

  if (state.filteredBikes.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
        <div class="text-4xl">🏍️</div>
        <h4 class="text-lg font-bold text-slate-900">Không tìm thấy mẫu xe phù hợp</h4>
        <p class="text-sm text-slate-500">Thử thay đổi bộ lọc hãng xe, khoảng giá hoặc từ khóa tìm kiếm.</p>
        <button type="button" id="btn-empty-reset" class="bg-slate-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">Xem tất cả xe</button>
      </div>
    `;
    document.getElementById('btn-empty-reset')?.addEventListener('click', resetAllFilters);
    return;
  }

  const depositLabel = state.settings.nut_dat_coc ? 'Đặt cọc ngay' : 'Đặt cọc ngay';

  grid.innerHTML = state.filteredBikes.map((bike) => {
    const inStock = Number(bike.so_luong_ton) > 0;
    const isWished = state.wishlistIds.has(Number(bike.ma_xe));
    const isCompared = state.compareIds.includes(Number(bike.ma_xe));
    const est = calcInstallmentPreview(bike.gia_niem_yet, 20, 12);
    const specLine = bike.loai_xe === 'xe_dien'
      ? `${bike.quang_duong_km || '—'} km/sạc • Pin ${bike.dung_luong_pin_kwh || '—'} kWh`
      : `${bike.dung_tich_xi_lanh_cc || '—'} cc • ${bike.hop_so || 'Tiêu chuẩn'}`;

    return `
      <article class="bike-card bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
        <div class="relative bg-[#F3F4F6] aspect-[4/3] overflow-hidden cursor-pointer flex items-center justify-center" data-open-detail="${bike.ma_xe}">
          <img src="${escapeHtml(bike.anh_dai_dien)}" alt="${escapeHtml(bike.ten_phien_ban)}" class="w-full h-full object-contain p-2" loading="lazy" />
          <div class="absolute top-3 left-3 flex items-center gap-1.5">
            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${inStock ? 'bg-emerald-500/95 text-white' : 'bg-slate-700 text-slate-200'} shadow-sm">
              ${inStock ? `Sẵn ${bike.so_luong_ton} xe` : 'Tạm hết xe'}
            </span>
          </div>
          <div class="absolute top-3 right-3 flex flex-col gap-1.5">
            <button type="button" data-toggle-wish="${bike.ma_xe}" title="Yêu thích" class="w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center transition ${isWished ? 'text-rose-600' : 'text-slate-600'}">
              ${isWished ? '♥' : '♡'}
            </button>
            <button type="button" data-toggle-compare="${bike.ma_xe}" title="So sánh" class="w-8 h-8 rounded-full shadow flex items-center justify-center text-xs font-bold transition ${isCompared ? 'bg-amber-400 text-slate-950' : 'bg-white/90 hover:bg-white text-slate-600'}">
              ⇄
            </button>
          </div>
        </div>

        <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>${escapeHtml(bike.ten_hang || '')} • ${escapeHtml(bike.phan_khuc || '')}</span>
              <span>${escapeHtml(bike.nam_san_xuat || 2026)}</span>
            </div>
            <h4 data-open-detail="${bike.ma_xe}" class="text-base font-extrabold text-slate-900 hover:text-rose-600 cursor-pointer line-clamp-1">
              ${escapeHtml(bike.ten_phien_ban)}
            </h4>
            <p class="text-xs text-slate-500">${escapeHtml(specLine)}</p>
          </div>

          <div class="space-y-3">
            <div>
              <div class="text-xl font-extrabold text-rose-600 tabular-nums">${formatVnd(bike.gia_niem_yet)}</div>
              <div class="text-[11px] text-slate-500 tabular-nums">Trả góp từ ~${formatVnd(est.kyDau)}/tháng</div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-quick-deposit="${bike.ma_xe}" ${!inStock ? 'disabled' : ''} class="bg-brand disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold py-2.5 px-3 rounded-xl transition shadow-sm">
                ${escapeHtml(depositLabel)}
              </button>
              <button type="button" data-open-detail="${bike.ma_xe}" class="border border-slate-200 hover:border-slate-900 text-slate-800 text-xs sm:text-sm font-bold py-2.5 px-3 rounded-xl transition bg-white">
                Chi tiết
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-open-detail]').forEach(el => {
    el.addEventListener('click', () => openBikeDetail(Number(el.dataset.openDetail)));
  });
  grid.querySelectorAll('[data-toggle-wish]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleWishlist(Number(el.dataset.toggleWish));
    });
  });
  grid.querySelectorAll('[data-toggle-compare]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCompare(Number(el.dataset.toggleCompare));
    });
  });
  grid.querySelectorAll('[data-quick-deposit]').forEach(el => {
    el.addEventListener('click', () => quickAddToCart(Number(el.dataset.quickDeposit), 'dat_coc', true));
  });
}

function resetAllFilters() {
  state.filters = {
    q: '',
    brands: new Set(),
    segments: new Set(),
    priceRange: '',
    onlyInStock: false,
    sort: 'default'
  };
  document.getElementById('header-search-input').value = '';
  document.querySelectorAll('.filter-brand, .filter-segment').forEach(c => { c.checked = false; });
  document.querySelectorAll('.filter-price').forEach(r => { r.checked = r.value === ''; });
  document.getElementById('filter-only-instock').checked = false;
  document.getElementById('catalog-sort').value = 'default';
  applyFilters();
}

// ==================== LIVE SEARCH AUTOCOMPLETE (Image 4) ====================
function setupLiveSearch() {
  const input = document.getElementById('header-search-input');
  const dropdown = document.getElementById('search-autocomplete');
  let timer = null;

  const renderAutocomplete = (term) => {
    const q = term.trim().toLowerCase();
    if (!q) {
      dropdown.classList.add('hidden');
      return;
    }
    const matches = state.allBikes.filter(b =>
      String(b.ten_phien_ban || '').toLowerCase().includes(q) ||
      String(b.ten_hang || '').toLowerCase().includes(q) ||
      String(b.ten_dong || '').toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      dropdown.innerHTML = `<div class="p-4 text-sm text-slate-500 text-center">Không tìm thấy mẫu xe khớp "${escapeHtml(term)}"</div>`;
      dropdown.classList.remove('hidden');
      return;
    }

    const top = matches.slice(0, 4);
    dropdown.innerHTML = `
      <div class="divide-y divide-slate-100">
        ${top.map(b => `
          <button type="button" data-ac-id="${b.ma_xe}" class="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left transition">
            <div class="flex items-center gap-3 min-w-0">
              <img src="${escapeHtml(b.anh_dai_dien)}" class="w-12 h-9 object-cover rounded-lg bg-slate-100 shrink-0" />
              <div class="min-w-0">
                <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(b.ten_phien_ban)}</div>
                <div class="text-[11px] text-slate-500">${escapeHtml(b.ten_hang || '')} • Sẵn ${b.so_luong_ton} xe</div>
              </div>
            </div>
            <div class="text-sm font-extrabold text-rose-600 tabular-nums shrink-0">${formatVnd(b.gia_niem_yet)}</div>
          </button>
        `).join('')}
      </div>
      <button type="button" id="ac-view-all" class="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-rose-600 border-t border-slate-100 transition">
        Xem tất cả ${matches.length} kết quả →
      </button>
    `;
    dropdown.classList.remove('hidden');

    dropdown.querySelectorAll('[data-ac-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        dropdown.classList.add('hidden');
        openBikeDetail(Number(btn.dataset.acId));
      });
    });

    document.getElementById('ac-view-all')?.addEventListener('click', () => {
      dropdown.classList.add('hidden');
      state.filters.q = term.trim();
      applyFilters();
      document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
    });
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => renderAutocomplete(input.value), 120);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      dropdown.classList.add('hidden');
      state.filters.q = input.value.trim();
      applyFilters();
      document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
    }
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.add('hidden');
    }
  });
}

// ==================== VEHICLE DETAIL MODAL (Image 3) ====================
async function openBikeDetail(maXe) {
  try {
    const [bikeRes, reviewRes] = await Promise.all([
      apiFetch(`/api/xe-may/${maXe}`),
      apiFetch(`/api/tien-ich/danh-gia?ma_xe=${maXe}`)
    ]);
    const bike = bikeRes.data;
    const reviews = reviewRes.data || [];

    const firstAvailableStore = (bike.ton_kho_theo_cua_hang || []).find(s => s.so_luong > 0)
      || (bike.ton_kho_theo_cua_hang || [])[0]
      || null;

    state.detailState = {
      bike,
      selectedStoreId: firstAvailableStore ? Number(firstAvailableStore.ma_cua_hang) : null,
      downPercent: 20,
      months: 12,
      showSchedule: false,
      activeImg: bike.anh_dai_dien,
      reviews
    };

    renderBikeDetail();
    openModal('modal-detail');
  } catch (err) {
    showToast(err.message || 'Không tải được chi tiết xe', 'error');
  }
}

function renderBikeDetail() {
  const { bike, selectedStoreId, downPercent, months, showSchedule, activeImg, reviews } = state.detailState;
  if (!bike) return;

  document.getElementById('detail-breadcrumb').innerHTML = `
    <span class="hover:text-slate-900 cursor-pointer" id="bc-home">Trang chủ</span> /
    <span>${escapeHtml(bike.phan_khuc || 'Xe máy')}</span> /
    <strong class="text-slate-900">${escapeHtml(bike.ten_phien_ban)}</strong>
  `;
  document.getElementById('bc-home')?.addEventListener('click', () => closeModal('modal-detail'));

  const storeOptions = bike.ton_kho_theo_cua_hang || [];
  const selectedStore = storeOptions.find(s => Number(s.ma_cua_hang) === Number(selectedStoreId)) || storeOptions[0];
  const storeStock = selectedStore ? Number(selectedStore.so_luong) : 0;

  const imgs = (bike.danh_sach_anh && bike.danh_sach_anh.length > 0)
    ? bike.danh_sach_anh.map(a => a.duong_dan_anh)
    : [bike.anh_dai_dien];
  const thumbs = imgs.length >= 2 ? imgs : [imgs[0], imgs[0]];

  const est = calcInstallmentPreview(bike.gia_niem_yet, downPercent, months, Number(state.settings.lai_suat_nam || 8));
  const onRoad = calcOnRoadPrice(bike.gia_niem_yet, {
    loaiXe: bike.loai_xe,
    cc: bike.dung_tich_xi_lanh_cc,
    regionCode: state.onRoadRegion,
    includeInsurance: state.includeTnds
  });
  const isWished = state.wishlistIds.has(Number(bike.ma_xe));
  const isCompared = state.compareIds.includes(Number(bike.ma_xe));

  const specRows = [
    ['Hãng / Dòng xe', `${bike.ten_hang || '—'} / ${bike.ten_dong || '—'}`],
    ['Loại xe', bike.phan_khuc || (bike.loai_xe === 'xe_dien' ? 'Xe điện' : 'Xe xăng')],
    ['Năm sản xuất', bike.nam_san_xuat || '2026'],
    ['Màu sắc', bike.mau_sac || 'Tiêu chuẩn'],
    ...(bike.loai_xe === 'xe_dien'
      ? [
          ['Dung lượng pin', `${bike.dung_luong_pin_kwh || '—'} kWh`],
          ['Quãng đường / sạc', `${bike.quang_duong_km || '—'} km`],
          ['Thời gian sạc', `${bike.thoi_gian_sac_gio || '—'} giờ`],
          ['Công suất động cơ', `${bike.cong_suat_kw || '—'} kW`]
        ]
      : [
          ['Dung tích xi-lanh', `${bike.dung_tich_xi_lanh_cc || '—'} cc`],
          ['Động cơ', bike.loai_dong_co || 'Tiêu chuẩn'],
          ['Hộp số', bike.hop_so || '—'],
          ['Tiêu thụ nhiên liệu', bike.muc_tieu_thu_lit_100km ? `${bike.muc_tieu_thu_lit_100km} L/100km` : '—']
        ]),
    ['Tình trạng kho', selectedStore ? `${storeStock > 0 ? `🟢 Còn ${storeStock} xe` : '🔴 Tạm hết'} tại ${selectedStore.ten_cua_hang}` : 'Đang cập nhật']
  ];

  const user = getAuthUser();
  const body = document.getElementById('detail-body');
  body.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <!-- Left: Gallery + Spec Table -->
      <div class="lg:col-span-6 space-y-5">
        <div class="rounded-2xl bg-slate-100 border border-slate-200 aspect-[4/3] overflow-hidden flex items-center justify-center">
          <img id="detail-main-img" src="${escapeHtml(activeImg)}" alt="${escapeHtml(bike.ten_phien_ban)}" class="w-full h-full object-contain p-3" />
        </div>
        <div class="grid grid-cols-4 gap-2.5">
          ${thumbs.slice(0, 4).map((url, idx) => `
            <button type="button" data-thumb-url="${escapeHtml(url)}" class="rounded-xl border-2 overflow-hidden aspect-[4/3] bg-slate-50 ${url === activeImg && idx === 0 ? 'border-slate-900' : 'border-slate-200 hover:border-slate-400'}">
              <img src="${escapeHtml(url)}" class="w-full h-full object-cover" />
            </button>
          `).join('')}
        </div>

        <!-- Specs Table -->
        <div class="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-200 font-bold text-sm text-slate-900">Thông số kỹ thuật chi tiết</div>
          <div class="divide-y divide-slate-200/70 text-sm">
            ${specRows.map(([k, v]) => `
              <div class="px-4 py-2.5 flex items-center justify-between gap-4">
                <span class="text-slate-500">${escapeHtml(k)}</span>
                <span class="font-semibold text-slate-900 text-right">${escapeHtml(v)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Right: Store, Installment Calculator & Actions -->
      <div class="lg:col-span-6 space-y-5">
        <div class="space-y-2">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold">
            Chính hãng • Đã kiểm định số khung/máy
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${escapeHtml(bike.ten_phien_ban)}</h2>
          <div class="text-3xl font-extrabold text-rose-600 tabular-nums">${formatVnd(bike.gia_niem_yet)}</div>
          ${bike.mo_ta ? `<p class="text-sm text-slate-600 leading-relaxed pt-1">${escapeHtml(bike.mo_ta)}</p>` : ''}
        </div>

        <!-- Store Selector -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500">Chọn cửa hàng nhận xe</label>
          <select id="detail-store-select" class="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-slate-900">
            ${storeOptions.map(s => `
              <option value="${s.ma_cua_hang}" ${Number(s.ma_cua_hang) === Number(selectedStoreId) ? 'selected' : ''}>
                ${escapeHtml(s.ten_cua_hang)} (Còn ${s.so_luong} xe) — ${escapeHtml(s.dia_chi)}
              </option>
            `).join('')}
          </select>
        </div>

        <!-- Installment Estimator Box -->
        <div class="bg-slate-50 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-sm font-extrabold text-slate-900">Ước tính trả góp</span>
            <span class="text-xs font-semibold text-slate-500">Lãi ${escapeHtml(state.settings.lai_suat_nam || 8)}%/năm (dư nợ giảm dần)</span>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span class="text-xs font-semibold text-slate-600">Trả trước:</span>
              <div class="flex items-center gap-1.5 flex-wrap">
                ${[10, 20, 30, 50].map(pct => `
                  <button type="button" data-down-pct="${pct}" class="pill-btn px-3 py-1.5 rounded-lg text-xs font-bold ${downPercent === pct ? 'active' : ''}">${pct}%</button>
                `).join('')}
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span class="text-xs font-semibold text-slate-600">Kỳ hạn:</span>
              <div class="flex items-center gap-1.5 flex-wrap">
                ${[6, 12, 24, 36].map(m => `
                  <button type="button" data-months="${m}" class="pill-btn px-3 py-1.5 rounded-lg text-xs font-bold ${months === m ? 'active' : ''}">${m} tháng</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
            <div class="text-xs sm:text-sm text-slate-700 tabular-nums">
              Trả trước: <strong class="text-slate-900">${formatVnd(est.traTruoc)}</strong> •
              Góp kỳ đầu: <strong class="text-rose-600">~${formatVnd(est.kyDau)}/tháng</strong>
            </div>
            <button type="button" id="btn-toggle-schedule" class="text-xs font-bold text-slate-900 hover:underline">
              ${showSchedule ? 'Ẩn lịch trả góp ▲' : 'Xem bảng từng kỳ ▼'}
            </button>
          </div>

          ${showSchedule ? `
            <div class="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white">
              <table class="w-full text-xs text-left tabular-nums">
                <thead class="bg-slate-100 text-slate-600 sticky top-0">
                  <tr>
                    <th class="px-3 py-2">Kỳ</th>
                    <th class="px-3 py-2">Tiền gốc</th>
                    <th class="px-3 py-2">Tiền lãi</th>
                    <th class="px-3 py-2 text-right">Tổng phải trả</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${est.lich.map(row => `
                    <tr>
                      <td class="px-3 py-1.5 font-semibold">Kỳ ${row.so_ky}</td>
                      <td class="px-3 py-1.5">${formatVnd(row.tien_goc)}</td>
                      <td class="px-3 py-1.5">${formatVnd(row.tien_lai)}</td>
                      <td class="px-3 py-1.5 text-right font-bold">${formatVnd(row.so_tien_phai_tra)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>

        <!-- On-Road Price Calculator Box -->
        <div id="onroad-calc-box" class="bg-sky-50/70 rounded-2xl border border-sky-200 p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-sm font-extrabold text-slate-900">Dự toán Giá lăn bánh thực tế</span>
            <span class="text-[11px] font-semibold text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full">Thuế TB + Biển số + TNDS</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Tỉnh / Thành phố đăng ký</label>
              <select id="detail-onroad-region" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900">
                ${ON_ROAD_REGIONS.map(r => `
                  <option value="${r.code}" ${r.code === onRoad.region.code ? 'selected' : ''}>${escapeHtml(r.label)}</option>
                `).join('')}
              </select>
            </div>
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-4 sm:pt-5">
              <input type="checkbox" id="detail-onroad-tnds" ${state.includeTnds ? 'checked' : ''} class="rounded border-slate-300" />
              <span>Kèm bảo hiểm TNDS 1 năm</span>
            </label>
          </div>
          <div class="bg-white rounded-xl border border-sky-100 p-3 space-y-1.5 text-xs tabular-nums">
            <div class="flex justify-between text-slate-600">
              <span>Giá xe niêm yết (VAT):</span>
              <strong class="text-slate-900">${formatVnd(onRoad.gia_niem_yet)}</strong>
            </div>
            <div class="flex justify-between text-slate-600">
              <span>Lệ phí trước bạ (${onRoad.ty_le_truoc_ba_pct}%):</span>
              <strong class="text-slate-900">${formatVnd(onRoad.thue_truoc_ba)}</strong>
            </div>
            <div class="flex justify-between text-slate-600">
              <span>Phí cấp biển số (Khu vực ${onRoad.region.area === 1 ? 'I' : onRoad.region.area === 2 ? 'II' : 'III'}):</span>
              <strong class="text-slate-900">${formatVnd(onRoad.phi_bien_so)}</strong>
            </div>
            <div class="flex justify-between text-slate-600">
              <span>Bảo hiểm TNDS bắt buộc (1 năm):</span>
              <strong class="text-slate-900">${formatVnd(onRoad.bao_hiem_tnds)}</strong>
            </div>
            <div class="pt-2 mt-1 border-t border-slate-200 flex justify-between items-center text-sm">
              <span class="font-extrabold text-slate-900">Tổng lăn bánh dự kiến:</span>
              <strong id="detail-onroad-total" class="text-base font-extrabold text-rose-600">${formatVnd(onRoad.tong_gia_lan_banh)}</strong>
            </div>
          </div>
        </div>

        <!-- Primary Action Buttons (Image 3) -->
        <div class="space-y-2.5">
          <button type="button" id="btn-detail-deposit" ${storeStock <= 0 ? 'disabled' : ''} class="w-full bg-brand disabled:bg-slate-300 text-white font-bold py-3.5 px-5 rounded-xl shadow-lg transition text-sm sm:text-base">
            ${escapeHtml(state.settings.nut_dat_coc || 'Đặt cọc giữ xe (10%)')} — ${formatVnd(Math.round(Number(bike.gia_niem_yet) * 0.1))}
          </button>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" id="btn-detail-installment" ${storeStock <= 0 ? 'disabled' : ''} class="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold py-3 px-4 rounded-xl transition text-sm">
              Mua trả góp (${downPercent}% / ${months}T)
            </button>
            <button type="button" id="btn-detail-onetime" ${storeStock <= 0 ? 'disabled' : ''} class="bg-slate-100 hover:bg-slate-200 disabled:bg-slate-100 text-slate-900 font-bold py-3 px-4 rounded-xl transition text-sm">
              Thêm vào giỏ (Mua 1 lần)
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2 pt-1">
            <button type="button" id="btn-detail-testdrive" class="border border-slate-200 hover:border-slate-400 rounded-xl py-2.5 text-xs sm:text-sm font-semibold text-slate-700 transition">
              Đặt lịch lái thử
            </button>
            <button type="button" id="btn-detail-wish" class="border border-slate-200 hover:border-rose-300 rounded-xl py-2.5 text-xs sm:text-sm font-semibold ${isWished ? 'text-rose-600 bg-rose-50 border-rose-200' : 'text-slate-700'} transition">
              ${isWished ? '♥ Đã thích' : '♡ Yêu thích'}
            </button>
            <button type="button" id="btn-detail-compare" class="border border-slate-200 hover:border-amber-400 rounded-xl py-2.5 text-xs sm:text-sm font-semibold ${isCompared ? 'text-amber-700 bg-amber-50 border-amber-300' : 'text-slate-700'} transition">
              ⇄ ${isCompared ? 'Đã chọn' : 'So sánh'}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Reviews Section -->
    <div class="mt-8 pt-7 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 space-y-3">
        <h4 class="text-base font-extrabold text-slate-900">Đánh giá từ khách hàng (${reviews.length})</h4>
        ${reviews.length === 0
          ? '<p class="text-sm text-slate-500">Chưa có đánh giá nào được duyệt cho phiên bản này.</p>'
          : `<div class="space-y-3">${reviews.map(r => `
              <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
                <div class="flex items-center justify-between mb-1">
                  <strong class="text-sm text-slate-900">${escapeHtml(r.ho_ten || 'Khách hàng')}</strong>
                  <span class="text-amber-500 text-xs font-bold">${'★'.repeat(r.so_sao)}${'☆'.repeat(5 - r.so_sao)}</span>
                </div>
                <p class="text-sm text-slate-600">${escapeHtml(r.noi_dung || '')}</p>
              </div>
            `).join('')}</div>`
        }
      </div>
      <div class="lg:col-span-5">
        <form id="form-submit-review" class="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
          <div class="text-sm font-bold text-slate-900">Gửi đánh giá của bạn</div>
          ${!user || user.vai_tro !== 'khach_hang'
            ? '<p class="text-xs text-slate-500">Vui lòng đăng nhập tài khoản khách hàng để gửi đánh giá.</p>'
            : `
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1">Số sao</label>
                <select name="so_sao" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm">
                  <option value="5">5 sao — Xuất sắc</option>
                  <option value="4">4 sao — Rất hài lòng</option>
                  <option value="3">3 sao — Khá ổn</option>
                  <option value="2">2 sao — Cần cải thiện</option>
                  <option value="1">1 sao — Không hài lòng</option>
                </select>
              </div>
              <div>
                <textarea name="noi_dung" rows="2" placeholder="Chia sẻ cảm nhận thực tế về mẫu xe..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"></textarea>
              </div>
              <button type="submit" class="w-full bg-slate-900 text-white text-xs font-bold py-2.5 rounded-xl">Gửi đánh giá</button>
            `}
        </form>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-thumb-url]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.detailState.activeImg = btn.dataset.thumbUrl;
      renderBikeDetail();
    });
  });

  document.getElementById('detail-store-select')?.addEventListener('change', (e) => {
    state.detailState.selectedStoreId = Number(e.target.value);
    renderBikeDetail();
  });

  body.querySelectorAll('[data-down-pct]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.detailState.downPercent = Number(btn.dataset.downPct);
      renderBikeDetail();
    });
  });

  body.querySelectorAll('[data-months]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.detailState.months = Number(btn.dataset.months);
      renderBikeDetail();
    });
  });

  document.getElementById('btn-toggle-schedule')?.addEventListener('click', () => {
    state.detailState.showSchedule = !state.detailState.showSchedule;
    renderBikeDetail();
  });

  document.getElementById('detail-onroad-region')?.addEventListener('change', (e) => {
    state.onRoadRegion = e.target.value;
    renderBikeDetail();
  });

  document.getElementById('detail-onroad-tnds')?.addEventListener('change', (e) => {
    state.includeTnds = e.target.checked;
    renderBikeDetail();
  });

  const addConfigured = (mode, openCartNow) => {
    if (!selectedStore || storeStock <= 0) {
      showToast('Cửa hàng đang chọn tạm hết xe này', 'warning');
      return;
    }
    addToCart({
      ma_xe: bike.ma_xe,
      ten_phien_ban: bike.ten_phien_ban,
      anh_dai_dien: bike.anh_dai_dien,
      gia_niem_yet: bike.gia_niem_yet,
      loai_xe: bike.loai_xe || null,
      dung_tich_xi_lanh_cc: bike.dung_tich_xi_lanh_cc ?? null,
      ma_cua_hang: selectedStore.ma_cua_hang,
      ten_cua_hang: selectedStore.ten_cua_hang,
      mode,
      ty_le_tra_truoc: downPercent,
      tong_so_ky: months
    });
    updateBadges();
    closeModal('modal-detail');
    if (openCartNow) {
      openCartModal();
    } else {
      showToast(`Đã thêm "${bike.ten_phien_ban}" vào giỏ xe`, 'success');
    }
  };

  document.getElementById('btn-detail-deposit')?.addEventListener('click', () => addConfigured('dat_coc', true));
  document.getElementById('btn-detail-installment')?.addEventListener('click', () => addConfigured('tra_gop', true));
  document.getElementById('btn-detail-onetime')?.addEventListener('click', () => addConfigured('mot_lan', false));

  document.getElementById('btn-detail-testdrive')?.addEventListener('click', () => openTestDriveModal(bike.ma_xe));
  document.getElementById('btn-detail-wish')?.addEventListener('click', async () => {
    await toggleWishlist(bike.ma_xe);
    renderBikeDetail();
  });
  document.getElementById('btn-detail-compare')?.addEventListener('click', () => {
    toggleCompare(bike.ma_xe);
    renderBikeDetail();
  });

  document.getElementById('form-submit-review')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await apiFetch('/api/tien-ich/danh-gia', {
        method: 'POST',
        body: {
          ma_xe: bike.ma_xe,
          so_sao: Number(fd.get('so_sao')),
          noi_dung: String(fd.get('noi_dung') || '').trim()
        }
      });
      showToast('Đã gửi đánh giá! Đánh giá sẽ hiển thị sau khi Admin duyệt.', 'success');
      e.target.reset();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ==================== CART & CHECKOUT (Guest + Logged-in) ====================
function quickAddToCart(maXe, mode = 'dat_coc', openCartNow = false) {
  const bike = state.allBikes.find(b => Number(b.ma_xe) === Number(maXe));
  if (!bike) return;
  const store = (bike.ton_kho_theo_cua_hang || []).find(s => s.so_luong > 0);
  if (!store) {
    showToast('Mẫu xe này hiện tạm hết hàng', 'warning');
    return;
  }
  addToCart({
    ma_xe: bike.ma_xe,
    ten_phien_ban: bike.ten_phien_ban,
    anh_dai_dien: bike.anh_dai_dien,
    gia_niem_yet: bike.gia_niem_yet,
    ma_cua_hang: store.ma_cua_hang,
    ten_cua_hang: store.ten_cua_hang,
    mode,
    ty_le_tra_truoc: 20,
    tong_so_ky: 12
  });
  updateBadges();
  if (openCartNow) {
    openCartModal();
  } else {
    showToast(`Đã thêm "${bike.ten_phien_ban}" vào giỏ xe`, 'success');
  }
}

let voucherReqSeq = 0;

function openCartModal() {
  renderCartModal();
  openModal('modal-cart');
  if (state.appliedVoucher && getCart().length > 0) {
    applyCartVoucher(state.appliedVoucher.ma_voucher, true);
  }
}

async function applyCartVoucher(code, silent = false) {
  const items = getCart();
  const cleanCode = String(code || '').trim().toUpperCase();
  const reqSeq = ++voucherReqSeq;
  if (!cleanCode) {
    state.appliedVoucher = null;
    if (!silent) showToast('Vui lòng nhập mã voucher', 'warning');
    renderCartModal();
    return;
  }
  try {
    const res = await apiFetch('/api/khuyen-mai/kiem-tra', {
      method: 'POST',
      body: {
        ma_voucher: cleanCode,
        items: items.map(it => ({ ma_xe: it.ma_xe, mode: it.mode }))
      }
    });
    if (reqSeq !== voucherReqSeq) return;
    state.appliedVoucher = res.data;
    if (!silent) showToast(`Đã áp dụng mã ${res.data.ma_voucher} (giảm ${formatVnd(res.data.so_tien_giam)})`, 'success');
  } catch (err) {
    if (reqSeq !== voucherReqSeq) return;
    state.appliedVoucher = null;
    if (!silent) showToast(err.message, 'error');
  }
  renderCartModal();
}

function renderCartModal() {
  const items = getCart();
  const body = document.getElementById('cart-modal-body');
  const user = getAuthUser();

  if (items.length === 0) {
    state.appliedVoucher = null;
    body.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
        <div class="text-4xl">🛒</div>
        <h4 class="text-lg font-bold text-slate-900">Giỏ xe của bạn đang trống</h4>
        <p class="text-sm text-slate-500">Chọn một mẫu xe yêu thích để đặt cọc giữ số khung hoặc đăng ký trả góp ngay.</p>
        <button type="button" id="btn-cart-browse" class="bg-brand text-white text-sm font-bold px-6 py-2.5 rounded-xl">Khám phá mẫu xe</button>
      </div>
    `;
    document.getElementById('btn-cart-browse')?.addEventListener('click', () => closeModal('modal-cart'));
    return;
  }

  const totals = getCartTotals(items);
  const perItemDiscounts = (state.appliedVoucher && Array.isArray(state.appliedVoucher.per_item_discounts) && state.appliedVoucher.per_item_discounts.length === items.length)
    ? state.appliedVoucher.per_item_discounts
    : items.map(() => 0);
  const itemDueAfterVoucher = items.map((it, idx) => {
    const disc = Number(perItemDiscounts[idx] || 0);
    if (it.mode === 'dat_coc' || disc <= 0) return getItemDueNow(it);
    const netPrice = Math.max(0, Number(it.gia_niem_yet || 0) - disc);
    if (it.mode === 'tra_gop') return Math.round((netPrice * Number(it.ty_le_tra_truoc || 20)) / 100);
    return netPrice;
  });
  const totalVoucherDiscount = perItemDiscounts.reduce((s, d) => s + Number(d || 0), 0);
  const effectiveTotalDueNow = itemDueAfterVoucher.reduce((s, v) => s + v, 0);

  const itemOnRoads = items.map((it) => {
    const bike = state.allBikes.find(b => Number(b.ma_xe) === Number(it.ma_xe));
    return calcOnRoadPrice(it.gia_niem_yet, {
      loaiXe: it.loai_xe ?? bike?.loai_xe ?? 'xe_xang',
      cc: it.dung_tich_xi_lanh_cc ?? bike?.dung_tich_xi_lanh_cc ?? null,
      regionCode: state.onRoadRegion,
      includeInsurance: state.includeTnds
    });
  });
  const totalRegTax = itemOnRoads.reduce((s, r) => s + r.thue_truoc_ba, 0);
  const totalLicenseFee = itemOnRoads.reduce((s, r) => s + r.phi_bien_so, 0);
  const totalTnds = itemOnRoads.reduce((s, r) => s + r.bao_hiem_tnds, 0);
  const totalOnRoad = itemOnRoads.reduce((s, r) => s + r.tong_gia_lan_banh, 0);
  const activeRegion = itemOnRoads[0]?.region || ON_ROAD_REGIONS[1];

  body.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Left: Cart Items -->
      <div class="lg:col-span-7 space-y-3">
        ${items.map((it, idx) => {
          const bike = state.allBikes.find(b => Number(b.ma_xe) === Number(it.ma_xe));
          const stores = bike?.ton_kho_theo_cua_hang || state.stores;
          const dueNow = itemDueAfterVoucher[idx];
          const itemDisc = Number(perItemDiscounts[idx] || 0);
          const itemRoad = itemOnRoads[idx];
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div class="flex items-start gap-4">
                <img src="${escapeHtml(it.anh_dai_dien)}" class="w-24 h-18 object-cover rounded-xl bg-slate-100 shrink-0" />
                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-2">
                    <h4 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${escapeHtml(it.ten_phien_ban)}</h4>
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                      ${it.mode === 'dat_coc' ? 'Đặt cọc 10%' : it.mode === 'tra_gop' ? 'Trả góp' : 'Mua 1 lần'}
                    </span>
                  </div>
                  <div class="text-xs text-slate-500 mt-0.5">Giá niêm yết: <strong class="tabular-nums">${formatVnd(it.gia_niem_yet)}</strong> • Lăn bánh (${escapeHtml(itemRoad.region.shortLabel)}): <strong class="text-sky-700 tabular-nums">${formatVnd(itemRoad.tong_gia_lan_banh)}</strong></div>
                  ${itemDisc > 0 ? `<div class="text-[11px] font-bold text-emerald-700 mt-0.5">Giảm voucher ${escapeHtml(state.appliedVoucher.ma_voucher)}: -${formatVnd(itemDisc)}</div>` : ''}
                  <div class="text-sm font-extrabold text-rose-600 mt-1 tabular-nums">
                    Thanh toán đợt này: ${formatVnd(dueNow)}
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <label class="block text-slate-500 font-semibold mb-1">Cửa hàng nhận xe</label>
                  <select data-cart-store="${it.uid}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium">
                    ${stores.map(s => `
                      <option value="${s.ma_cua_hang}" ${Number(s.ma_cua_hang) === Number(it.ma_cua_hang) ? 'selected' : ''}>
                        ${escapeHtml(s.ten_cua_hang)} ${s.so_luong !== undefined ? `(Còn ${s.so_luong})` : ''}
                      </option>
                    `).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-slate-500 font-semibold mb-1">Hình thức thanh toán</label>
                  <select data-cart-mode="${it.uid}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium">
                    <option value="dat_coc" ${it.mode === 'dat_coc' ? 'selected' : ''}>Đặt cọc giữ xe (10%)</option>
                    <option value="mot_lan" ${it.mode === 'mot_lan' ? 'selected' : ''}>Mua một lần (100%)</option>
                    <option value="tra_gop" ${it.mode === 'tra_gop' ? 'selected' : ''}>Trả góp 8%/năm</option>
                  </select>
                </div>
              </div>

              ${it.mode === 'tra_gop' ? `
                <div class="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <label class="block text-slate-500 font-semibold mb-1">Trả trước (%)</label>
                    <select data-cart-pct="${it.uid}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold">
                      ${[10, 20, 30, 50].map(p => `<option value="${p}" ${Number(it.ty_le_tra_truoc) === p ? 'selected' : ''}>${p}% (${formatVnd(Math.round(Math.max(0, Number(it.gia_niem_yet || 0) - itemDisc) * p / 100))})</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-slate-500 font-semibold mb-1">Kỳ hạn</label>
                    <select data-cart-months="${it.uid}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold">
                      ${[6, 12, 24, 36].map(m => `<option value="${m}" ${Number(it.tong_so_ky) === m ? 'selected' : ''}>${m} tháng</option>`).join('')}
                    </select>
                  </div>
                </div>
              ` : ''}

              <div class="flex items-center justify-end gap-4 text-xs pt-1">
                <button type="button" data-cart-detail="${it.ma_xe}" class="font-semibold text-slate-600 hover:text-slate-900">Chi tiết xe</button>
                <button type="button" data-cart-remove="${it.uid}" class="font-semibold text-rose-600 hover:underline">Xóa</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Right: Checkout Card (Image 2 Right) -->
      <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-md space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
          <span class="text-sm font-bold text-slate-700">Tổng thanh toán dự kiến</span>
          <span id="cart-due-now-total" class="text-2xl font-extrabold text-rose-600 tabular-nums">${formatVnd(effectiveTotalDueNow)}</span>
        </div>
        <div class="text-xs text-slate-500 flex justify-between">
          <span>Tổng giá trị xe (${totals.count} xe):</span>
          <strong class="text-slate-900 tabular-nums">${formatVnd(totals.totalVehiclePrice)}</strong>
        </div>
        ${totalVoucherDiscount > 0 ? `
          <div class="text-xs text-emerald-700 flex justify-between font-bold">
            <span>Giảm giá Voucher (${escapeHtml(state.appliedVoucher.ma_voucher)}):</span>
            <span class="tabular-nums">-${formatVnd(totalVoucherDiscount)}</span>
          </div>
        ` : ''}

        <!-- Voucher Box -->
        <div id="cart-voucher-box" class="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-900">Mã giảm giá / Voucher</span>
            ${state.appliedVoucher ? `<button type="button" id="btn-remove-voucher" class="text-[11px] font-bold text-rose-600 hover:underline">Bỏ mã</button>` : ''}
          </div>
          <div class="flex gap-2">
            <input type="text" id="co-voucher-code" value="${escapeHtml(state.appliedVoucher?.ma_voucher || '')}" placeholder="Nhập mã (vd: MOTOVN500)" class="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono uppercase focus:outline-none focus:border-slate-900" />
            <button type="button" id="btn-apply-voucher" class="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-1.5 rounded-lg shrink-0">Áp dụng</button>
          </div>
          ${state.publicVouchers.length > 0 ? `
            <div class="flex flex-wrap gap-1.5 pt-0.5">
              ${state.publicVouchers.slice(0, 4).map(v => `
                <button type="button" data-pick-voucher="${escapeHtml(v.ma_voucher)}" class="px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold transition ${state.appliedVoucher?.ma_voucher === v.ma_voucher ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-100'}">
                  ${escapeHtml(v.ma_voucher)}
                </button>
              `).join('')}
            </div>
          ` : ''}
          <div class="text-[11px] text-slate-500">Áp dụng cho xe chọn <strong>Mua 1 lần</strong> hoặc <strong>Trả góp</strong> (không giảm tiền cọc giữ xe 10%).</div>
        </div>

        <!-- Cart On-Road Estimate -->
        <div id="cart-onroad-box" class="rounded-xl bg-sky-50/70 border border-sky-200 p-3 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-slate-900">Ước tính lăn bánh (${escapeHtml(activeRegion.shortLabel)})</span>
            <strong id="cart-onroad-total" class="text-sm font-extrabold text-sky-800 tabular-nums">${formatVnd(totalOnRoad)}</strong>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
            <select id="cart-onroad-region" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800">
              ${ON_ROAD_REGIONS.map(r => `
                <option value="${r.code}" ${r.code === activeRegion.code ? 'selected' : ''}>${escapeHtml(r.label)}</option>
              `).join('')}
            </select>
            <label class="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" id="cart-onroad-tnds" ${state.includeTnds ? 'checked' : ''} class="rounded border-slate-300" />
              <span>BH TNDS 1 năm</span>
            </label>
          </div>
          <div class="text-[11px] text-slate-600 flex flex-wrap justify-between gap-x-3 gap-y-0.5 tabular-nums pt-1 border-t border-sky-100">
            <span>Trước bạ: <strong>${formatVnd(totalRegTax)}</strong></span>
            <span>Biển số: <strong>${formatVnd(totalLicenseFee)}</strong></span>
            <span>TNDS: <strong>${formatVnd(totalTnds)}</strong></span>
          </div>
        </div>

        <form id="form-checkout-cart" ${!user ? 'novalidate' : ''} class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Email nhận hóa đơn &amp; biên lai (có thể nhập email người thân) *</label>
            <input type="email" id="co-email" ${user ? 'required' : ''} value="${escapeHtml(user?.email || '')}" placeholder="email_nguoi_nhan@gmail.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
            <p class="text-[11px] text-slate-400 mt-1">Toàn bộ xác nhận đơn, biên lai thanh toán &amp; bàn giao xe của đơn này sẽ gửi về email trên.</p>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ nhận xe / Liên hệ</label>
            <input type="text" id="co-address" value="${escapeHtml(user?.dia_chi || '')}" placeholder="Nhận tại showroom hoặc địa chỉ giao xe" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Phương thức thanh toán</label>
            <div class="grid grid-cols-3 gap-2">
              ${[
                ['chuyen_khoan', 'Chuyển khoản'],
                ['tien_mat', 'Tiền mặt'],
                ['cong_thanh_toan', 'Cổng TT']
              ].map(([val, lbl]) => `
                <button type="button" data-co-method="${val}" class="pill-btn pill-btn-brand py-2 px-2 rounded-xl text-xs font-bold ${state.checkoutMethod === val ? 'active' : ''}">${lbl}</button>
              `).join('')}
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú đơn</label>
            <input type="text" id="co-note" placeholder="Ví dụ: Chọn màu trắng, nhận cuối tuần..." class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>

          ${!user ? `
            <div class="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
              Bạn chưa đăng nhập. Bấm nút bên dưới để đăng nhập hoặc tạo tài khoản nhanh — giỏ xe của bạn sẽ được giữ nguyên!
            </div>
          ` : user.vai_tro === 'admin' ? `
            <div class="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              Bạn đang đăng nhập tài khoản Admin. Vui lòng đăng nhập tài khoản Khách hàng để đặt mua xe.
            </div>
          ` : ''}

          <button type="submit" id="btn-submit-checkout" class="w-full bg-brand text-white font-bold py-3.5 rounded-xl shadow-lg transition text-sm">
            ${user ? 'Xác nhận đặt cọc & Thanh toán' : 'Đăng nhập để Xác nhận & Thanh toán'}
          </button>
        </form>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-cart-store]').forEach(sel => {
    sel.addEventListener('change', () => {
      const store = state.stores.find(s => Number(s.ma_cua_hang) === Number(sel.value));
      updateCartItem(sel.dataset.cartStore, {
        ma_cua_hang: Number(sel.value),
        ten_cua_hang: store?.ten_cua_hang || ''
      });
      renderCartModal();
    });
  });

  body.querySelectorAll('[data-cart-mode]').forEach(sel => {
    sel.addEventListener('change', () => {
      updateCartItem(sel.dataset.cartMode, { mode: sel.value });
      if (state.appliedVoucher) applyCartVoucher(state.appliedVoucher.ma_voucher, true);
      else renderCartModal();
    });
  });

  body.querySelectorAll('[data-cart-pct]').forEach(sel => {
    sel.addEventListener('change', () => {
      updateCartItem(sel.dataset.cartPct, { ty_le_tra_truoc: Number(sel.value) });
      renderCartModal();
    });
  });

  body.querySelectorAll('[data-cart-months]').forEach(sel => {
    sel.addEventListener('change', () => {
      updateCartItem(sel.dataset.cartMonths, { tong_so_ky: Number(sel.value) });
      renderCartModal();
    });
  });

  body.querySelectorAll('[data-cart-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      removeCartItem(btn.dataset.cartRemove);
      updateBadges();
      if (state.appliedVoucher && getCart().length > 0) applyCartVoucher(state.appliedVoucher.ma_voucher, true);
      else renderCartModal();
    });
  });

  body.querySelectorAll('[data-cart-detail]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal('modal-cart');
      openBikeDetail(Number(btn.dataset.cartDetail));
    });
  });

  body.querySelectorAll('[data-co-method]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.checkoutMethod = btn.dataset.coMethod;
      renderCartModal();
    });
  });

  document.getElementById('cart-onroad-region')?.addEventListener('change', (e) => {
    state.onRoadRegion = e.target.value;
    renderCartModal();
  });

  document.getElementById('cart-onroad-tnds')?.addEventListener('change', (e) => {
    state.includeTnds = e.target.checked;
    renderCartModal();
  });

  document.getElementById('btn-apply-voucher')?.addEventListener('click', () => {
    const code = document.getElementById('co-voucher-code')?.value;
    applyCartVoucher(code, false);
  });

  document.getElementById('btn-remove-voucher')?.addEventListener('click', () => {
    state.appliedVoucher = null;
    renderCartModal();
  });

  body.querySelectorAll('[data-pick-voucher]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyCartVoucher(btn.dataset.pickVoucher, false);
    });
  });

  document.getElementById('form-checkout-cart')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentUser = getAuthUser();
    if (!currentUser) {
      closeModal('modal-cart');
      openAuthModal('login', () => openCartModal());
      return;
    }
    if (currentUser.vai_tro !== 'khach_hang') {
      showToast('Chỉ tài khoản khách hàng mới được phép đặt xe', 'warning');
      return;
    }

    const submitBtn = document.getElementById('btn-submit-checkout');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang khóa số khung & gửi Email...';

    try {
      const payload = {
        items: items.map(it => ({
          ma_xe: it.ma_xe,
          ma_cua_hang: it.ma_cua_hang,
          mode: it.mode,
          ty_le_tra_truoc: it.ty_le_tra_truoc,
          tong_so_ky: it.tong_so_ky
        })),
        phuong_thuc: state.checkoutMethod,
        dia_chi_nhan_xe: document.getElementById('co-address').value.trim(),
        email_nhan: document.getElementById('co-email').value.trim(),
        ghi_chu: document.getElementById('co-note').value.trim(),
        ma_voucher: state.appliedVoucher?.ma_voucher || undefined
      };

      const idemKey = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `chk-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const res = await apiFetch('/api/thanh-toan/chot-gio-hang', {
        method: 'POST',
        headers: { 'Idempotency-Key': idemKey },
        body: payload
      });

      clearCart();
      state.appliedVoucher = null;
      updateBadges();
      closeModal('modal-cart');
      // Refresh catalog stock
      const bikesRes = await apiFetch('/api/xe-may');
      state.allBikes = bikesRes.data || [];
      applyFilters();

      renderReceiptModal(res.data);
      openModal('modal-receipt');
    } catch (err) {
      showToast(err.message || 'Không thể hoàn tất đặt hàng', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Xác nhận đặt cọc & Thanh toán';
    }
  });
}

let gatewayPollTimer = null;

function stopGatewayPolling() {
  if (gatewayPollTimer) {
    clearInterval(gatewayPollTimer);
    gatewayPollTimer = null;
  }
}

async function openPaymentGatewayModal(paymentId) {
  stopGatewayPolling();
  const body = document.getElementById('gateway-modal-body');
  if (!body) return;
  body.innerHTML = `<div class="py-10 text-center text-sm text-slate-500">Đang khởi tạo cổng thanh toán PayOS #TT-${Number(paymentId)}...</div>`;
  openModal('modal-gateway');

  const renderStatus = async (sync = false) => {
    const stRes = await apiFetch(`/api/thanh-toan/${paymentId}/trang-thai-cong${sync ? '?sync=1' : ''}`);
    return stRes.data;
  };

  try {
    const initRes = await apiFetch(`/api/thanh-toan/${paymentId}/khoi-tao-cong`, { method: 'POST', body: {} });
    if (initRes.alreadyPaid) {
      body.innerHTML = `
        <div class="text-center py-6 space-y-2">
          <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">✓</div>
          <div class="text-lg font-extrabold text-slate-900">Giao dịch #TT-${paymentId} đã thanh toán thành công!</div>
          <div class="text-xs font-mono text-slate-500">${escapeHtml(initRes.data?.ma_giao_dich || '')}</div>
        </div>
      `;
      return;
    }

    const gw = initRes.data || {};
    const payos = gw.payos || {};
    const vqr = gw.vietqr || {};

    body.innerHTML = `
      <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
        <div>
          <div class="text-xs text-slate-500">Mã giao dịch</div>
          <div class="font-mono font-extrabold text-slate-900">#TT-${gw.ma_thanh_toan}</div>
        </div>
        <div class="text-right">
          <div class="text-xs text-slate-500">Số tiền cần thanh toán</div>
          <div class="text-lg font-extrabold text-rose-600 tabular-nums">${formatVnd(gw.so_tien)}</div>
        </div>
      </div>

      ${payos.ok && payos.checkoutUrl ? `
        <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
          <div class="text-xs font-bold text-emerald-900">Liên kết thanh toán PayOS đã sẵn sàng (OrderCode: ${escapeHtml(String(payos.orderCode))})</div>
          <a href="${escapeHtml(payos.checkoutUrl)}" target="_blank" rel="noopener" class="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition">
            Mở trang thanh toán PayOS ↗
          </a>
        </div>
      ` : payos.configured ? `
        <div class="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          <strong>Lưu ý PayOS API:</strong> ${escapeHtml(payos.reason || 'Chưa tạo được link PayOS')}${payos.duplicate_key_warning ? ' (PAYOS_API_KEY đang trùng PAYOS_CLIENT_ID — hãy kiểm tra lại API Key trên my.payos.vn).' : ''}
        </div>
      ` : ''}

      ${vqr.qrUrl ? `
        <div class="text-center space-y-2 border border-slate-200 rounded-2xl p-4 bg-white">
          <img src="${escapeHtml(vqr.qrUrl)}" alt="QR Chuyển khoản" class="w-56 h-56 object-contain mx-auto rounded-xl border border-slate-100" />
          <div class="text-xs text-slate-600 space-y-0.5">
            <div>Ngân hàng: <strong>${escapeHtml(vqr.bankId)}</strong> • STK: <strong class="font-mono">${escapeHtml(vqr.accountNo)}</strong></div>
            <div>Chủ TK: <strong>${escapeHtml(vqr.accountName)}</strong></div>
            <div>Nội dung CK: <strong class="font-mono text-rose-600">${escapeHtml(vqr.transferContent)}</strong></div>
          </div>
        </div>
      ` : ''}

      <div class="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
        <label class="block text-[11px] font-bold text-slate-700">Email nhận biên lai thanh toán (có thể gửi cho người thân)</label>
        <div class="flex gap-2">
          <input type="email" id="gw-email-nhan" value="${escapeHtml(gw.email_nhan || getAuthUser()?.email || '')}" placeholder="email_nhan_bien_lai@gmail.com" class="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:border-slate-900" />
          <button type="button" id="btn-gw-save-email" class="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">Lưu email</button>
        </div>
      </div>

      <div id="gw-poll-status" class="text-xs text-center text-slate-500">Đang tự động kiểm tra trạng thái thanh toán...</div>

      <div class="flex flex-wrap gap-2">
        <button type="button" id="btn-gw-check-now" class="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition">
          Tôi đã thanh toán — Kiểm tra ngay
        </button>
        ${gw.sandbox_mode ? `
          <button type="button" id="btn-gw-sandbox-ok" class="bg-sky-50 border border-sky-200 text-sky-800 font-bold py-2.5 px-3 rounded-xl text-xs hover:bg-sky-100">
            Mô phỏng PayOS OK (Sandbox)
          </button>
        ` : ''}
      </div>
    `;

    const handlePaid = (statusData) => {
      stopGatewayPolling();
      showToast(`Thanh toán #TT-${paymentId} thành công!`, 'success');
      body.innerHTML = `
        <div class="text-center py-6 space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">✓</div>
          <div class="text-lg font-extrabold text-slate-900">Thanh toán #TT-${paymentId} thành công!</div>
          <div class="text-xs font-mono text-slate-500">Mã đối soát: ${escapeHtml(statusData?.ma_giao_dich || '')}</div>
          <button type="button" data-close-modal="modal-gateway" class="bg-slate-900 text-white text-xs font-bold px-5 py-2.5 rounded-xl">Đóng</button>
        </div>
      `;
      if (!document.getElementById('modal-account')?.classList.contains('hidden')) {
        renderAccountHubTab();
      }
    };

    const getGwEmailValue = () => document.getElementById('gw-email-nhan')?.value?.trim() || '';

    document.getElementById('btn-gw-save-email')?.addEventListener('click', async () => {
      const emailVal = getGwEmailValue();
      try {
        await apiFetch(`/api/thanh-toan/${paymentId}/khoi-tao-cong`, {
          method: 'POST',
          body: { email_nhan: emailVal, update_email_only: true }
        });
        showToast(`Đã cập nhật email nhận biên lai: ${emailVal}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-gw-check-now')?.addEventListener('click', async () => {
      const stEl = document.getElementById('gw-poll-status');
      if (stEl) stEl.textContent = 'Đang đồng bộ với PayOS API...';
      try {
        const emailVal = getGwEmailValue();
        if (emailVal) {
          await apiFetch(`/api/thanh-toan/${paymentId}/khoi-tao-cong`, {
            method: 'POST',
            body: { email_nhan: emailVal, update_email_only: true }
          }).catch(() => {});
        }
        const st = await renderStatus(true);
        if (st?.trang_thai === 'thanh_cong') {
          handlePaid(st);
        } else {
          const pStatus = st?.payos_sync?.payos_status || st?.trang_thai || 'cho_thanh_toan';
          if (stEl) stEl.textContent = `Trạng thái hiện tại: ${pStatus}. Hệ thống vẫn đang theo dõi...`;
        }
      } catch (err) {
        if (stEl) stEl.textContent = err.message;
      }
    });

    document.getElementById('btn-gw-sandbox-ok')?.addEventListener('click', async () => {
      try {
        const emailVal = getGwEmailValue();
        const sb = await apiFetch('/api/thanh-toan/gateway/sandbox-confirm', {
          method: 'POST',
          body: { ma_thanh_toan: paymentId, status: 'success', email_nhan: emailVal || undefined }
        });
        handlePaid(sb.data);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    gatewayPollTimer = setInterval(async () => {
      const modalEl = document.getElementById('modal-gateway');
      if (!modalEl || modalEl.classList.contains('hidden')) {
        stopGatewayPolling();
        return;
      }
      try {
        const st = await renderStatus(true);
        if (st?.trang_thai === 'thanh_cong') {
          handlePaid(st);
        }
      } catch {}
    }, 4500);
  } catch (err) {
    body.innerHTML = `<div class="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-700">${escapeHtml(err.message)}</div>`;
  }
}

function renderReceiptModal(receipt) {
  const box = document.getElementById('receipt-body');
  const email = receipt.email || {};
  const emailUrl = email.local_preview_url || email.preview_url;

  box.innerHTML = `
    <div class="text-center space-y-2 pb-5 border-b border-slate-200">
      <div class="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">✓</div>
      <h3 class="text-2xl font-extrabold text-slate-900">Đặt xe thành công!</h3>
      <p class="text-sm text-slate-600">Hệ thống đã tự động khóa số khung xe chính hãng và ghi nhận yêu cầu thanh toán.</p>
    </div>

    <div class="py-5 space-y-3">
      ${(receipt.items || []).map(it => `
        <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-4">
          <div>
            <div class="text-xs font-bold text-rose-600">#${escapeHtml(it.ref_code)} • ${escapeHtml(it.hinh_thuc_label)}</div>
            <div class="text-sm font-extrabold text-slate-900 mt-0.5">${escapeHtml(it.ten_xe)}</div>
            <div class="text-xs text-slate-500 mt-1">Số khung giữ riêng: <strong class="font-mono text-slate-900">${escapeHtml(it.so_khung)}</strong></div>
            <div class="text-xs text-slate-500">Showroom: ${escapeHtml(it.cua_hang)}</div>
          </div>
          <div class="text-right shrink-0 space-y-1.5">
            <div class="text-base font-extrabold text-slate-900 tabular-nums">${formatVnd(it.so_tien_can_thanh_toan)}</div>
            ${Number(it.so_tien_giam || 0) > 0 ? `<div class="text-[11px] font-bold text-emerald-700">Đã giảm -${formatVnd(it.so_tien_giam)}</div>` : ''}
            ${it.ma_thanh_toan && receipt.phuong_thuc !== 'tien_mat' ? `
              <button type="button" data-open-gateway="${it.ma_thanh_toan}" class="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition">
                💳 Thanh toán PayOS / QR
              </button>
            ` : ''}
          </div>
        </div>
      `).join('')}

      ${receipt.phuong_thuc === 'chuyen_khoan' ? `
        <div class="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-xs text-sky-900 space-y-1">
          <div class="font-bold text-sm">Thông tin chuyển khoản nhanh</div>
          <div>Ngân hàng: <strong>Vietcombank — CN Hà Nội</strong> • STK: <strong class="font-mono">1026868999</strong></div>
          <div>Chủ TK: <strong>SHOWROOM ${(state.settings.ten_thuong_hieu || 'MOTOVN').toUpperCase()}</strong></div>
          <div>Số tiền: <strong class="tabular-nums">${formatVnd(receipt.tong_thanh_toan_ngay)}</strong> • Nội dung: <strong class="font-mono">${(receipt.items || []).map(x => x.ref_code).join(' ')}</strong></div>
        </div>
      ` : ''}

      <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="text-xs text-emerald-900">
          <div class="font-bold text-sm">Email xác nhận đã gửi tới ${escapeHtml(email.to || '')}</div>
          <div>Chế độ gửi: ${email.mode === 'smtp' ? 'SMTP Gmail thực tế' : email.mode === 'ethereal' ? 'Ethereal Sandbox + Bản lưu HTML' : 'Bản lưu HTML nội bộ'}</div>
        </div>
        <div class="flex flex-wrap gap-2">
          ${emailUrl ? `<a href="${escapeHtml(emailUrl)}" target="_blank" class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition">Mở xem Email ↗</a>` : ''}
          ${email.preview_url && email.preview_url !== emailUrl ? `<a href="${escapeHtml(email.preview_url)}" target="_blank" class="bg-white border border-emerald-300 text-emerald-800 text-xs font-bold px-3 py-2 rounded-xl">Ethereal ↗</a>` : ''}
        </div>
      </div>
    </div>

    <div class="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-slate-100">
      <button type="button" id="btn-receipt-account" class="bg-slate-900 text-white text-sm font-bold px-5 py-2.5 rounded-xl">Xem Đơn hàng của tôi</button>
      <button type="button" data-close-modal="modal-receipt" class="border border-slate-200 text-slate-700 text-sm font-bold px-5 py-2.5 rounded-xl">Đóng</button>
    </div>
  `;

  document.getElementById('btn-receipt-account')?.addEventListener('click', () => {
    closeModal('modal-receipt');
    openAccountHub('orders');
  });

  box.querySelectorAll('[data-open-gateway]').forEach((btn) => {
    btn.addEventListener('click', () => openPaymentGatewayModal(Number(btn.dataset.openGateway)));
  });
}

// ==================== WISHLIST & COMPARE ====================
async function toggleWishlist(maXe) {
  const user = getAuthUser();
  const id = Number(maXe);
  if (!user || user.vai_tro !== 'khach_hang') {
    if (state.wishlistIds.has(id)) state.wishlistIds.delete(id);
    else state.wishlistIds.add(id);
    localStorage.setItem(GUEST_WISH_KEY, JSON.stringify([...state.wishlistIds]));
    updateBadges();
    renderCatalog();
    showToast(state.wishlistIds.has(id) ? 'Đã lưu vào danh sách yêu thích' : 'Đã bỏ yêu thích', 'info');
    return;
  }

  try {
    if (state.wishlistIds.has(id)) {
      const recId = state.wishlistRecordMap.get(id);
      if (recId) await apiFetch(`/api/tien-ich/yeu-thich/${recId}`, { method: 'DELETE' });
      state.wishlistIds.delete(id);
      state.wishlistRecordMap.delete(id);
      showToast('Đã bỏ khỏi yêu thích', 'info');
    } else {
      const res = await apiFetch('/api/tien-ich/yeu-thich', { method: 'POST', body: { ma_xe: id } });
      state.wishlistIds.add(id);
      state.wishlistRecordMap.set(id, Number(res.data.ma_yeu_thich));
      showToast('Đã thêm vào yêu thích', 'success');
    }
    updateBadges();
    renderCatalog();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openWishlistModal() {
  const body = document.getElementById('wishlist-body');
  const bikes = state.allBikes.filter(b => state.wishlistIds.has(Number(b.ma_xe)));
  if (bikes.length === 0) {
    body.innerHTML = `<p class="text-sm text-slate-500 text-center py-8">Chưa có mẫu xe yêu thích nào. Hãy nhấn ♡ trên thẻ xe để lưu lại.</p>`;
  } else {
    body.innerHTML = `<div class="space-y-3">${bikes.map(b => `
      <div class="flex items-center justify-between gap-4 p-3 rounded-2xl border border-slate-200 bg-slate-50">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${escapeHtml(b.anh_dai_dien)}" class="w-16 h-12 rounded-xl object-cover bg-white" />
          <div class="min-w-0">
            <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(b.ten_phien_ban)}</div>
            <div class="text-xs font-extrabold text-rose-600 tabular-nums">${formatVnd(b.gia_niem_yet)}</div>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" data-wish-view="${b.ma_xe}" class="bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-xl">Xem xe</button>
          <button type="button" data-wish-del="${b.ma_xe}" class="text-xs font-semibold text-rose-600 px-2 py-2">Bỏ</button>
        </div>
      </div>
    `).join('')}</div>`;

    body.querySelectorAll('[data-wish-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeModal('modal-wishlist');
        openBikeDetail(Number(btn.dataset.wishView));
      });
    });
    body.querySelectorAll('[data-wish-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await toggleWishlist(Number(btn.dataset.wishDel));
        openWishlistModal();
      });
    });
  }
  openModal('modal-wishlist');
}

function toggleCompare(maXe) {
  const id = Number(maXe);
  if (state.compareIds.includes(id)) {
    state.compareIds = state.compareIds.filter(x => x !== id);
    showToast('Đã bỏ khỏi danh sách so sánh', 'info');
  } else {
    if (state.compareIds.length >= 3) {
      showToast('Chỉ được so sánh tối đa 3 xe cùng lúc', 'warning');
      return;
    }
    state.compareIds.push(id);
    showToast(`Đã thêm vào so sánh (${state.compareIds.length}/3)`, 'success');
  }
  localStorage.setItem(COMPARE_KEY, JSON.stringify(state.compareIds));
  updateBadges();
  renderCatalog();
}

async function openCompareModal() {
  const body = document.getElementById('compare-body');
  if (state.compareIds.length < 2) {
    body.innerHTML = `<div class="text-center py-8 space-y-2">
      <p class="text-sm text-slate-600">Hãy chọn ít nhất <strong>2 mẫu xe</strong> (bấm nút ⇄ trên thẻ xe) để so sánh thông số kỹ thuật.</p>
      <p class="text-xs text-slate-400">Hiện đã chọn: ${state.compareIds.length}/3 xe</p>
    </div>`;
    openModal('modal-compare');
    return;
  }

  try {
    const res = await apiFetch(`/api/xe-may/so-sanh?ids=${state.compareIds.join(',')}`);
    const list = res.data || [];
    const rows = [
      ['Hãng xe', b => b.ten_hang || '—'],
      ['Phân khúc', b => b.phan_khuc || '—'],
      ['Giá niêm yết', b => `<strong class="text-rose-600 tabular-nums">${formatVnd(b.gia_niem_yet)}</strong>`],
      ['Tồn kho sẵn', b => `${b.so_luong_ton} xe`],
      ['Năm sản xuất', b => b.nam_san_xuat || '2026'],
      ['Dung tích / Pin', b => b.loai_xe === 'xe_dien' ? `${b.dung_luong_pin_kwh || '—'} kWh (${b.quang_duong_km || '—'} km)` : `${b.dung_tich_xi_lanh_cc || '—'} cc`],
      ['Hộp số / Công suất', b => b.loai_xe === 'xe_dien' ? `${b.cong_suat_kw || '—'} kW` : (b.hop_so || '—')],
      ['Màu sắc', b => b.mau_sac || '—']
    ];

    body.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left border-collapse">
          <thead>
            <tr>
              <th class="p-3 bg-slate-50 border border-slate-200 w-40">Tiêu chí</th>
              ${list.map(b => `
                <th class="p-3 bg-slate-50 border border-slate-200 text-center">
                  <img src="${escapeHtml(b.anh_dai_dien)}" class="w-28 h-20 object-cover rounded-xl mx-auto mb-2" />
                  <div class="font-extrabold text-slate-900">${escapeHtml(b.ten_phien_ban)}</div>
                  <button type="button" data-cmp-remove="${b.ma_xe}" class="text-[11px] text-rose-600 font-semibold mt-1 hover:underline">Bỏ so sánh</button>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(([label, fn]) => `
              <tr>
                <td class="p-3 border border-slate-200 font-semibold text-slate-600 bg-slate-50/50">${label}</td>
                ${list.map(b => `<td class="p-3 border border-slate-200 text-center">${fn(b)}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    body.querySelectorAll('[data-cmp-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        toggleCompare(Number(btn.dataset.cmpRemove));
        openCompareModal();
      });
    });
    openModal('modal-compare');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==================== ACCOUNT HUB (Orders, Deposits, Installments, Test Drives, Emails) ====================
async function openAccountHub(tab = 'orders') {
  const user = getAuthUser();
  if (!user) {
    openAuthModal('login', () => openAccountHub(tab));
    return;
  }
  state.accountTab = tab;
  document.getElementById('account-hub-subtitle').textContent = `${user.ho_ten} (${user.email})`;
  document.querySelectorAll('.acct-tab').forEach(btn => {
    const active = btn.dataset.acctTab === tab;
    btn.className = `acct-tab px-4 py-3 text-sm whitespace-nowrap border-b-2 transition ${active ? 'font-bold border-slate-900 text-slate-900' : 'font-semibold border-transparent text-slate-500 hover:text-slate-900'}`;
  });
  openModal('modal-account');
  await renderAccountHubTab();
}

async function renderAccountHubTab() {
  const body = document.getElementById('account-hub-body');
  body.innerHTML = `<div class="py-10 text-center text-sm text-slate-500">Đang tải dữ liệu...</div>`;

  const bikeMap = new Map(state.allBikes.map(b => [Number(b.ma_xe), b]));
  const storeMap = new Map(state.stores.map(s => [Number(s.ma_cua_hang), s]));

  try {
    if (state.accountTab === 'orders') {
      const [ordersRes, payRes, appRes] = await Promise.all([
        apiFetch('/api/don-hang'),
        apiFetch('/api/thanh-toan'),
        apiFetch('/api/tham-dinh').catch(() => ({ data: [] }))
      ]);
      const orders = ordersRes.data || [];
      const payments = payRes.data || [];
      const appraisals = appRes.data || [];
      const appraisalByOrder = new Map(appraisals.map(a => [Number(a.ma_don_hang), a]));

      if (orders.length === 0) {
        body.innerHTML = `<p class="text-sm text-slate-500 text-center py-8">Bạn chưa có đơn hàng nào.</p>`;
        return;
      }

      body.innerHTML = `<div class="space-y-4">${orders.map(o => {
        const bike = bikeMap.get(Number(o.ma_xe));
        const store = storeMap.get(Number(o.ma_cua_hang));
        const orderPays = payments.filter(p => Number(p.ma_don_hang) === Number(o.ma_don_hang));
        const hasPendingOrPaid = orderPays.some(p => ['cho_thanh_toan', 'thanh_cong'].includes(p.trang_thai));
        const appraisal = appraisalByOrder.get(Number(o.ma_don_hang));
        return `
          <div class="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 bg-slate-50/50">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="font-mono font-bold text-sm text-slate-900">#DH-${o.ma_don_hang}</span>
                ${renderStatusBadge(o.trang_thai)}
                <span class="text-xs px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-semibold">
                  ${o.hinh_thuc_thanh_toan === 'tra_gop' ? `Trả góp ${o.tong_so_ky} kỳ (${o.ty_le_tra_truoc}%)` : 'Mua 1 lần'}
                </span>
              </div>
              <span class="text-xs text-slate-500">${formatDateTime(o.ngay_dat)}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="font-extrabold text-slate-900">${escapeHtml(bike?.ten_phien_ban || `Mẫu xe #${o.ma_xe}`)}</div>
                <div class="text-xs text-slate-500">Showroom: ${escapeHtml(store?.ten_cua_hang || o.dia_chi_nhan_xe || '—')}</div>
              </div>
              <div class="text-right space-y-1">
                <div class="text-base font-extrabold text-rose-600 tabular-nums">${formatVnd(o.tong_tien)}</div>
                <div class="flex flex-wrap justify-end gap-1.5">
                  <button type="button" data-cust-pdf-order="${o.ma_don_hang}" class="bg-white border border-slate-300 text-slate-800 text-xs font-bold px-2.5 py-1 rounded-lg hover:bg-slate-100">📄 PDF Hóa đơn</button>
                  ${!hasPendingOrPaid && o.trang_thai !== 'da_huy' && o.trang_thai !== 'hoan_thanh' ? `
                    <button type="button" data-pay-order="${o.ma_don_hang}" data-pay-type="${o.hinh_thuc_thanh_toan}" data-pay-amt="${o.tong_tien}" class="bg-brand text-white text-xs font-bold px-3 py-1 rounded-lg">
                      Tạo giao dịch thanh toán
                    </button>
                  ` : ''}
                </div>
              </div>
            </div>
            ${o.hinh_thuc_thanh_toan === 'tra_gop' && o.trang_thai !== 'da_huy' ? `
              <div class="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-semibold text-slate-700">Hồ sơ thẩm định:</span>
                  ${appraisal ? renderStatusBadge(appraisal.trang_thai) : '<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">Chưa nộp hồ sơ</span>'}
                  ${appraisal?.ngay_hen_nhan_xe ? `<span class="text-emerald-700 font-semibold">• Hẹn: ${escapeHtml(formatDate(appraisal.ngay_hen_nhan_xe))}</span>` : ''}
                </div>
                <div class="flex flex-wrap gap-2">
                  ${(!appraisal || appraisal.trang_thai !== 'dat_dieu_kien') ? `
                    <button type="button" data-open-appraisal="${o.ma_don_hang}" class="bg-slate-900 text-white font-bold px-3 py-1.5 rounded-lg">
                      ${appraisal ? 'Cập nhật / Bổ sung hồ sơ' : 'Nộp hồ sơ thẩm định'}
                    </button>
                  ` : ''}
                  ${appraisal ? `
                    <button type="button" data-print-appraisal="${appraisal.ma_ho_so}" class="bg-sky-50 text-sky-700 border border-sky-200 font-bold px-3 py-1.5 rounded-lg">
                      🖨️ In phiếu / Giấy hẹn
                    </button>
                  ` : ''}
                </div>
              </div>
            ` : ''}
            ${orderPays.length > 0 ? `
              <div class="pt-2 border-t border-slate-200/70 space-y-1">
                ${orderPays.map(p => `
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>Thanh toán #TT-${p.ma_thanh_toan} (${p.loai_thanh_toan}) • ${p.phuong_thuc}</span>
                    <span class="flex items-center gap-2 font-bold tabular-nums">
                      ${formatVnd(p.so_tien)} ${renderStatusBadge(p.trang_thai)}
                      ${p.trang_thai === 'cho_thanh_toan' && p.phuong_thuc !== 'tien_mat' ? `
                        <button type="button" data-open-gateway="${p.ma_thanh_toan}" class="bg-slate-900 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:bg-slate-800">💳 Thanh toán PayOS</button>
                      ` : ''}
                    </span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}</div>`;

      body.querySelectorAll('[data-open-appraisal]').forEach(btn => {
        btn.addEventListener('click', () => {
          const orderId = Number(btn.dataset.openAppraisal);
          const ord = orders.find(x => Number(x.ma_don_hang) === orderId);
          const existing = appraisalByOrder.get(orderId) || null;
          if (ord) renderAppraisalFormInHub(ord, existing, bikeMap.get(Number(ord.ma_xe)));
        });
      });

      body.querySelectorAll('[data-print-appraisal]').forEach(btn => {
        btn.addEventListener('click', () => renderAppraisalSlipInHub(Number(btn.dataset.printAppraisal)));
      });

      body.querySelectorAll('[data-cust-pdf-order]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await downloadProtectedFile(`/api/xuat/pdf/hoa-don/${btn.dataset.custPdfOrder}`, `hoa-don-DH-${btn.dataset.custPdfOrder}.pdf`);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      body.querySelectorAll('[data-open-gateway]').forEach(btn => {
        btn.addEventListener('click', () => openPaymentGatewayModal(Number(btn.dataset.openGateway)));
      });

      body.querySelectorAll('[data-pay-order]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const orderId = Number(btn.dataset.payOrder);
          const type = btn.dataset.payType;
          const amt = Number(btn.dataset.payAmt);
          try {
            if (type === 'tra_gop') {
              await apiFetch('/api/thanh-toan/tra-truoc', { method: 'POST', body: { ma_don_hang: orderId, phuong_thuc: 'chuyen_khoan' } });
            } else {
              await apiFetch('/api/thanh-toan', { method: 'POST', body: { ma_don_hang: orderId, so_tien: amt, phuong_thuc: 'chuyen_khoan' } });
            }
            showToast('Đã tạo yêu cầu thanh toán thành công', 'success');
            renderAccountHubTab();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } else if (state.accountTab === 'deposits') {
      const [depRes, payRes] = await Promise.all([apiFetch('/api/dat-coc'), apiFetch('/api/thanh-toan')]);
      const deposits = depRes.data || [];
      const payments = payRes.data || [];
      if (deposits.length === 0) {
        body.innerHTML = `<p class="text-sm text-slate-500 text-center py-8">Bạn chưa có phiếu đặt cọc nào.</p>`;
        return;
      }
      body.innerHTML = `<div class="space-y-3">${deposits.map(d => {
        const bike = bikeMap.get(Number(d.ma_xe));
        const depPays = payments.filter(p => Number(p.ma_dat_coc) === Number(d.ma_dat_coc));
        const hasActivePay = depPays.some(p => ['cho_thanh_toan', 'thanh_cong'].includes(p.trang_thai));
        return `
          <div class="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="font-mono font-bold text-sm">#DC-${d.ma_dat_coc}</span>
                ${renderStatusBadge(d.trang_thai)}
              </div>
              <span class="text-xs text-slate-500">${formatDateTime(d.ngay_dat)}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="font-bold text-slate-900">${escapeHtml(bike?.ten_phien_ban || `Mẫu xe #${d.ma_xe}`)}</div>
                <div class="text-xs text-slate-500">Tiền cọc 10%: <strong class="text-rose-600 tabular-nums">${formatVnd(d.so_tien_coc)}</strong>${d.han_giu_xe ? ` • Hạn giữ: <strong>${escapeHtml(formatDateTime(d.han_giu_xe))}</strong>` : ''}</div>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" data-cust-pdf-deposit="${d.ma_dat_coc}" class="bg-white border border-slate-300 text-slate-800 text-xs font-bold px-2.5 py-1.5 rounded-lg">📄 PDF Phiếu cọc</button>
                ${!hasActivePay && ['cho_xac_nhan', 'da_xac_nhan'].includes(d.trang_thai) ? `
                  <button type="button" data-pay-dep="${d.ma_dat_coc}" class="bg-brand text-white text-xs font-bold px-3 py-1.5 rounded-lg">Thanh toán cọc</button>
                ` : ''}
                ${!hasActivePay && ['cho_xac_nhan', 'da_xac_nhan'].includes(d.trang_thai) ? `
                  <button type="button" data-cancel-dep="${d.ma_dat_coc}" class="border border-rose-300 text-rose-600 text-xs font-bold px-3 py-1.5 rounded-lg">Hủy cọc</button>
                ` : ''}
              </div>
            </div>
            ${depPays.length > 0 ? `
              <div class="pt-2 border-t border-slate-200/70 space-y-1">
                ${depPays.map(p => `
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>Thanh toán #TT-${p.ma_thanh_toan} • ${p.phuong_thuc}</span>
                    <span class="flex items-center gap-2 font-bold tabular-nums">
                      ${formatVnd(p.so_tien)} ${renderStatusBadge(p.trang_thai)}
                      ${p.trang_thai === 'cho_thanh_toan' && p.phuong_thuc !== 'tien_mat' ? `
                        <button type="button" data-open-gateway="${p.ma_thanh_toan}" class="bg-slate-900 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:bg-slate-800">💳 Thanh toán PayOS</button>
                      ` : ''}
                    </span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}</div>`;

      body.querySelectorAll('[data-open-gateway]').forEach(btn => {
        btn.addEventListener('click', () => openPaymentGatewayModal(Number(btn.dataset.openGateway)));
      });

      body.querySelectorAll('[data-pay-dep]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch('/api/thanh-toan/dat-coc', { method: 'POST', body: { ma_dat_coc: Number(btn.dataset.payDep), phuong_thuc: 'chuyen_khoan' } });
            showToast('Đã tạo giao dịch thanh toán cọc', 'success');
            renderAccountHubTab();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      body.querySelectorAll('[data-cancel-dep]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/dat-coc/${btn.dataset.cancelDep}/huy`, { method: 'PATCH' });
            showToast('Đã hủy phiếu đặt cọc', 'info');
            renderAccountHubTab();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      body.querySelectorAll('[data-cust-pdf-deposit]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await downloadProtectedFile(`/api/xuat/pdf/phieu-coc/${btn.dataset.custPdfDeposit}`, `phieu-coc-DC-${btn.dataset.custPdfDeposit}.pdf`);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } else if (state.accountTab === 'installments') {
      const res = await apiFetch('/api/hop-dong-tra-gop');
      const contracts = res.data || [];
      if (contracts.length === 0) {
        body.innerHTML = `<p class="text-sm text-slate-500 text-center py-8">Bạn chưa có hợp đồng trả góp nào. Khi đặt mua trả góp, nhân viên showroom sẽ khởi tạo hợp đồng tại đây.</p>`;
        return;
      }
      body.innerHTML = `<div class="space-y-4">${contracts.map(c => `
        <div class="rounded-2xl border border-slate-200 p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <strong class="font-mono text-sm">${escapeHtml(c.so_hop_dong)}</strong>
              ${renderStatusBadge(c.trang_thai)}
            </div>
            <span class="text-xs text-slate-500">Đơn #DH-${c.ma_don_hang} • ${c.tong_so_ky} kỳ (${c.lai_suat_nam}%/năm)</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
            <div><span class="text-slate-500">Trả trước:</span> <strong class="tabular-nums">${formatVnd(c.so_tien_tra_truoc)}</strong></div>
            <div><span class="text-slate-500">Gốc vay:</span> <strong class="tabular-nums">${formatVnd(c.so_tien_con_lai)}</strong></div>
            <div><span class="text-slate-500">Ngày ký:</span> <strong>${formatDate(c.ngay_ky)}</strong></div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" data-load-sched="${c.ma_hop_dong}" class="text-xs font-bold text-rose-600 hover:underline">Xem lịch thanh toán từng kỳ ▼</button>
            <button type="button" data-cust-pdf-contract="${c.ma_hop_dong}" class="text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">📄 PDF Hợp đồng</button>
          </div>
          <div id="sched-box-${c.ma_hop_dong}" class="hidden"></div>
        </div>
      `).join('')}</div>`;

      body.querySelectorAll('[data-cust-pdf-contract]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await downloadProtectedFile(`/api/xuat/pdf/hop-dong/${btn.dataset.custPdfContract}`, `hop-dong-${btn.dataset.custPdfContract}.pdf`);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      body.querySelectorAll('[data-load-sched]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const cid = btn.dataset.loadSched;
          const box = document.getElementById(`sched-box-${cid}`);
          if (!box.classList.contains('hidden')) {
            box.classList.add('hidden');
            return;
          }
          try {
            const sRes = await apiFetch(`/api/lich-tra-gop/hop-dong/${cid}`);
            const rows = sRes.data || [];
            box.innerHTML = `
              <div class="overflow-x-auto border border-slate-200 rounded-xl">
                <table class="w-full text-xs text-left tabular-nums">
                  <thead class="bg-slate-100 text-slate-600">
                    <tr><th class="p-2.5">Kỳ</th><th class="p-2.5">Hạn TT</th><th class="p-2.5">Gốc + Lãi</th><th class="p-2.5">Trạng thái</th><th class="p-2.5 text-right">Thao tác</th></tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${rows.map(r => `
                      <tr>
                        <td class="p-2.5 font-bold">Kỳ ${r.so_ky}</td>
                        <td class="p-2.5">${formatDate(r.han_thanh_toan)}</td>
                        <td class="p-2.5 font-bold">${formatVnd(r.so_tien_phai_tra)}</td>
                        <td class="p-2.5">${renderStatusBadge(r.trang_thai)}</td>
                        <td class="p-2.5 text-right">
                          ${r.trang_thai === 'chua_thanh_toan' ? `<button type="button" data-pay-ky="${r.ma_ky}" class="bg-slate-900 text-white px-2.5 py-1 rounded-lg font-bold">Đóng kỳ này</button>` : '—'}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `;
            box.classList.remove('hidden');
            box.querySelectorAll('[data-pay-ky]').forEach(pbtn => {
              pbtn.addEventListener('click', async () => {
                try {
                  await apiFetch('/api/thanh-toan/tra-gop', { method: 'POST', body: { ma_ky: Number(pbtn.dataset.payKy), phuong_thuc: 'chuyen_khoan' } });
                  showToast('Đã tạo yêu cầu thanh toán kỳ trả góp', 'success');
                  renderAccountHubTab();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              });
            });
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } else if (state.accountTab === 'testdrives') {
      const res = await apiFetch('/api/tien-ich/lai-thu');
      const rows = res.data || [];
      if (rows.length === 0) {
        body.innerHTML = `<p class="text-sm text-slate-500 text-center py-8">Bạn chưa đặt lịch lái thử nào.</p>`;
        return;
      }
      body.innerHTML = `<div class="space-y-3">${rows.map(r => {
        const bike = bikeMap.get(Number(r.ma_xe));
        return `
          <div class="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <strong class="text-sm text-slate-900">${escapeHtml(bike?.ten_phien_ban || `Mẫu xe #${r.ma_xe}`)}</strong>
                ${renderStatusBadge(r.trang_thai)}
              </div>
              <div class="text-xs text-slate-500 mt-1">Ngày ${formatDate(r.ngay_lai_thu)} • Giờ ${escapeHtml(String(r.gio_lai_thu).slice(0, 5))} • ${escapeHtml(r.dia_diem || 'Showroom')}</div>
            </div>
            ${r.trang_thai === 'cho_xac_nhan' ? `<button type="button" data-cancel-td="${r.ma_lich}" class="text-xs font-bold text-rose-600 border border-rose-200 px-3 py-1.5 rounded-lg">Hủy lịch</button>` : ''}
          </div>
        `;
      }).join('')}</div>`;
      body.querySelectorAll('[data-cancel-td]').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/tien-ich/lai-thu/${btn.dataset.cancelTd}/trang-thai`, { method: 'PATCH', body: { trang_thai: 'da_huy' } });
            showToast('Đã hủy lịch lái thử', 'info');
            renderAccountHubTab();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } else if (state.accountTab === 'emails') {
      const [notifRes, mailRes] = await Promise.all([
        apiFetch('/api/tien-ich/thong-bao'),
        apiFetch('/api/email/lich-su')
      ]);
      const notifs = notifRes.data || [];
      const emails = mailRes.data || [];
      body.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="space-y-3">
            <h4 class="text-sm font-extrabold text-slate-900">Thông báo hệ thống (${notifs.length})</h4>
            ${notifs.length === 0 ? '<p class="text-xs text-slate-500">Chưa có thông báo.</p>' : notifs.map(n => `
              <div class="p-3.5 rounded-2xl border ${n.da_doc ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50/40'} space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <strong class="text-xs text-slate-900">${escapeHtml(n.tieu_de)}</strong>
                  ${!n.da_doc ? `<button type="button" data-read-notif="${n.ma_thong_bao}" class="text-[11px] font-bold text-rose-600">Đánh dấu đã đọc</button>` : ''}
                </div>
                <p class="text-xs text-slate-600">${escapeHtml(n.noi_dung)}</p>
                <div class="text-[11px] text-slate-400">${formatDateTime(n.ngay_tao)}</div>
              </div>
            `).join('')}
          </div>
          <div class="space-y-3">
            <h4 class="text-sm font-extrabold text-slate-900">Email xác nhận đã gửi (${emails.length})</h4>
            ${emails.length === 0 ? '<p class="text-xs text-slate-500">Chưa có email nào được gửi.</p>' : emails.map(m => `
              <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900 truncate">${escapeHtml(m.subject)}</div>
                  <div class="text-[11px] text-slate-500">Tới: ${escapeHtml(m.to)} • ${formatDateTime(m.created_at)}</div>
                </div>
                <a href="${escapeHtml(m.local_preview_url)}" target="_blank" class="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Xem Email ↗</a>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      body.querySelectorAll('[data-read-notif]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/tien-ich/thong-bao/${btn.dataset.readNotif}/da-doc`, { method: 'PATCH' });
          renderAccountHubTab();
        });
      });
    } else if (state.accountTab === 'profile') {
      const meRes = await apiFetch('/api/auth/me');
      const profile = meRes.data || getAuthUser() || {};
      setAuth(null, profile, null);
      document.getElementById('account-hub-subtitle').textContent = `${profile.ho_ten || ''} (${profile.email || ''})`;

      body.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form id="form-acct-profile" class="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">Thông tin cá nhân</h4>
              <p class="text-xs text-slate-500 mt-0.5">Cập nhật họ tên, số điện thoại và địa chỉ liên hệ.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Email đăng nhập</label>
              <input type="email" value="${escapeHtml(profile.email || '')}" disabled class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm cursor-not-allowed" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Họ và tên <span class="text-rose-600">*</span></label>
              <input type="text" name="ho_ten" required maxlength="120" value="${escapeHtml(profile.ho_ten || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
              <input type="text" name="so_dien_thoai" maxlength="20" value="${escapeHtml(profile.so_dien_thoai || '')}" placeholder="09xx xxx xxx" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ</label>
              <input type="text" name="dia_chi" maxlength="255" value="${escapeHtml(profile.dia_chi || '')}" placeholder="Số nhà, đường, quận/huyện, tỉnh/TP" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-900" />
            </div>
            <div id="acct-profile-msg" class="hidden text-xs font-medium rounded-xl px-3 py-2"></div>
            <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-sm transition">Lưu thông tin cá nhân</button>
          </form>

          <form id="form-acct-password" class="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">Đổi mật khẩu</h4>
              <p class="text-xs text-slate-500 mt-0.5">Mật khẩu mới từ 8 ký tự trở lên. Đổi mật khẩu sẽ làm mới phiên trên các thiết bị khác.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu hiện tại <span class="text-rose-600">*</span></label>
              <div class="relative">
                <input type="password" name="mat_khau_cu" required placeholder="••••••••" class="w-full px-3.5 py-2.5 pr-14 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
                <button type="button" data-acct-toggle-pw class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-900">Hiện</button>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu mới <span class="text-rose-600">*</span></label>
              <div class="relative">
                <input type="password" name="mat_khau_moi" required minlength="8" maxlength="72" placeholder="Tối thiểu 8 ký tự" class="w-full px-3.5 py-2.5 pr-14 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
                <button type="button" data-acct-toggle-pw class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-900">Hiện</button>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Xác nhận mật khẩu mới <span class="text-rose-600">*</span></label>
              <div class="relative">
                <input type="password" name="xac_nhan_mat_khau" required minlength="8" maxlength="72" placeholder="Nhập lại mật khẩu mới" class="w-full px-3.5 py-2.5 pr-14 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
                <button type="button" data-acct-toggle-pw class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-900">Hiện</button>
              </div>
            </div>
            <div id="acct-password-msg" class="hidden text-xs font-medium rounded-xl px-3 py-2"></div>
            <button type="submit" class="w-full bg-brand hover:opacity-95 text-white font-bold py-2.5 rounded-xl text-sm transition">Cập nhật mật khẩu</button>
          </form>
        </div>
      `;

      body.querySelectorAll('[data-acct-toggle-pw]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inp = btn.parentElement.querySelector('input');
          if (!inp) return;
          inp.type = inp.type === 'password' ? 'text' : 'password';
          btn.textContent = inp.type === 'password' ? 'Hiện' : 'Ẩn';
        });
      });

      const showFormMsg = (el, text, ok) => {
        el.textContent = text;
        el.className = `text-xs font-medium rounded-xl px-3 py-2 border ${
          ok ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-600 bg-rose-50 border-rose-200'
        }`;
      };

      const profileForm = document.getElementById('form-acct-profile');
      const profileMsg = document.getElementById('acct-profile-msg');
      profileForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        profileMsg.classList.add('hidden');
        const fd = new FormData(profileForm);
        try {
          const res = await apiFetch('/api/auth/profile', {
            method: 'PUT',
            body: {
              ho_ten: String(fd.get('ho_ten') || '').trim(),
              so_dien_thoai: String(fd.get('so_dien_thoai') || '').trim(),
              dia_chi: String(fd.get('dia_chi') || '').trim()
            }
          });
          setAuth(null, res.data, null);
          document.getElementById('account-hub-subtitle').textContent = `${res.data.ho_ten} (${res.data.email})`;
          renderHeaderAuth();
          showFormMsg(profileMsg, 'Đã cập nhật thông tin cá nhân thành công.', true);
          showToast('Đã cập nhật thông tin cá nhân', 'success');
        } catch (err) {
          showFormMsg(profileMsg, err.message, false);
          showToast(err.message, 'error');
        }
      });

      const pwForm = document.getElementById('form-acct-password');
      const pwMsg = document.getElementById('acct-password-msg');
      pwForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        pwMsg.classList.add('hidden');
        const fd = new FormData(pwForm);
        const mat_khau_cu = String(fd.get('mat_khau_cu') || '');
        const mat_khau_moi = String(fd.get('mat_khau_moi') || '');
        const xac_nhan_mat_khau = String(fd.get('xac_nhan_mat_khau') || '');
        if (mat_khau_moi.length < 8) {
          showFormMsg(pwMsg, 'Mật khẩu mới phải có ít nhất 8 ký tự.', false);
          return;
        }
        if (mat_khau_moi !== xac_nhan_mat_khau) {
          showFormMsg(pwMsg, 'Xác nhận mật khẩu mới không khớp.', false);
          return;
        }
        if (mat_khau_moi === mat_khau_cu) {
          showFormMsg(pwMsg, 'Mật khẩu mới phải khác mật khẩu hiện tại.', false);
          return;
        }
        try {
          const res = await apiFetch('/api/auth/change-password', {
            method: 'PUT',
            body: { mat_khau_cu, mat_khau_moi, xac_nhan_mat_khau }
          });
          setAuth(res.token || null, res.data || null, res.refresh_token || null);
          pwForm.reset();
          showFormMsg(pwMsg, 'Đổi mật khẩu thành công.', true);
          showToast('Đổi mật khẩu thành công', 'success');
        } catch (err) {
          showFormMsg(pwMsg, err.message, false);
          showToast(err.message, 'error');
        }
      });
    }
  } catch (err) {
    body.innerHTML = `<div class="text-sm text-rose-600 text-center py-8">${escapeHtml(err.message)}</div>`;
  }
}

function renderAppraisalFormInHub(order, existing, bike) {
  const body = document.getElementById('account-hub-body');
  const user = getAuthUser() || {};
  const uploadedUrls = {
    anh_cccd_truoc: existing?.anh_cccd_truoc || '',
    anh_cccd_sau: existing?.anh_cccd_sau || '',
    anh_chung_minh_thu_nhap: existing?.anh_chung_minh_thu_nhap || ''
  };

  body.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h4 class="text-base font-extrabold text-slate-900">Hồ sơ thẩm định trả góp — #DH-${order.ma_don_hang}</h4>
          <p class="text-xs text-slate-500">${escapeHtml(bike?.ten_phien_ban || `Mẫu xe #${order.ma_xe}`)} • ${formatVnd(order.tong_tien)} (${order.tong_so_ky} tháng)</p>
        </div>
        <button type="button" id="btn-appraisal-back" class="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">← Quay lại đơn hàng</button>
      </div>

      ${existing?.ly_do_tham_dinh ? `
        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Phản hồi thẩm định trước đó:</strong> ${escapeHtml(existing.ly_do_tham_dinh)}
        </div>
      ` : ''}

      <form id="form-cust-appraisal" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Họ tên người vay *</label>
            <input type="text" name="ho_ten_nguoi_vay" required maxlength="120" value="${escapeHtml(existing?.ho_ten_nguoi_vay || user.ho_ten || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Số CCCD/CMND (9-12 số) *</label>
            <input type="text" name="so_cccd" required pattern="\\d{9,12}" maxlength="12" value="${escapeHtml(existing?.so_cccd || '')}" placeholder="001098001234" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại liên hệ *</label>
            <input type="text" name="so_dien_thoai" required maxlength="20" value="${escapeHtml(existing?.so_dien_thoai || user.so_dien_thoai || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Thu nhập hàng tháng (VNĐ) *</label>
            <input type="number" name="thu_nhap_hang_thang" required min="1000000" step="100000" value="${escapeHtml(existing?.thu_nhap_hang_thang ?? '15000000')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nghề nghiệp</label>
            <input type="text" name="nghe_nghiep" maxlength="120" value="${escapeHtml(existing?.nghe_nghiep || '')}" placeholder="Nhân viên văn phòng / Kinh doanh..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nơi làm việc / Công ty</label>
            <input type="text" name="noi_lam_viec" maxlength="180" value="${escapeHtml(existing?.noi_lam_viec || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ thường trú</label>
          <input type="text" name="dia_chi_thuong_tru" maxlength="255" value="${escapeHtml(existing?.dia_chi_thuong_tru || user.dia_chi || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          ${[
            ['anh_cccd_truoc', 'Ảnh CCCD mặt trước'],
            ['anh_cccd_sau', 'Ảnh CCCD mặt sau'],
            ['anh_chung_minh_thu_nhap', 'Chứng minh thu nhập']
          ].map(([key, lbl]) => `
            <div class="space-y-1.5">
              <label class="block font-bold text-slate-800">${lbl}</label>
              <input type="file" data-doc-upload="${key}" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" class="w-full text-[11px] text-slate-600" />
              <div id="doc-status-${key}" class="text-[11px] ${uploadedUrls[key] ? 'text-emerald-700 font-semibold' : 'text-slate-400'}">
                ${uploadedUrls[key] ? '✓ Đã tải ảnh lên' : 'JPG/PNG/WEBP ≤ 5MB'}
              </div>
            </div>
          `).join('')}
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú thêm cho bộ phận thẩm định</label>
          <input type="text" name="ghi_chu_khach" maxlength="500" value="${escapeHtml(existing?.ghi_chu_khach || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div id="cust-appraisal-err" class="hidden text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"></div>
        <div class="flex justify-end gap-2">
          <button type="submit" id="btn-submit-appraisal" class="bg-brand text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow">Gửi hồ sơ thẩm định</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById('btn-appraisal-back').onclick = () => renderAccountHubTab();

  body.querySelectorAll('[data-doc-upload]').forEach(inp => {
    inp.addEventListener('change', async () => {
      const key = inp.dataset.docUpload;
      const f = inp.files?.[0];
      if (!f) return;
      const st = document.getElementById(`doc-status-${key}`);
      st.textContent = 'Đang tải lên...';
      st.className = 'text-[11px] text-sky-700 font-semibold';
      try {
        const fd = new FormData();
        fd.append('file', f);
        const upRes = await apiFetch('/api/tham-dinh/upload', { method: 'POST', body: fd });
        uploadedUrls[key] = upRes.data.url;
        st.textContent = '✓ Đã tải ảnh lên';
        st.className = 'text-[11px] text-emerald-700 font-semibold';
      } catch (err) {
        st.textContent = err.message;
        st.className = 'text-[11px] text-rose-600 font-semibold';
      }
    });
  });

  document.getElementById('form-cust-appraisal').onsubmit = async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('cust-appraisal-err');
    errBox.classList.add('hidden');
    const raw = Object.fromEntries(new FormData(e.target).entries());
    const submitBtn = document.getElementById('btn-submit-appraisal');
    submitBtn.disabled = true;
    try {
      await apiFetch('/api/tham-dinh', {
        method: 'POST',
        body: {
          ma_don_hang: order.ma_don_hang,
          ho_ten_nguoi_vay: raw.ho_ten_nguoi_vay.trim(),
          so_cccd: raw.so_cccd.trim(),
          so_dien_thoai: raw.so_dien_thoai.trim(),
          thu_nhap_hang_thang: Number(raw.thu_nhap_hang_thang),
          nghe_nghiep: raw.nghe_nghiep?.trim() || null,
          noi_lam_viec: raw.noi_lam_viec?.trim() || null,
          dia_chi_thuong_tru: raw.dia_chi_thuong_tru?.trim() || null,
          ghi_chu_khach: raw.ghi_chu_khach?.trim() || null,
          ...uploadedUrls
        }
      });
      showToast('Đã nộp hồ sơ thẩm định trả góp thành công!', 'success');
      await renderAccountHubTab();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  };
}

async function renderAppraisalSlipInHub(appraisalId) {
  const body = document.getElementById('account-hub-body');
  body.innerHTML = `<div class="py-10 text-center text-sm text-slate-500">Đang tải phiếu thẩm định...</div>`;
  try {
    const res = await apiFetch(`/api/tham-dinh/${appraisalId}/phieu-in?format=json`);
    const slipHtml = buildAppraisalSlipHtml(res.data);
    body.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <button type="button" id="btn-slip-back" class="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">← Quay lại đơn hàng</button>
          <button type="button" id="btn-cust-print-slip" class="bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl">🖨️ In phiếu / Lưu PDF</button>
        </div>
        ${slipHtml}
      </div>
    `;
    document.getElementById('btn-slip-back').onclick = () => renderAccountHubTab();
    document.getElementById('btn-cust-print-slip').onclick = () => printHtmlSheet(`Phieu tham dinh #HS-${appraisalId}`, slipHtml);
  } catch (err) {
    body.innerHTML = `<div class="text-sm text-rose-600 text-center py-8">${escapeHtml(err.message)}</div>`;
  }
}

// ==================== TEST DRIVE, STORES & CHAT ====================
function openTestDriveModal(defaultBikeId = null) {
  const user = getAuthUser();
  if (!user) {
    openAuthModal('login', () => openTestDriveModal(defaultBikeId));
    return;
  }
  if (user.vai_tro !== 'khach_hang') {
    showToast('Vui lòng dùng tài khoản khách hàng để đặt lịch lái thử', 'warning');
    return;
  }

  const bikeSel = document.getElementById('td-bike-select');
  bikeSel.innerHTML = state.allBikes.map(b => `
    <option value="${b.ma_xe}" ${Number(b.ma_xe) === Number(defaultBikeId) ? 'selected' : ''}>${escapeHtml(b.ten_phien_ban)} (${formatVnd(b.gia_niem_yet)})</option>
  `).join('');

  const storeSel = document.getElementById('td-store-select');
  storeSel.innerHTML = state.stores.map(s => `
    <option value="${escapeHtml(`${s.ten_cua_hang} - ${s.dia_chi}`)}">${escapeHtml(s.ten_cua_hang)} (${escapeHtml(s.dia_chi)})</option>
  `).join('');

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const dateInput = document.getElementById('td-date-input');
  dateInput.min = new Date().toISOString().slice(0, 10);
  if (!dateInput.value) dateInput.value = tomorrow;

  openModal('modal-testdrive');
}

function openStoresModal() {
  const body = document.getElementById('stores-body');
  body.innerHTML = state.stores.map(s => `
    <div class="rounded-2xl border border-slate-200 p-4 bg-slate-50 flex items-start justify-between gap-4">
      <div class="space-y-1">
        <div class="text-base font-extrabold text-slate-900">${escapeHtml(s.ten_cua_hang)}</div>
        <div class="text-sm text-slate-600">Địa chỉ: ${escapeHtml(s.dia_chi)}</div>
        <div class="text-xs text-slate-500">Điện thoại: <strong>${escapeHtml(s.so_dien_thoai || 'Đang cập nhật')}</strong></div>
      </div>
      <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold shrink-0">Đang hoạt động</span>
    </div>
  `).join('');
  openModal('modal-stores');
}

async function openChatModal() {
  const user = getAuthUser();
  const body = document.getElementById('chat-body');
  if (!user || user.vai_tro !== 'khach_hang') {
    body.innerHTML = `
      <div class="text-center py-6 space-y-3">
        <p class="text-sm text-slate-600">Đăng nhập tài khoản khách hàng để trò chuyện trực tiếp với tư vấn viên showroom.</p>
        <button type="button" id="btn-chat-login" class="bg-brand text-white text-sm font-bold px-5 py-2.5 rounded-xl">Đăng nhập ngay</button>
      </div>
    `;
    openModal('modal-chat');
    document.getElementById('btn-chat-login')?.addEventListener('click', () => {
      closeModal('modal-chat');
      openAuthModal('login', () => openChatModal());
    });
    return;
  }

  openModal('modal-chat');
  body.innerHTML = `<div class="text-sm text-slate-500 text-center py-6">Đang tải hội thoại...</div>`;

  try {
    const convRes = await apiFetch('/api/quan-ly/hoi-thoai');
    let conv = (convRes.data || []).find(c => c.trang_thai === 'dang_mo');
    if (!conv) {
      const created = await apiFetch('/api/quan-ly/hoi-thoai', { method: 'POST' });
      conv = created.data;
    }

    const renderMessages = async () => {
      const msgRes = await apiFetch(`/api/quan-ly/hoi-thoai/${conv.ma_hoi_thoai}/tin-nhan`);
      const msgs = msgRes.data || [];
      body.innerHTML = `
        <div id="chat-msg-list" class="h-64 overflow-y-auto space-y-2.5 bg-slate-50 rounded-2xl p-3 border border-slate-200">
          ${msgs.length === 0 ? '<div class="text-xs text-slate-400 text-center pt-20">Hãy gửi câu hỏi cho nhân viên tư vấn...</div>' : msgs.map(m => {
            const mine = Number(m.ma_nguoi_gui) === Number(user.ma_tai_khoan);
            return `
              <div class="flex ${mine ? 'justify-end' : 'justify-start'}">
                <div class="max-w-[80%] px-3.5 py-2 rounded-2xl text-xs sm:text-sm ${mine ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-800'}">
                  <div>${escapeHtml(m.noi_dung)}</div>
                  <div class="text-[10px] opacity-60 mt-1">${formatDateTime(m.ngay_gui)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <form id="form-send-chat" class="flex gap-2">
          <input type="text" id="chat-input" required placeholder="Nhập nội dung cần tư vấn..." class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-slate-900" />
          <button type="submit" class="bg-brand text-white font-bold px-4 py-2.5 rounded-xl text-sm">Gửi</button>
        </form>
      `;
      const listEl = document.getElementById('chat-msg-list');
      listEl.scrollTop = listEl.scrollHeight;
      document.getElementById('form-send-chat').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('chat-input').value.trim();
        if (!text) return;
        await apiFetch(`/api/quan-ly/hoi-thoai/${conv.ma_hoi_thoai}/tin-nhan`, {
          method: 'POST',
          body: { noi_dung: text }
        });
        await renderMessages();
      });
    };

    await renderMessages();
  } catch (err) {
    body.innerHTML = `<div class="text-sm text-rose-600 py-6 text-center">${escapeHtml(err.message)}</div>`;
  }
}

// ==================== EVENT WIRING ====================
function bindStaticEvents() {
  // Close modals (delegated for static + dynamic buttons, backdrop, and Escape)
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
      closeModal(closeBtn.dataset.closeModal);
      return;
    }
    const overlay = e.target.closest('.modal-overlay');
    if (overlay && !e.target.closest('.modal-panel')) {
      closeModal(overlay.id);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m => closeModal(m.id));
    }
  });

  // Nav segment links
  document.querySelectorAll('[data-nav-segment]').forEach(btn => {
    btn.addEventListener('click', () => {
      const seg = btn.dataset.navSegment;
      state.filters.segments = new Set([seg]);
      document.querySelectorAll('.filter-segment').forEach(cb => {
        cb.checked = cb.value === seg;
      });
      applyFilters();
      document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.getElementById('nav-installment-btn')?.addEventListener('click', () => {
    if (state.allBikes[0]) openBikeDetail(state.allBikes[0].ma_xe);
  });
  document.getElementById('nav-stores-btn')?.addEventListener('click', openStoresModal);
  document.getElementById('footer-btn-stores')?.addEventListener('click', openStoresModal);
  document.getElementById('footer-btn-testdrive')?.addEventListener('click', () => openTestDriveModal());
  document.getElementById('btn-hero-testdrive')?.addEventListener('click', () => openTestDriveModal());
  document.getElementById('btn-open-chat')?.addEventListener('click', openChatModal);

  document.getElementById('btn-open-cart')?.addEventListener('click', openCartModal);
  document.getElementById('btn-open-wishlist')?.addEventListener('click', openWishlistModal);
  document.getElementById('btn-open-compare')?.addEventListener('click', openCompareModal);
  document.getElementById('btn-open-account-quick')?.addEventListener('click', () => openAccountHub('orders'));

  // Filter controls
  document.querySelectorAll('.filter-segment').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) state.filters.segments.add(cb.value);
      else state.filters.segments.delete(cb.value);
      applyFilters();
    });
  });
  document.querySelectorAll('.filter-price').forEach(r => {
    r.addEventListener('change', () => {
      state.filters.priceRange = r.value;
      applyFilters();
    });
  });
  document.getElementById('filter-only-instock')?.addEventListener('change', (e) => {
    state.filters.onlyInStock = e.target.checked;
    applyFilters();
  });
  document.getElementById('catalog-sort')?.addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    applyFilters();
  });
  document.getElementById('btn-reset-filters')?.addEventListener('click', resetAllFilters);
  document.getElementById('btn-filter-instock')?.addEventListener('click', () => {
    state.filters.onlyInStock = true;
    document.getElementById('filter-only-instock').checked = true;
    applyFilters();
    document.getElementById('catalog-grid').scrollIntoView({ behavior: 'smooth' });
  });

  // Auth modal tabs & forms
  document.getElementById('auth-tab-login')?.addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('auth-tab-register')?.addEventListener('click', () => switchAuthTab('register'));

  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = btn.previousElementSibling;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.textContent = inp.type === 'password' ? 'Hiện' : 'Ẩn';
    });
  });

  document.getElementById('btn-demo-customer')?.addEventListener('click', () => {
    const form = document.getElementById('form-login');
    form.email.value = 'khach@gmail.com';
    form.mat_khau.value = 'Khach@12345';
  });
  document.getElementById('btn-demo-admin')?.addEventListener('click', () => {
    const form = document.getElementById('form-login');
    form.email.value = 'admin@gmail.com';
    form.mat_khau.value = 'Admin@12345';
  });

  document.getElementById('form-login')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('login-error');
    errBox.classList.add('hidden');
    const fd = new FormData(e.target);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email: fd.get('email'), mat_khau: fd.get('mat_khau') }
      });
      setAuth(res.token, res.data, res.refresh_token);
      await handleAfterAuthSuccess(res.data);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });

  document.getElementById('form-register')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('register-error');
    errBox.classList.add('hidden');
    const fd = new FormData(e.target);
    const email = String(fd.get('email') || '').trim();
    const mat_khau = String(fd.get('mat_khau') || '');
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          ho_ten: fd.get('ho_ten'),
          email,
          mat_khau,
          so_dien_thoai: fd.get('so_dien_thoai') || null,
          dia_chi: fd.get('dia_chi') || null
        }
      });
      const loginRes = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, mat_khau }
      });
      setAuth(loginRes.token, loginRes.data, loginRes.refresh_token);
      await handleAfterAuthSuccess(loginRes.data);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });

  document.getElementById('btn-open-forgot')?.addEventListener('click', () => {
    const loginEmail = document.querySelector('#form-login input[name="email"]')?.value?.trim() || '';
    const forgotEmailInput = document.querySelector('#form-forgot-request input[name="email"]');
    if (forgotEmailInput && loginEmail) forgotEmailInput.value = loginEmail;
    document.getElementById('forgot-req-error')?.classList.add('hidden');
    switchAuthTab('forgot-request');
  });

  const backToLogin = () => {
    document.getElementById('forgot-req-error')?.classList.add('hidden');
    document.getElementById('forgot-reset-error')?.classList.add('hidden');
    switchAuthTab('login');
  };
  document.getElementById('btn-forgot-back-login')?.addEventListener('click', backToLogin);
  document.getElementById('btn-forgot-back-login-2')?.addEventListener('click', backToLogin);

  document.getElementById('form-forgot-request')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('forgot-req-error');
    const btn = document.getElementById('btn-forgot-send');
    errBox?.classList.add('hidden');
    const fd = new FormData(e.target);
    const email = String(fd.get('email') || '').trim().toLowerCase();
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Đang gửi mã OTP...';
    }
    try {
      await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: { email }
      });
      forgotTargetEmail = email;
      const targetEl = document.getElementById('forgot-target-email');
      if (targetEl) targetEl.textContent = email;
      document.getElementById('form-forgot-reset')?.reset();
      document.getElementById('forgot-reset-error')?.classList.add('hidden');
      switchAuthTab('forgot-reset');
      startOtpResendCountdown(60);
      showToast('Đã gửi yêu cầu OTP. Vui lòng kiểm tra hộp thư Email.', 'success');
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Gửi mã OTP qua Email';
      }
    }
  });

  document.getElementById('btn-resend-otp')?.addEventListener('click', async () => {
    if (!forgotTargetEmail) return;
    const errBox = document.getElementById('forgot-reset-error');
    errBox?.classList.add('hidden');
    try {
      await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: forgotTargetEmail }
      });
      startOtpResendCountdown(60);
      showToast('Đã gửi lại mã OTP mới qua Email.', 'success');
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    }
  });

  document.getElementById('form-forgot-reset')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('forgot-reset-error');
    const btn = document.getElementById('btn-forgot-reset-submit');
    errBox?.classList.add('hidden');
    const fd = new FormData(e.target);
    const otp = String(fd.get('otp') || '').trim();
    const mat_khau_moi = String(fd.get('mat_khau_moi') || '');
    const xac_nhan_mat_khau = String(fd.get('xac_nhan_mat_khau') || '');
    if (mat_khau_moi !== xac_nhan_mat_khau) {
      if (errBox) {
        errBox.textContent = 'Xác nhận mật khẩu mới không khớp';
        errBox.classList.remove('hidden');
      }
      return;
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Đang xử lý...';
    }
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: { email: forgotTargetEmail, otp, mat_khau_moi, xac_nhan_mat_khau }
      });
      const loginEmailInput = document.querySelector('#form-login input[name="email"]');
      if (loginEmailInput && forgotTargetEmail) loginEmailInput.value = forgotTargetEmail;
      switchAuthTab('login');
      showToast('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.', 'success');
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Đặt lại mật khẩu';
      }
    }
  });

  // Account Hub Tabs
  document.querySelectorAll('.acct-tab').forEach(btn => {
    btn.addEventListener('click', () => openAccountHub(btn.dataset.acctTab));
  });

  // Test Drive submit
  document.getElementById('form-testdrive')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await apiFetch('/api/tien-ich/lai-thu', {
        method: 'POST',
        body: {
          ma_xe: Number(fd.get('ma_xe')),
          ngay_lai_thu: fd.get('ngay_lai_thu'),
          gio_lai_thu: fd.get('gio_lai_thu'),
          dia_diem: fd.get('dia_diem'),
          ghi_chu: fd.get('ghi_chu') || null
        }
      });
      closeModal('modal-testdrive');
      showToast('Đặt lịch lái thử thành công! Bạn có thể theo dõi trong Tài khoản.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  setupLiveSearch();
  document.getElementById('btn-close-gateway')?.addEventListener('click', stopGatewayPolling);
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
  bindStaticEvents();
  await syncSessionOnLoad();
  await bootstrapData();

  const urlParams = new URLSearchParams(window.location.search);
  const payStatus = urlParams.get('payment_status');
  const payId = urlParams.get('payment_id');
  if (payStatus) {
    if (payStatus === 'success') {
      showToast(`Thanh toán #TT-${payId || ''} qua cổng PayOS thành công!`, 'success');
    } else if (payStatus === 'cancelled') {
      showToast(`Bạn đã hủy phiên thanh toán #TT-${payId || ''}.`, 'info');
    } else if (payStatus === 'pending') {
      showToast(`Giao dịch #TT-${payId || ''} đang chờ xử lý đối soát.`, 'info');
    } else {
      showToast('Thanh toán qua cổng chưa thành công.', 'error');
    }
    window.history.replaceState({}, document.title, window.location.pathname);
  }
});
