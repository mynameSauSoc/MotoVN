// Sinh tu DDL MySQL goc. Khong dung sequelize.sync() de thay doi database.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DatCoc = sequelize.define('DatCoc', {
  ma_dat_coc: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true, autoIncrement: true },
  ma_tai_khoan: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_xe_cu_the: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  ma_cua_hang: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  gia_xe_khi_coc: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
  so_tien_coc: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  trang_thai: { type: DataTypes.ENUM("cho_xac_nhan", "da_xac_nhan", "da_thanh_toan", "da_huy", "da_hoan_coc"), allowNull: false, defaultValue: "cho_xac_nhan" },
  ghi_chu: { type: DataTypes.TEXT, allowNull: true },
  email_nhan: { type: DataTypes.STRING(190), allowNull: true },
  ngay_dat: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  han_giu_xe: { type: DataTypes.DATE, allowNull: true }
}, {
  tableName: 'dat_coc',
  freezeTableName: true,
  timestamps: false
});

module.exports = DatCoc;
