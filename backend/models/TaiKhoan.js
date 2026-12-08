// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TaiKhoan = sequelize.define('TaiKhoan', {
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_vai_tro: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_cua_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ho_ten: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(190), allowNull: false },
  so_dien_thoai: { type: DataTypes.STRING(20), allowNull: true },
  mat_khau_ma_hoa: { type: DataTypes.STRING(255), allowNull: false },
  dia_chi: { type: DataTypes.STRING(255), allowNull: true },
  trang_thai: { type: DataTypes.ENUM("hoat_dong", "bi_khoa"), allowNull: false, defaultValue: "hoat_dong" },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'tai_khoan',
  freezeTableName: true,
  timestamps: false
});

module.exports = TaiKhoan;
