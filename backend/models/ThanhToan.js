const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('ThanhToan', {
    ma_thanh_toan: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },

    ma_don_hang: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true
    },

    ma_ky: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true
    },

    ma_dat_coc: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true
    },

    so_tien: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },

    loai_thanh_toan: {
      type: DataTypes.ENUM(
        'thanh_toan_mot_lan',
        'tra_gop',
        'tra_truoc_tra_gop',
        'dat_coc'
      ),
      defaultValue: 'thanh_toan_mot_lan'
    },

    so_ky: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true
    },

    han_thanh_toan: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },

    ghi_chu: {
      type: DataTypes.TEXT,
      allowNull: true
    },

    email_nhan: {
      type: DataTypes.STRING(190),
      allowNull: true
    },

    phuong_thuc: {
      type: DataTypes.ENUM(
        'chuyen_khoan',
        'tien_mat',
        'cong_thanh_toan'
      ),
      allowNull: false
    },

    ma_giao_dich: {
      type: DataTypes.STRING(150),
      allowNull: true
    },

    trang_thai: {
      type: DataTypes.ENUM(
        'cho_thanh_toan',
        'thanh_cong',
        'that_bai',
        'da_hoan_tien'
      ),
      defaultValue: 'cho_thanh_toan'
    },

    ngay_thanh_toan: {
      type: DataTypes.DATE,
      allowNull: true
    },

    ngay_tao: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },

    tien_goc_thanh_toan: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true
    },

    tien_lai_thanh_toan: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true
    }

    // Không khai báo ma_ky_da_thanh_toan:
    // Đây là cột GENERATED do MySQL tự tính.
  }, {
    tableName: 'thanh_toan',
    timestamps: false,
    freezeTableName: true
  });
};