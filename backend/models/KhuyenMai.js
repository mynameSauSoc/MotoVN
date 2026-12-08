// Sinh tu DDL MySQL. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const KhuyenMai = sequelize.define('KhuyenMai', {
  ma_khuyen_mai: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_voucher: { type: DataTypes.STRING(40), allowNull: false, unique: true },
  ten_chuong_trinh: { type: DataTypes.STRING(150), allowNull: false },
  loai_giam: { type: DataTypes.ENUM('phan_tram', 'so_tien'), allowNull: false, defaultValue: 'so_tien' },
  gia_tri_giam: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  giam_toi_da: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
  don_toi_thieu: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
  so_luot_toi_da: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  da_su_dung: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  ngay_bat_dau: { type: DataTypes.DATE, allowNull: false },
  ngay_ket_thuc: { type: DataTypes.DATE, allowNull: false },
  trang_thai: { type: DataTypes.ENUM('hoat_dong', 'tam_dung'), allowNull: false, defaultValue: 'hoat_dong' },
  mo_ta: { type: DataTypes.STRING(255), allowNull: true },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'khuyen_mai',
  freezeTableName: true,
  timestamps: false
});

module.exports = KhuyenMai;
