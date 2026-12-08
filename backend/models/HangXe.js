// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const HangXe = sequelize.define('HangXe', {
  ma_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ten_hang: { type: DataTypes.STRING(120), allowNull: false },
  quoc_gia: { type: DataTypes.STRING(100), allowNull: true },
  logo: { type: DataTypes.STRING(500), allowNull: true },
  mo_ta: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'hang_xe',
  freezeTableName: true,
  timestamps: false
});

module.exports = HangXe;
