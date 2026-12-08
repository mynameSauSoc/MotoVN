// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TinNhan = sequelize.define('TinNhan', {
  ma_tin_nhan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_nguoi_gui: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_nguoi_nhan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  ma_hoi_thoai: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  tieu_de: { type: DataTypes.STRING(200), allowNull: true },
  noi_dung: { type: DataTypes.TEXT, allowNull: false },
  trang_thai: { type: DataTypes.ENUM("moi", "dang_xu_ly", "da_phan_hoi"), allowNull: false, defaultValue: "moi" },
  ngay_gui: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  da_doc: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: 0 }
}, {
  tableName: 'tin_nhan',
  freezeTableName: true,
  timestamps: false
});

module.exports = TinNhan;
