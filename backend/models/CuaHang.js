// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CuaHang = sequelize.define('CuaHang', {
  ma_cua_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ten_cua_hang: { type: DataTypes.STRING(150), allowNull: false },
  dia_chi: { type: DataTypes.STRING(255), allowNull: false },
  so_dien_thoai: { type: DataTypes.STRING(20), allowNull: true },
  ma_admin: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  trang_thai: { type: DataTypes.ENUM("hoat_dong", "ngung_hoat_dong"), allowNull: false, defaultValue: "hoat_dong" },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'cua_hang',
  freezeTableName: true,
  timestamps: false
});

module.exports = CuaHang;
