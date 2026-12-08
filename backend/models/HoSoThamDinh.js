// Sinh tu DDL MySQL. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const HoSoThamDinh = sequelize.define('HoSoThamDinh', {
  ma_ho_so: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_don_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ho_ten_nguoi_vay: { type: DataTypes.STRING(120), allowNull: false },
  so_cccd: { type: DataTypes.STRING(20), allowNull: false },
  so_dien_thoai: { type: DataTypes.STRING(20), allowNull: false },
  thu_nhap_hang_thang: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  nghe_nghiep: { type: DataTypes.STRING(120), allowNull: true },
  noi_lam_viec: { type: DataTypes.STRING(180), allowNull: true },
  dia_chi_thuong_tru: { type: DataTypes.STRING(255), allowNull: true },
  anh_cccd_truoc: { type: DataTypes.STRING(500), allowNull: true },
  anh_cccd_sau: { type: DataTypes.STRING(500), allowNull: true },
  anh_chung_minh_thu_nhap: { type: DataTypes.STRING(500), allowNull: true },
  diem_tham_dinh: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
  trang_thai: { type: DataTypes.ENUM('cho_tham_dinh', 'dat_dieu_kien', 'khong_dat', 'bo_sung'), allowNull: false, defaultValue: 'cho_tham_dinh' },
  ghi_chu_khach: { type: DataTypes.STRING(500), allowNull: true },
  ly_do_tham_dinh: { type: DataTypes.STRING(500), allowNull: true },
  ngay_hen_nhan_xe: { type: DataTypes.DATEONLY, allowNull: true },
  nguoi_tham_dinh: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ngay_tham_dinh: { type: DataTypes.DATE, allowNull: true },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'ho_so_tham_dinh',
  freezeTableName: true,
  timestamps: false
});

module.exports = HoSoThamDinh;
