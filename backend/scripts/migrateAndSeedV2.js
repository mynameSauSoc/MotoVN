'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const bcrypt = require('bcryptjs');
const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');

async function exec(sql, replacements = []) {
  return sequelize.query(sql, { replacements });
}

async function select(sql, replacements = []) {
  return sequelize.query(sql, { replacements, type: QueryTypes.SELECT });
}

async function ensureSchemaFixes() {
  const dbName = process.env.DB_NAME;

  // 1. Add ty_le_tra_truoc to don_hang if missing
  const cols = await select(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'ty_le_tra_truoc'`,
    [dbName]
  );
  if (cols.length === 0) {
    await exec(
      `ALTER TABLE don_hang ADD COLUMN ty_le_tra_truoc DECIMAL(5,2) NULL DEFAULT NULL AFTER tong_so_ky`
    );
    console.log('Added column don_hang.ty_le_tra_truoc');
  }

  // 2. Drop legacy ck_tra_gop_phai_co_coc constraint if present
  const constraints = await select(
    `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'don_hang' AND CONSTRAINT_NAME = 'ck_tra_gop_phai_co_coc'`,
    [dbName]
  );
  if (constraints.length > 0) {
    await exec(`ALTER TABLE don_hang DROP CONSTRAINT ck_tra_gop_phai_co_coc`);
    console.log('Dropped constraint ck_tra_gop_phai_co_coc');
  }

  // 3. Extend thanh_toan.loai_thanh_toan ENUM to include tra_truoc_tra_gop
  const payCols = await select(
    `SELECT COLUMN_TYPE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'thanh_toan' AND COLUMN_NAME = 'loai_thanh_toan'`,
    [dbName]
  );
  if (payCols.length > 0 && !String(payCols[0].COLUMN_TYPE).includes('tra_truoc_tra_gop')) {
    await exec(
      `ALTER TABLE thanh_toan MODIFY COLUMN loai_thanh_toan ENUM('thanh_toan_mot_lan','tra_gop','tra_truoc_tra_gop','dat_coc') NOT NULL DEFAULT 'thanh_toan_mot_lan'`
    );
    console.log('Extended thanh_toan.loai_thanh_toan ENUM');
  }

  // 4. Update hop_dong_tra_gop triggers to support 10-50% down payment
  await exec(`DROP TRIGGER IF EXISTS trg_kiem_tra_hop_dong_insert`);
  await exec(`
    CREATE TRIGGER trg_kiem_tra_hop_dong_insert BEFORE INSERT ON hop_dong_tra_gop FOR EACH ROW
    BEGIN
      DECLARE v_tong_tien DECIMAL(15,2) DEFAULT NULL;
      DECLARE v_tong_so_ky INT UNSIGNED DEFAULT NULL;
      DECLARE v_hinh_thuc VARCHAR(20) DEFAULT NULL;
      DECLARE v_ty_le DECIMAL(5,2) DEFAULT 10.00;
      DECLARE v_tra_truoc DECIMAL(15,2) DEFAULT 0.00;

      SELECT tong_tien, tong_so_ky, hinh_thuc_thanh_toan, COALESCE(ty_le_tra_truoc, 10.00)
      INTO v_tong_tien, v_tong_so_ky, v_hinh_thuc, v_ty_le
      FROM don_hang
      WHERE ma_don_hang = NEW.ma_don_hang;

      SET v_tra_truoc = ROUND(v_tong_tien * v_ty_le / 100, 0);

      IF v_tong_tien IS NULL
         OR v_hinh_thuc <> 'tra_gop'
         OR v_ty_le < 10 OR v_ty_le > 50
         OR NOT (NEW.tong_so_ky <=> v_tong_so_ky)
         OR NEW.so_tien_tra_truoc <> v_tra_truoc
         OR NEW.so_tien_con_lai <> (v_tong_tien - v_tra_truoc)
         OR NEW.lai_suat_nam <> 8.00 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong tra gop khong dung quy dinh 10-50%, 8% hoac so ky';
      END IF;
    END
  `);

  await exec(`DROP TRIGGER IF EXISTS trg_kiem_tra_hop_dong_update`);
  await exec(`
    CREATE TRIGGER trg_kiem_tra_hop_dong_update BEFORE UPDATE ON hop_dong_tra_gop FOR EACH ROW
    BEGIN
      DECLARE v_tong_tien DECIMAL(15,2) DEFAULT NULL;
      DECLARE v_tong_so_ky INT UNSIGNED DEFAULT NULL;
      DECLARE v_hinh_thuc VARCHAR(20) DEFAULT NULL;
      DECLARE v_ty_le DECIMAL(5,2) DEFAULT 10.00;
      DECLARE v_tra_truoc DECIMAL(15,2) DEFAULT 0.00;

      IF NEW.ma_don_hang <> OLD.ma_don_hang THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong duoc doi don hang cua hop dong';
      END IF;

      SELECT tong_tien, tong_so_ky, hinh_thuc_thanh_toan, COALESCE(ty_le_tra_truoc, 10.00)
      INTO v_tong_tien, v_tong_so_ky, v_hinh_thuc, v_ty_le
      FROM don_hang
      WHERE ma_don_hang = NEW.ma_don_hang;

      SET v_tra_truoc = ROUND(v_tong_tien * v_ty_le / 100, 0);

      IF v_tong_tien IS NULL
         OR v_hinh_thuc <> 'tra_gop'
         OR v_ty_le < 10 OR v_ty_le > 50
         OR NOT (NEW.tong_so_ky <=> v_tong_so_ky)
         OR NEW.so_tien_tra_truoc <> v_tra_truoc
         OR NEW.so_tien_con_lai <> (v_tong_tien - v_tra_truoc)
         OR NEW.lai_suat_nam <> 8.00 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong tra gop khong dung quy dinh 10-50%, 8% hoac so ky';
      END IF;
    END
  `);
  console.log('Updated hop_dong_tra_gop triggers (10-50% support)');

  // 5. Create cai_dat (white-label settings) table
  await exec(`
    CREATE TABLE IF NOT EXISTS cai_dat (
      khoa VARCHAR(80) NOT NULL,
      gia_tri TEXT NULL,
      nhom VARCHAR(50) NOT NULL DEFAULT 'thuong_hieu',
      mo_ta VARCHAR(255) NULL,
      ngay_cap_nhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (khoa)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  console.log('Ensured cai_dat table');
}

async function seedSettings() {
  const defaults = [
    ['ten_thuong_hieu', 'MotoVN', 'thuong_hieu', 'Tên thương hiệu hiển thị trên toàn hệ thống'],
    ['logo_text', 'MotoVN', 'thuong_hieu', 'Chữ cạnh biểu tượng logo'],
    ['slogan', 'Hệ thống phân phối xe máy chính hãng & trả góp 0% rườm rà', 'thuong_hieu', 'Slogan thương hiệu'],
    ['hotline', '1900 6868', 'lien_he', 'Số hotline hỗ trợ khách hàng'],
    ['email_lien_he', 'cskh@motovn.vn', 'lien_he', 'Email liên hệ chính thức'],
    ['dia_chi_tru_so', 'Số 68 Phố Huế, Hai Bà Trưng, Hà Nội', 'lien_he', 'Địa chỉ showroom chính'],
    ['mau_chu_dao', '#E11D48', 'giao_dien', 'Mã màu nhấn chủ đạo (Hex)'],
    ['hero_badge', 'BỘ SƯU TẬP XE CHÍNH HÃNG 2026', 'giao_dien', 'Nhãn nhỏ phía trên tiêu đề Hero'],
    ['hero_title', 'Lái chất riêng. Chốt xe trong vài phút.', 'giao_dien', 'Tiêu đề chính trang chủ'],
    ['hero_subtitle', 'Giá niêm yết minh bạch • Đặt cọc online giữ số khung ngay • Trả trước chỉ từ 10% (Lãi suất 8%/năm)', 'giao_dien', 'Mô tả ngắn trang chủ'],
    ['nut_dat_coc', 'Đặt cọc giữ xe (10%)', 'nhan_nut', 'Nhãn nút đặt cọc giữ xe'],
    ['nut_mua_ngay', 'Mua trả góp / Tạo đơn', 'nhan_nut', 'Nhãn nút mua / tạo đơn'],
    ['don_vi_tien_te', '₫', 'tai_chinh', 'Đơn vị tiền tệ hiển thị'],
    ['ty_le_coc_mac_dinh', '10', 'tai_chinh', 'Phần trăm đặt cọc giữ xe'],
    ['lai_suat_nam', '8', 'tai_chinh', 'Lãi suất trả góp %/năm']
  ];

  for (const [khoa, gia_tri, nhom, mo_ta] of defaults) {
    await exec(
      `INSERT INTO cai_dat (khoa, gia_tri, nhom, mo_ta)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE mo_ta = VALUES(mo_ta)`,
      [khoa, gia_tri, nhom, mo_ta]
    );
  }
  console.log('Seeded cai_dat white-label defaults');
}

async function seedAccountsAndStores() {
  const adminPass = await bcrypt.hash('Admin@12345', 12);
  const khachPass = await bcrypt.hash('Khach@12345', 12);

  await exec(`UPDATE tai_khoan SET mat_khau_ma_hoa = ?, ho_ten = 'Admin Hà Nội' WHERE email = 'admin@gmail.com'`, [adminPass]);
  await exec(`UPDATE tai_khoan SET mat_khau_ma_hoa = ?, ho_ten = 'Admin TP.HCM' WHERE email = 'admin.test@gmail.com'`, [adminPass]);
  await exec(`UPDATE tai_khoan SET mat_khau_ma_hoa = ?, ho_ten = 'Nguyễn Khánh Vy', dia_chi = '128 Cầu Giấy, Hà Nội' WHERE email = 'khach@gmail.com'`, [khachPass]);
  await exec(`UPDATE tai_khoan SET mat_khau_ma_hoa = ? WHERE email = 'khach.test@gmail.com'`, [khachPass]);

  // Update Store 1 and ensure Store 2 exists for multi-branch UI
  await exec(
    `UPDATE cua_hang
     SET ten_cua_hang = 'Cửa hàng MotoVN Hà Nội',
         dia_chi = 'Số 68 Phố Huế, Hai Bà Trưng, Hà Nội',
         so_dien_thoai = '024 3888 6868',
         trang_thai = 'hoat_dong'
     WHERE ma_cua_hang = 1`
  );

  const store2 = await select(`SELECT ma_cua_hang FROM cua_hang WHERE ma_admin = 6`);
  if (store2.length === 0) {
    await exec(
      `INSERT INTO cua_hang (ten_cua_hang, dia_chi, so_dien_thoai, ma_admin, trang_thai)
       VALUES ('Cửa hàng MotoVN TP.HCM', 'Số 215 Nguyễn Thị Minh Khai, Quận 1, TP.HCM', '028 3999 8686', 6, 'hoat_dong')`
    );
  }
  console.log('Synchronized accounts and 2 active branches');
}

async function ensureBrand(ten_hang, quoc_gia, mo_ta) {
  const rows = await select(`SELECT ma_hang FROM hang_xe WHERE ten_hang = ?`, [ten_hang]);
  if (rows.length > 0) {
    await exec(`UPDATE hang_xe SET quoc_gia = ?, mo_ta = COALESCE(mo_ta, ?) WHERE ma_hang = ?`, [quoc_gia, mo_ta, rows[0].ma_hang]);
    return Number(rows[0].ma_hang);
  }
  const [res] = await sequelize.query(
    `INSERT INTO hang_xe (ten_hang, quoc_gia, mo_ta) VALUES (?, ?, ?)`,
    { replacements: [ten_hang, quoc_gia, mo_ta] }
  );
  return Number(res);
}

async function ensureLine(ma_hang, ten_dong, phan_khuc, mo_ta) {
  const rows = await select(`SELECT ma_dong FROM dong_xe WHERE ma_hang = ? AND ten_dong = ?`, [ma_hang, ten_dong]);
  if (rows.length > 0) {
    await exec(`UPDATE dong_xe SET phan_khuc = ?, mo_ta = COALESCE(mo_ta, ?) WHERE ma_dong = ?`, [phan_khuc, mo_ta, rows[0].ma_dong]);
    return Number(rows[0].ma_dong);
  }
  const [res] = await sequelize.query(
    `INSERT INTO dong_xe (ma_hang, ten_dong, phan_khuc, mo_ta) VALUES (?, ?, ?, ?)`,
    { replacements: [ma_hang, ten_dong, phan_khuc, mo_ta] }
  );
  return Number(res);
}

async function seedCatalogAndInventory() {
  const hondaId = await ensureBrand('Honda', 'Nhật Bản', 'Thương hiệu xe máy bền bỉ và tiết kiệm nhiên liệu hàng đầu.');
  const yamahaId = await ensureBrand('Yamaha', 'Nhật Bản', 'Thiết kế thể thao, động cơ BlueCore & VVA mạnh mẽ.');
  const vinfastId = await ensureBrand('VinFast', 'Việt Nam', 'Xe máy điện thông minh, pin LFP an toàn và thân thiện môi trường.');

  const lines = {
    wave: await ensureLine(hondaId, 'Wave Alpha', 'Xe số', 'Dòng xe số phổ thông quốc dân bền bỉ.'),
    vision: await ensureLine(hondaId, 'Vision', 'Xe tay ga', 'Xe tay ga đô thị gọn nhẹ, thanh lịch.'),
    sh: await ensureLine(hondaId, 'SH', 'Xe tay ga', 'Dòng xe tay ga cao cấp phong cách châu Âu.'),
    airblade: await ensureLine(hondaId, 'Air Blade', 'Xe tay ga', 'Xe tay ga thể thao trung cấp năng động.'),
    janus: await ensureLine(yamahaId, 'Janus', 'Xe tay ga', 'Xe tay ga thời trang trẻ trung cho phái đẹp.'),
    nvx: await ensureLine(yamahaId, 'NVX', 'Xe tay ga', 'Maxi-scooter thể thao trang bị ABS & VVA.'),
    exciter: await ensureLine(yamahaId, 'Exciter', 'Xe côn tay', 'Mẫu xe côn tay thể thao 155cc mạnh mẽ.'),
    feliz: await ensureLine(vinfastId, 'Feliz', 'Xe điện', 'Xe máy điện đô thị cốp rộng, chống nước IP67.'),
    klara: await ensureLine(vinfastId, 'Klara S', 'Xe điện', 'Xe máy điện cao cấp phong cách Ý.')
  };

  // Rename/upgrade existing 4 records and add 6 more rich models (all integer VND multiples of 10)
  const modelsSpec = [
    {
      existingId: 4,
      ma_dong: lines.vision,
      ten_phien_ban: 'Honda Vision Tiêu chuẩn 2026',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 110,
      loai_dong_co: 'eSP 4 kỳ, 1 xi-lanh, làm mát bằng không khí',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 1.85,
      nam_san_xuat: 2026,
      gia_niem_yet: 32500000,
      so_cho_ngoi: 2,
      mau_sac: 'Trắng / Đen / Đỏ',
      mo_ta: 'Honda Vision Tiêu chuẩn 2026 thiết kế gọn gàng, khung sườn eSAF nhẹ vững, động cơ eSP tiết kiệm nhiên liệu vượt trội chỉ 1.85L/100km.',
      images: ['/assets/images/bikes/vision-2026.jpg', '/assets/images/bikes/sh-160i.jpg']
    },
    {
      ma_dong: lines.vision,
      ten_phien_ban: 'Honda Vision Cao cấp 2026',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 110,
      loai_dong_co: 'eSP 4 kỳ, phun xăng điện tử PGM-FI',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 1.85,
      nam_san_xuat: 2026,
      gia_niem_yet: 34200000,
      so_cho_ngoi: 2,
      mau_sac: 'Trắng ngọc trai / Xanh đen',
      mo_ta: 'Phiên bản Cao cấp trang bị khóa thông minh SmartKey, cổng sạc USB tiện lợi và cụm đèn LED định vị hiện đại.',
      images: ['/assets/images/bikes/vision-2026.jpg']
    },
    {
      ma_dong: lines.sh,
      ten_phien_ban: 'Honda SH 160i Thể thao 2026',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 157,
      loai_dong_co: 'eSP+ 4 van làm mát bằng dung dịch',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 2.37,
      nam_san_xuat: 2026,
      gia_niem_yet: 92490000,
      so_cho_ngoi: 2,
      mau_sac: 'Xám xi măng / Bạc mờ / Đen',
      mo_ta: 'Biểu tượng xe tay ga cao cấp với phanh ABS 2 kênh, kiểm soát lực kéo HSTC, kết nối Bluetooth My Honda+ và động cơ eSP+ 4 van uy lực.',
      images: ['/assets/images/bikes/sh-160i.jpg']
    },
    {
      ma_dong: lines.airblade,
      ten_phien_ban: 'Honda Air Blade 160 ABS 2026',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 157,
      loai_dong_co: 'eSP+ 4 van, PGM-FI',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 2.30,
      nam_san_xuat: 2026,
      gia_niem_yet: 56690000,
      so_cho_ngoi: 2,
      mau_sac: 'Xanh bạc đen / Đỏ đen',
      mo_ta: 'Honda Air Blade 160 mạnh mẽ với phanh ABS bánh trước, đồng hồ LCD toàn phần và hộc chứa đồ dung tích lớn có đèn soi.',
      images: ['/assets/images/bikes/air-blade-160.jpg']
    },
    {
      existingId: 3,
      ma_dong: lines.wave,
      ten_phien_ban: 'Honda Wave Alpha 110 Tiêu chuẩn',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 109,
      loai_dong_co: '4 kỳ, 1 xi-lanh làm mát bằng không khí',
      hop_so: '4 số tròn',
      muc_tieu_thu_lit_100km: 1.72,
      nam_san_xuat: 2026,
      gia_niem_yet: 18000000,
      so_cho_ngoi: 2,
      mau_sac: 'Đỏ đen / Trắng / Xanh',
      mo_ta: 'Chiếc xe số quốc dân siêu bền bỉ, chi phí bảo dưỡng thấp và tiết kiệm xăng hàng đầu cho nhu cầu đi lại hằng ngày.',
      images: ['/assets/images/bikes/wave-alpha.jpg']
    },
    {
      ma_dong: lines.nvx,
      ten_phien_ban: 'Yamaha NVX 155 VVA ABS',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 155,
      loai_dong_co: 'BlueCore 155cc van biến thiên VVA',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 2.19,
      nam_san_xuat: 2026,
      gia_niem_yet: 54500000,
      so_cho_ngoi: 2,
      mau_sac: 'Đen nhám / Xám xanh',
      mo_ta: 'Maxi-scooter thể thao với công nghệ van biến thiên VVA, phanh ABS, phuộc sau bình dầu và kết nối Y-Connect thông minh.',
      images: ['/assets/images/bikes/yamaha-nvx.jpg']
    },
    {
      existingId: 5,
      ma_dong: lines.janus,
      ten_phien_ban: 'Yamaha Janus Tiêu chuẩn 2026',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 125,
      loai_dong_co: 'BlueCore 125cc 4 kỳ',
      hop_so: 'Vô cấp CVT',
      muc_tieu_thu_lit_100km: 1.87,
      nam_san_xuat: 2026,
      gia_niem_yet: 29000000,
      so_cho_ngoi: 2,
      mau_sac: 'Đen nhám / Trắng / Hồng',
      mo_ta: 'Yamaha Janus 125cc trọng lượng nhẹ chỉ 99kg, động cơ BlueCore vận hành êm ái cùng hệ thống ngắt động cơ tạm thời Stop & Start.',
      images: ['/assets/images/bikes/yamaha-janus.jpg']
    },
    {
      ma_dong: lines.exciter,
      ten_phien_ban: 'Yamaha Exciter 155 VVA GP',
      loai_xe: 'xe_xang',
      dung_tich_xi_lanh_cc: 155,
      loai_dong_co: 'SOHC 4 van làm mát dung dịch, VVA',
      hop_so: '6 cấp côn tay',
      muc_tieu_thu_lit_100km: 2.09,
      nam_san_xuat: 2026,
      gia_niem_yet: 48000000,
      so_cho_ngoi: 2,
      mau_sac: 'Xanh GP / Đen vàng',
      mo_ta: 'Tiểu R1 đường phố với hộp số 6 cấp, nồi chống trượt Assist & Slipper Clutch và 4 bản đồ đánh lửa tối ưu theo từng cấp số.',
      images: ['/assets/images/bikes/yamaha-exciter.jpg']
    },
    {
      ma_dong: lines.klara,
      ten_phien_ban: 'VinFast Klara S 2026 (Pin LFP)',
      loai_xe: 'xe_dien',
      nam_san_xuat: 2026,
      gia_niem_yet: 35000000,
      dung_luong_pin_kwh: 3.50,
      thoi_gian_sac_gio: 6.00,
      quang_duong_km: 194,
      cong_suat_kw: 3.00,
      so_cho_ngoi: 2,
      mau_sac: 'Xám titan / Xanh rêu / Trắng',
      mo_ta: 'VinFast Klara S sử dụng pin LFP thế hệ mới cho tầm di chuyển tới 194km/lần sạc, động cơ Inhub 3000W chuẩn chống nước IP67.',
      images: ['/assets/images/bikes/vinfast-klara.jpg']
    },
    {
      existingId: 6,
      ma_dong: lines.feliz,
      ten_phien_ban: 'VinFast Feliz S 2026',
      loai_xe: 'xe_dien',
      nam_san_xuat: 2026,
      gia_niem_yet: 28000000,
      dung_luong_pin_kwh: 3.50,
      thoi_gian_sac_gio: 6.00,
      quang_duong_km: 198,
      cong_suat_kw: 3.00,
      so_cho_ngoi: 2,
      mau_sac: 'Xanh lục bảo / Đen / Bạc',
      mo_ta: 'VinFast Feliz S thiết kế thanh lịch phù hợp mọi vóc dáng, cốp rộng 25 lít và quãng đường ấn tượng gần 200km mỗi lần sạc đầy.',
      images: ['/assets/images/bikes/vinfast-feliz.jpg']
    }
  ];

  const activeStores = await select(`SELECT ma_cua_hang FROM cua_hang WHERE trang_thai = 'hoat_dong' ORDER BY ma_cua_hang ASC`);
  const storeIds = activeStores.map(s => Number(s.ma_cua_hang));

  const bikeIds = [];

  for (const spec of modelsSpec) {
    let maXe = spec.existingId;
    if (maXe) {
      const found = await select(`SELECT ma_xe FROM xe_may WHERE ma_xe = ?`, [maXe]);
      if (found.length === 0) maXe = null;
    }
    if (!maXe) {
      const foundByName = await select(`SELECT ma_xe FROM xe_may WHERE ten_phien_ban = ?`, [spec.ten_phien_ban]);
      if (foundByName.length > 0) maXe = Number(foundByName[0].ma_xe);
    }

    if (maXe) {
      await exec(
        `UPDATE xe_may SET
          ma_dong = ?, ten_phien_ban = ?, loai_xe = ?,
          dung_tich_xi_lanh_cc = ?, loai_dong_co = ?, hop_so = ?,
          muc_tieu_thu_lit_100km = ?, nam_san_xuat = ?, gia_niem_yet = ?,
          dung_luong_pin_kwh = ?, thoi_gian_sac_gio = ?, quang_duong_km = ?,
          cong_suat_kw = ?, so_cho_ngoi = ?, mau_sac = ?, trang_thai = 'dang_ban', mo_ta = ?
         WHERE ma_xe = ?`,
        [
          spec.ma_dong, spec.ten_phien_ban, spec.loai_xe,
          spec.dung_tich_xi_lanh_cc ?? null, spec.loai_dong_co ?? null, spec.hop_so ?? null,
          spec.muc_tieu_thu_lit_100km ?? null, spec.nam_san_xuat, spec.gia_niem_yet,
          spec.dung_luong_pin_kwh ?? null, spec.thoi_gian_sac_gio ?? null, spec.quang_duong_km ?? null,
          spec.cong_suat_kw ?? null, spec.so_cho_ngoi ?? 2, spec.mau_sac, spec.mo_ta, maXe
        ]
      );
    } else {
      const [insertedId] = await sequelize.query(
        `INSERT INTO xe_may (
          ma_dong, ten_phien_ban, loai_xe,
          dung_tich_xi_lanh_cc, loai_dong_co, hop_so,
          muc_tieu_thu_lit_100km, nam_san_xuat, gia_niem_yet,
          dung_luong_pin_kwh, thoi_gian_sac_gio, quang_duong_km,
          cong_suat_kw, so_cho_ngoi, mau_sac, trang_thai, mo_ta
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dang_ban', ?)`,
        {
          replacements: [
            spec.ma_dong, spec.ten_phien_ban, spec.loai_xe,
            spec.dung_tich_xi_lanh_cc ?? null, spec.loai_dong_co ?? null, spec.hop_so ?? null,
            spec.muc_tieu_thu_lit_100km ?? null, spec.nam_san_xuat, spec.gia_niem_yet,
            spec.dung_luong_pin_kwh ?? null, spec.thoi_gian_sac_gio ?? null, spec.quang_duong_km ?? null,
            spec.cong_suat_kw ?? null, spec.so_cho_ngoi ?? 2, spec.mau_sac, spec.mo_ta
          ]
        }
      );
      maXe = Number(insertedId);
    }

    bikeIds.push(maXe);

    // Ensure gallery images exist
    const existingImgs = await select(`SELECT ma_anh FROM hinh_anh_xe WHERE ma_xe = ?`, [maXe]);
    if (existingImgs.length === 0) {
      for (let i = 0; i < spec.images.length; i++) {
        await exec(
          `INSERT INTO hinh_anh_xe (ma_xe, duong_dan_anh, anh_dai_dien, thu_tu) VALUES (?, ?, ?, ?)`,
          [maXe, spec.images[i], i === 0 ? 1 : 0, i]
        );
      }
    }

    // Ensure at least 2 con_ban units per active store (4 per model total)
    for (const storeId of storeIds) {
      const units = await select(
        `SELECT COUNT(*) AS cnt FROM xe_cu_the WHERE ma_xe = ? AND ma_cua_hang = ? AND trang_thai = 'con_ban'`,
        [maXe, storeId]
      );
      const needed = Math.max(0, 2 - Number(units[0].cnt));
      for (let k = 0; k < needed; k++) {
        const rand = String(Math.floor(10000 + Math.random() * 89999));
        const suffix = `${maXe}${storeId}${k}${rand}`.slice(0, 10);
        const soKhung = `MVN${suffix}`.slice(0, 17);
        const soMay = `ENG${maXe}S${storeId}${Date.now().toString().slice(-4)}${k}`;
        const bienSo = `29M${storeId}-${rand}`;
        await exec(
          `INSERT INTO xe_cu_the (ma_xe, ma_cua_hang, so_khung, so_may, bien_so, trang_thai, ghi_chu)
           VALUES (?, ?, ?, ?, ?, 'con_ban', ?)`,
          [maXe, storeId, soKhung, soMay, bienSo, 'Xe mới kiểm định sẵn sàng giao ngay']
        );
      }
    }
  }

  // Seed sample approved reviews so detail page looks rich
  const customerRows = await select(`SELECT ma_tai_khoan FROM tai_khoan WHERE email IN ('khach@gmail.com', 'khach.test@gmail.com')`);
  const reviewTexts = [
    'Xe nhận tại showroom Hà Nội rất mới, nhân viên hỗ trợ kiểm tra số khung số máy rõ ràng, đặt cọc online cực nhanh.',
    'Lãi suất trả góp 8%/năm tính minh bạch từng tháng, thủ tục nhận xe trong ngày, rất hài lòng!'
  ];
  for (let i = 0; i < Math.min(4, bikeIds.length); i++) {
    for (let u = 0; u < customerRows.length; u++) {
      const uid = Number(customerRows[u].ma_tai_khoan);
      const existingRev = await select(
        `SELECT ma_danh_gia FROM danh_gia_xe WHERE ma_tai_khoan = ? AND ma_xe = ?`,
        [uid, bikeIds[i]]
      );
      if (existingRev.length === 0) {
        await exec(
          `INSERT INTO danh_gia_xe (ma_tai_khoan, ma_xe, so_sao, noi_dung, trang_thai)
           VALUES (?, ?, ?, ?, 'da_duyet')`,
          [uid, bikeIds[i], u === 0 ? 5 : 4, reviewTexts[u % reviewTexts.length]]
        );
      }
    }
  }

  console.log(`Seeded ${bikeIds.length} vehicle versions with gallery images, store units, and approved reviews`);
}

async function main() {
  await sequelize.authenticate();
  console.log('Connected to XAMPP MariaDB successfully on port', process.env.DB_PORT);
  await ensureSchemaFixes();
  await seedSettings();
  await seedAccountsAndStores();
  await seedCatalogAndInventory();
  console.log('Migration and seed completed cleanly!');
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
