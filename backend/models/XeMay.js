// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const XeMay = sequelize.define('XeMay', {
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_dong: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ten_phien_ban: { type: DataTypes.STRING(120), allowNull: false },
  loai_xe: { type: DataTypes.ENUM("xe_xang", "xe_dien"), allowNull: true },
  dung_tich_xi_lanh_cc: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
  loai_dong_co: { type: DataTypes.STRING(100), allowNull: true },
  hop_so: { type: DataTypes.STRING(50), allowNull: true },
  muc_tieu_thu_lit_100km: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
  nam_san_xuat: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
  gia_niem_yet: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  dung_luong_pin_kwh: { type: DataTypes.DECIMAL(7, 2), allowNull: true },
  thoi_gian_sac_gio: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
  quang_duong_km: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
  cong_suat_kw: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
  so_cho_ngoi: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
  mau_sac: { type: DataTypes.STRING(100), allowNull: true },
  so_luong_ton: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  trang_thai: { type: DataTypes.ENUM("dang_ban", "tam_an", "ngung_ban"), allowNull: false, defaultValue: "dang_ban" },
  mo_ta: { type: DataTypes.TEXT, allowNull: true },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'xe_may',
  freezeTableName: true,
  timestamps: false
});

module.exports = XeMay;
