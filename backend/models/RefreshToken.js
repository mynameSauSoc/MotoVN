const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RefreshToken = sequelize.define('RefreshToken', {
  ma_token: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  token_hash: { type: DataTypes.CHAR(64), allowNull: false },
  het_han_luc: { type: DataTypes.DATE, allowNull: false },
  da_thu_hoi: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'refresh_tokens',
  freezeTableName: true,
  timestamps: false
});

module.exports = RefreshToken;
