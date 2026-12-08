// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LichLaiThu = sequelize.define('LichLaiThu', {
  ma_lich: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ngay_lai_thu: { type: DataTypes.DATEONLY, allowNull: false },
  gio_lai_thu: { type: DataTypes.TIME, allowNull: false },
  dia_diem: { type: DataTypes.STRING(255), allowNull: true },
  ghi_chu: { type: DataTypes.TEXT, allowNull: true },
  trang_thai: { type: DataTypes.ENUM("cho_xac_nhan", "da_xac_nhan", "hoan_thanh", "da_huy"), allowNull: false, defaultValue: "cho_xac_nhan" },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'lich_lai_thu',
  freezeTableName: true,
  timestamps: false
});

module.exports = LichLaiThu;
