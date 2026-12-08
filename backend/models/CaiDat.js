const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CaiDat = sequelize.define('CaiDat', {
  khoa: { type: DataTypes.STRING(80), allowNull: false, primaryKey: true },
  gia_tri: { type: DataTypes.TEXT, allowNull: true },
  nhom: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'thuong_hieu' },
  mo_ta: { type: DataTypes.STRING(255), allowNull: true },
  ngay_cap_nhat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'cai_dat',
  freezeTableName: true,
  timestamps: false
});

module.exports = CaiDat;
