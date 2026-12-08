const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PasswordResetOtp = sequelize.define('PasswordResetOtp', {
  ma_otp: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  email: { type: DataTypes.STRING(190), allowNull: false },
  otp_hash: { type: DataTypes.CHAR(64), allowNull: false },
  so_lan_thu: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  het_han_luc: { type: DataTypes.DATE, allowNull: false },
  da_su_dung: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'password_reset_otps',
  freezeTableName: true,
  timestamps: false
});

module.exports = PasswordResetOtp;
