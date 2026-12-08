// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ThongBao = sequelize.define('ThongBao', {
  ma_thong_bao: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  tieu_de: { type: DataTypes.STRING(200), allowNull: false },
  noi_dung: { type: DataTypes.TEXT, allowNull: false },
  da_doc: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: 0 },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'thong_bao',
  freezeTableName: true,
  timestamps: false
});

module.exports = ThongBao;
