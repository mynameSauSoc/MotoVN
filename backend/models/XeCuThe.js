// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const XeCuThe = sequelize.define('XeCuThe', {
  ma_xe_cu_the: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_cua_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  so_khung: { type: DataTypes.STRING(17), allowNull: false },
  so_may: { type: DataTypes.STRING(50), allowNull: true },
  bien_so: { type: DataTypes.STRING(20), allowNull: true },
  trang_thai: { type: DataTypes.ENUM("con_ban", "da_dat_coc", "da_ban"), allowNull: false, defaultValue: "con_ban" },
  ngay_nhap: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ghi_chu: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'xe_cu_the',
  freezeTableName: true,
  timestamps: false
});

module.exports = XeCuThe;
