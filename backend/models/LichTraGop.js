const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('LichTraGop', {
    ma_ky: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },

    ma_don_hang: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false
    },

    ma_hop_dong: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false
    },

    so_ky: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false
    },

    tien_goc: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },

    tien_lai: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },

    so_tien_phai_tra: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },

    du_no_con_lai: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },

    han_thanh_toan: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },

    trang_thai: {
      type: DataTypes.ENUM(
        'chua_thanh_toan',
        'da_thanh_toan',
        'qua_han'
      ),
      allowNull: false,
      defaultValue: 'chua_thanh_toan'
    },

    ngay_tao: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'lich_tra_gop',
    timestamps: false,
    freezeTableName: true
  });
};