'use strict';

const {
  HopDongTraGop,
  DonHang,
  LichTraGop
} = require('../models');

const kyHopDong = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Ma hop dong khong hop le'
    });
  }

  if (Object.keys(req.body || {}).length !== 0) {
    return res.status(400).json({
      success: false,
      message: 'Khong duoc tu y thay doi thong tin hop dong'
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
          return { status: 404, message: 'Khong tim thay hop dong' };
        }

        if (contract.trang_thai !== 'cho_ky') {
          return { status: 409, message: 'Hop dong khong o trang thai cho ky' };
        }

        const order = await DonHang.findByPk(contract.ma_don_hang, {
          transaction
        });

        if (!order ||
            order.hinh_thuc_thanh_toan !== 'tra_gop' ||
            ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
          return { status: 409, message: 'Don hang khong hop le' };
        }

        const count = await LichTraGop.count({
          where: {
            ma_hop_dong: contract.ma_hop_dong,
            ma_don_hang: order.ma_don_hang
          },
          transaction
        });

        if (count !== Number(contract.tong_so_ky)) {
          return { status: 409, message: 'Lich tra gop chua day du' };
        }

        // DOWN_PAYMENT_SIGN_GUARD_V1
        const { ThanhToan, DatCoc } = require('../models');

        const expected = Number(contract.so_tien_tra_truoc);
        const total = Number(order.tong_tien);
        const ratio = Number(order.ty_le_tra_truoc);

        if (!Number.isSafeInteger(total) || total <= 0 ||
            !Number.isInteger(ratio) ||
            ratio < 10 || ratio > 50 ||
            expected !== Math.round(total * ratio / 100)) {
          return {
            status: 409,
            message: 'So tien tra truoc khong khop don hang'
          };
        }

        let depositPaid = 0;

        if (order.ma_dat_coc) {
          const deposit = await DatCoc.findByPk(
            order.ma_dat_coc,
            { transaction }
          );

          if (deposit &&
              String(deposit.ma_tai_khoan) ===
                String(order.ma_tai_khoan) &&
              deposit.trang_thai === 'da_thanh_toan') {

            const deposits = await ThanhToan.findAll({
              where: {
                ma_dat_coc: order.ma_dat_coc,
                loai_thanh_toan: 'dat_coc',
                trang_thai: 'thanh_cong'
              },
              transaction
            });

            if (deposits.length === 1 &&
                Number(deposits[0].so_tien) ===
                  Number(deposit.so_tien_coc)) {
              depositPaid = Number(deposits[0].so_tien);
            }
          }
        }

        const payments = await ThanhToan.findAll({
          where: {
            ma_don_hang: order.ma_don_hang,
            loai_thanh_toan: 'tra_truoc_tra_gop',
            trang_thai: 'thanh_cong'
          },
          transaction
        });

        const paid = payments.reduce(
          (sum, p) => sum + Number(p.so_tien),
          depositPaid
        );

        if (Math.abs(paid - expected) > 0.005) {
          return {
            status: 409,
            message: 'Chua thanh toan du tien tra truoc de ky hop dong'
          };
        }
        const today = new Date().toISOString().slice(0, 10);

        contract.ngay_ky = today;
        contract.trang_thai = 'dang_hieu_luc';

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
      message: 'Ky hop dong thanh cong',
      data: result.data
    });
  } catch (error) {
    console.error('Sign installment contract error:', error);

    return res.status(500).json({
      success: false,
      message: 'Loi ky hop dong'
    });
  }
};

module.exports = { kyHopDong };
