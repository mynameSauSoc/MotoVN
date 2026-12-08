// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DonHang = sequelize.define('DonHang', {
  ma_don_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe_cu_the: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_cua_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_dat_coc: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_khuyen_mai: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_voucher: { type: DataTypes.STRING(40), allowNull: true },
  so_tien_giam: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
  so_luong: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  don_gia: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  tong_tien: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  dia_chi_nhan_xe: { type: DataTypes.STRING(255), allowNull: true },
  email_nhan: { type: DataTypes.STRING(190), allowNull: true },
  trang_thai: { type: DataTypes.ENUM("cho_xac_nhan", "da_xac_nhan", "dang_xu_ly", "hoan_thanh", "da_huy"), allowNull: false, defaultValue: "cho_xac_nhan" },
  ngay_dat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  hinh_thuc_thanh_toan: { type: DataTypes.ENUM("mot_lan", "tra_gop"), allowNull: false, defaultValue: "mot_lan" },
  tong_so_ky: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  ty_le_tra_truoc: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
  ngay_ky_hop_dong: { type: DataTypes.DATE, allowNull: true },
  ngay_ban_giao: { type: DataTypes.DATE, allowNull: true },
  trang_thai_ban_giao: { type: DataTypes.ENUM("chua_ban_giao", "da_ban_giao"), allowNull: false, defaultValue: "chua_ban_giao" }
}, {
  tableName: 'don_hang',
  freezeTableName: true,
  timestamps: false
});

module.exports = DonHang;
