'use strict';

const {
  HopDongTraGop,
  LichTraGop,
  ThanhToan,
  CongNoTraGop
} = require('../models');

const tatToan = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Ma hop dong khong hop le'
    });
  }

  if (Object.keys(req.body || {}).length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Khong duoc gui thong tin thay doi hop dong'
    });
  }

  try {
    const result = await HopDongTraGop.sequelize.transaction(
      async transaction => {

        const contract = await HopDongTraGop.findByPk(id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!contract) {
          return {
            status: 404,
            message: 'Khong tim thay hop dong'
          };
        }

        if (contract.trang_thai !== 'dang_hieu_luc') {
          return {
            status: 409,
            message: 'Hop dong chua du dieu kien tat toan'
          };
        }

        const periods = await LichTraGop.findAll({
          where: {
            ma_hop_dong: id,
            ma_don_hang: contract.ma_don_hang
          },
          transaction
        });

        if (periods.length !== Number(contract.tong_so_ky)) {
          return {
            status: 409,
            message: 'So ky tra gop khong day du'
          };
        }

        const numbers = periods.map(p => Number(p.so_ky));
        const unique = new Set(numbers);

        if (
          unique.size !== periods.length ||
          numbers.some(n => n < 1 || n > periods.length)
        ) {
          return {
            status: 409,
            message: 'Thu tu cac ky tra gop khong hop le'
          };
        }

        for (const period of periods) {
          if (period.trang_thai !== 'da_thanh_toan') {
            return {
              status: 409,
              message: 'Con ky tra gop chua thanh toan'
            };
          }

          const count = await ThanhToan.count({
            where: {
              ma_don_hang: contract.ma_don_hang,
              ma_ky: period.ma_ky,
              loai_thanh_toan: 'tra_gop',
              trang_thai: 'thanh_cong'
            },
            transaction
          });

          if (count !== 1) {
            return {
              status: 409,
              message: 'Giao dich thanh toan chua hop le'
            };
          }
        }

        const debt = await CongNoTraGop.findOne({
          where: { ma_hop_dong: id },
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (
          !debt ||
          !Number.isFinite(Number(debt.du_no_goc)) ||
          Math.abs(Number(debt.du_no_goc)) > 0.005
        ) {
          return {
            status: 409,
            message: 'Cong no goc chua duoc tat toan'
          };
        }

        // SETTLE_GUARD_V1
        const totalPrincipal = Number(debt.tong_goc_phai_tra);
        const paidPrincipal = Number(debt.tong_goc_da_tra);
        const paidInterest = Number(debt.tong_lai_da_tra);

        const scheduledPrincipal = periods.reduce(
          (sum, p) => sum + Number(p.tien_goc),
          0
        );

        const scheduledInterest = periods.reduce(
          (sum, p) => sum + Number(p.tien_lai),
          0
        );

        if (![totalPrincipal, paidPrincipal, paidInterest,
              scheduledPrincipal, scheduledInterest].every(
                Number.isFinite
              ) ||
            totalPrincipal <= 0 ||
            Math.abs(totalPrincipal - scheduledPrincipal) > 0.01 ||
            Math.abs(paidPrincipal - totalPrincipal) > 0.01 ||
            Math.abs(paidInterest - scheduledInterest) > 0.01) {
          return {
            status: 409,
            message: 'Cong no khong khop tong goc va lai trong lich tra gop'
          };
        }

        contract.trang_thai = 'da_tat_toan';

        await contract.save({ transaction });

        return {
          status: 200,
          data: contract.toJSON()
        };
      }
    );

    if (result.status !== 200) {
      return res.status(result.status).json({
        success: false,
        message: result.message
      });
    }

    return res.json({
      success: true,
      message: 'Tat toan hop dong thanh cong',
      data: result.data
    });

  } catch (error) {
    console.error('Settle installment contract error:', error);

    return res.status(500).json({
      success: false,
      message: 'Khong the tat toan hop dong'
    });
  }
};

module.exports = { tatToan };
