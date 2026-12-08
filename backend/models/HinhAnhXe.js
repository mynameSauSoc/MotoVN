// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const HinhAnhXe = sequelize.define('HinhAnhXe', {
  ma_anh: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  duong_dan_anh: { type: DataTypes.STRING(500), allowNull: false },
  anh_dai_dien: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: 0 },
  thu_tu: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
}, {
  tableName: 'hinh_anh_xe',
  freezeTableName: true,
  timestamps: false
});

module.exports = HinhAnhXe;
