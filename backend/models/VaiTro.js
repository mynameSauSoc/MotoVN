// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const VaiTro = sequelize.define('VaiTro', {
  ma_vai_tro: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ten_vai_tro: { type: DataTypes.STRING(30), allowNull: false },
  mo_ta: { type: DataTypes.STRING(255), allowNull: true }
}, {
  tableName: 'vai_tro',
  freezeTableName: true,
  timestamps: false
});

module.exports = VaiTro;
