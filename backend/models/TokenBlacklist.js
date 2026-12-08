const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TokenBlacklist = sequelize.define('TokenBlacklist', {
  ma_blacklist: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  jti: { type: DataTypes.STRING(64), allowNull: false },
  het_han_luc: { type: DataTypes.DATE, allowNull: false },
  ngay_tao: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  tableName: 'token_blacklist',
  freezeTableName: true,
  timestamps: false
});

module.exports = TokenBlacklist;
