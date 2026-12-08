// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DongXe = sequelize.define('DongXe', {
  ma_dong: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ten_dong: { type: DataTypes.STRING(120), allowNull: false },
  phan_khuc: { type: DataTypes.STRING(60), allowNull: true },
  mo_ta: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'dong_xe',
  freezeTableName: true,
  timestamps: false
});

module.exports = DongXe;
