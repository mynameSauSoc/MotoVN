// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const HopDongTraGop = sequelize.define('HopDongTraGop', {
  ma_hop_dong: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_don_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  so_hop_dong: { type: DataTypes.STRING(50), allowNull: false },
  so_tien_tra_truoc: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  so_tien_con_lai: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  tong_so_ky: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  ngay_ky: { type: DataTypes.DATEONLY, allowNull: true },
  trang_thai: { type: DataTypes.ENUM("cho_ky", "dang_hieu_luc", "da_tat_toan", "da_huy"), allowNull: false, defaultValue: "cho_ky" },
  ghi_chu: { type: DataTypes.TEXT, allowNull: true },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  lai_suat_nam: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 8.00 },
  phuong_phap_tinh_lai: { type: DataTypes.ENUM("du_no_giam_dan"), allowNull: false, defaultValue: "du_no_giam_dan" }
}, {
  tableName: 'hop_dong_tra_gop',
  freezeTableName: true,
  timestamps: false
});

module.exports = HopDongTraGop;
