// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const HoiThoai = sequelize.define('HoiThoai', {
  ma_hoi_thoai: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  trang_thai: { type: DataTypes.ENUM("dang_mo", "da_dong"), allowNull: false, defaultValue: "dang_mo" },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'hoi_thoai',
  freezeTableName: true,
  timestamps: false
});

module.exports = HoiThoai;
