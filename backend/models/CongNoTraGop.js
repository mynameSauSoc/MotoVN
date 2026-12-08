// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CongNoTraGop = sequelize.define('CongNoTraGop', {
  ma_cong_no: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_hop_dong: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  tong_goc_phai_tra: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  tong_goc_da_tra: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0.00 },
  tong_lai_da_tra: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0.00 },
  du_no_goc: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'cong_no_tra_gop',
  freezeTableName: true,
  timestamps: false
});

module.exports = CongNoTraGop;
