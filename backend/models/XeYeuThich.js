// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const XeYeuThich = sequelize.define('XeYeuThich', {
  ma_yeu_thich: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ngay_them: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'xe_yeu_thich',
  freezeTableName: true,
  timestamps: false
});

module.exports = XeYeuThich;
