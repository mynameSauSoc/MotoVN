// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DanhGiaXe = sequelize.define('DanhGiaXe', {
  ma_danh_gia: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  so_sao: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
  noi_dung: { type: DataTypes.TEXT, allowNull: true },
  trang_thai: { type: DataTypes.ENUM("cho_duyet", "da_duyet", "tu_choi"), allowNull: false, defaultValue: "cho_duyet" },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'danh_gia_xe',
  freezeTableName: true,
  timestamps: false
});

module.exports = DanhGiaXe;
