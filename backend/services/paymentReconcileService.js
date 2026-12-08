'use strict';

const { Op } = require('sequelize');
const {
  ThanhToan,
  DonHang,
  LichTraGop,
  CongNoTraGop,
  HopDongTraGop,
  DatCoc,
  TaiKhoan,
  ThongBao
} = require('../models');
const { sendOrderEmail, resolveTransactionEmail } = require('./emailService');

/**
 * Doi soat va cap nhat trang thai giao dich thanh toan (dung chung cho Admin va IPN/Webhook).
 * @param {number} paymentId
 * @param {{ trang_thai: 'thanh_cong'|'that_bai', ma_giao_dich?: string|null, autoReconcile?: boolean, idempotent?: boolean }} opts
 */
async function reconcilePayment(paymentId, opts = {}) {
  const {
    trang_thai,
    ma_giao_dich,
    autoReconcile = false,
    idempotent = false
  } = opts;

  if (
    !Number.isSafeInteger(paymentId) ||
    paymentId <= 0 ||
    !['thanh_cong', 'that_bai'].includes(trang_thai)
  ) {
    return { status: 400, message: 'Du lieu cap nhat khong hop le' };
  }

  if (
    ma_giao_dich !== undefined &&
    ma_giao_dich !== null &&
    (typeof ma_giao_dich !== 'string' || ma_giao_dich.length > 150)
  ) {
    return { status: 400, message: 'Ma giao dich khong hop le' };
  }

  const result = await ThanhToan.sequelize.transaction(async (transaction) => {
    const reference = await ThanhToan.findByPk(paymentId, { transaction });
    if (!reference) {
      return { status: 404, message: 'Khong tim thay thanh toan' };
    }

    if (idempotent && reference.trang_thai === 'thanh_cong' && trang_thai === 'thanh_cong') {
      return {
        status: 200,
        alreadyProcessed: true,
        data: reference.toJSON(),
        orderOwnerId: null
      };
    }

    let order = null;
    if (reference.ma_don_hang) {
      order = await DonHang.findByPk(reference.ma_don_hang, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!order || order.trang_thai === 'da_huy') {
        return { status: 409, message: 'Don hang khong hop le hoac da huy' };
      }
    }

    const payment = await ThanhToan.findByPk(paymentId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (
      !payment ||
      payment.trang_thai !== 'cho_thanh_toan' ||
      String(payment.ma_don_hang ?? '') !== String(reference.ma_don_hang ?? '')
    ) {
      if (idempotent && payment && payment.trang_thai === 'thanh_cong' && trang_thai === 'thanh_cong') {
        return {
          status: 200,
          alreadyProcessed: true,
          data: payment.toJSON(),
          orderOwnerId: null
        };
      }
      return { status: 409, message: 'Giao dich da thay doi hoac khong con cho thanh toan' };
    }

    let period = null;
    let contract = null;
    let debt = null;
    let principal = 0;
    let interest = 0;

    if (trang_thai === 'thanh_cong' && payment.loai_thanh_toan === 'tra_gop') {
      if (!payment.ma_ky || !order) {
        return { status: 409, message: 'Giao dich tra gop thieu don hang hoac ky' };
      }

      period = await LichTraGop.findByPk(payment.ma_ky, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (
        !period ||
        String(period.ma_don_hang) !== String(payment.ma_don_hang) ||
        period.trang_thai !== 'chua_thanh_toan'
      ) {
        return { status: 409, message: 'Ky tra gop khong hop le hoac da thanh toan' };
      }

      contract = await HopDongTraGop.findByPk(period.ma_hop_dong, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (
        !contract ||
        String(contract.ma_don_hang) !== String(payment.ma_don_hang) ||
        contract.trang_thai !== 'dang_hieu_luc'
      ) {
        return { status: 409, message: 'Hop dong tra gop khong con hieu luc' };
      }

      const expectedPrincipal = Number(period.tien_goc);
      const expectedInterest = Number(period.tien_lai);
      const expectedTotal = Number(period.so_tien_phai_tra);

      principal = Number(payment.tien_goc_thanh_toan);
      interest = Number(payment.tien_lai_thanh_toan);
      const actualTotal = Number(payment.so_tien);

      const amounts = [
        expectedPrincipal,
        expectedInterest,
        expectedTotal,
        principal,
        interest,
        actualTotal
      ];

      if (
        amounts.some((n) => !Number.isFinite(n) || n < 0) ||
        expectedTotal <= 0 ||
        Math.abs(expectedPrincipal + expectedInterest - expectedTotal) > 0.005 ||
        Math.abs(principal - expectedPrincipal) > 0.005 ||
        Math.abs(interest - expectedInterest) > 0.005 ||
        Math.abs(actualTotal - expectedTotal) > 0.005
      ) {
        return { status: 409, message: 'So tien khong khop lich tra gop' };
      }

      debt = await CongNoTraGop.findOne({
        where: { ma_hop_dong: period.ma_hop_dong },
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!debt) {
        return { status: 409, message: 'Khong tim thay cong no tra gop' };
      }

      const totalPrincipal = Number(debt.tong_goc_phai_tra);
      const paidPrincipal = Number(debt.tong_goc_da_tra);
      const paidInterest = Number(debt.tong_lai_da_tra);
      const remainingPrincipal = Number(debt.du_no_goc);

      if (
        [totalPrincipal, paidPrincipal, paidInterest, remainingPrincipal].some(
          (n) => !Number.isFinite(n) || n < 0
        ) ||
        paidPrincipal + principal > totalPrincipal + 0.001 ||
        Math.abs(remainingPrincipal - (totalPrincipal - paidPrincipal)) > 0.01
      ) {
        return { status: 409, message: 'Du lieu cong no khong hop le' };
      }

      debt.tong_goc_da_tra = paidPrincipal + principal;
      debt.tong_lai_da_tra = paidInterest + interest;
      debt.du_no_goc = totalPrincipal - Number(debt.tong_goc_da_tra);
    }

    if (trang_thai === 'thanh_cong' && payment.loai_thanh_toan === 'thanh_toan_mot_lan') {
      if (!order || order.hinh_thuc_thanh_toan !== 'mot_lan' || ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
        return { status: 409, message: 'Don hang thanh toan mot lan khong hop le' };
      }

      const total = Number(order.tong_tien);
      let depositPaid = 0;

      if (!Number.isSafeInteger(total) || total <= 0) {
        return { status: 409, message: 'Tong tien don hang khong hop le' };
      }

      if (order.ma_dat_coc) {
        const deposit = await DatCoc.findByPk(order.ma_dat_coc, { transaction });
        if (
          !deposit ||
          String(deposit.ma_tai_khoan) !== String(order.ma_tai_khoan) ||
          String(deposit.ma_xe_cu_the) !== String(order.ma_xe_cu_the)
        ) {
          return { status: 409, message: 'Phieu coc khong khop don hang' };
        }

        if (deposit.trang_thai === 'da_thanh_toan') {
          const deposits = await ThanhToan.findAll({
            where: {
              ma_dat_coc: order.ma_dat_coc,
              loai_thanh_toan: 'dat_coc',
              trang_thai: 'thanh_cong'
            },
            transaction
          });

          if (deposits.length !== 1 || Number(deposits[0].so_tien) !== Number(deposit.so_tien_coc)) {
            return { status: 409, message: 'Tien coc chua doi soat hop le' };
          }
          depositPaid = Number(deposit.so_tien_coc);
        }
      }

      const expected = total - depositPaid;
      const activePayments = await ThanhToan.findAll({
        where: {
          ma_don_hang: order.ma_don_hang,
          loai_thanh_toan: 'thanh_toan_mot_lan',
          trang_thai: { [Op.in]: ['cho_thanh_toan', 'thanh_cong'] }
        },
        transaction
      });

      if (
        !Number.isSafeInteger(expected) ||
        expected <= 0 ||
        Number(payment.so_tien) !== expected ||
        activePayments.length !== 1 ||
        Number(activePayments[0].ma_thanh_toan) !== paymentId
      ) {
        return { status: 409, message: 'Giao dich thanh toan mot lan trung hoac sai so tien' };
      }
    }

    if (trang_thai === 'thanh_cong' && payment.loai_thanh_toan === 'tra_truoc_tra_gop') {
      if (!order || order.hinh_thuc_thanh_toan !== 'tra_gop' || ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
        return { status: 409, message: 'Don hang tra truoc khong hop le' };
      }

      const ratio = Number(order.ty_le_tra_truoc);
      const total = Number(order.tong_tien);

      if (!Number.isInteger(ratio) || ratio < 10 || ratio > 50 || !Number.isSafeInteger(total) || total <= 0) {
        return { status: 409, message: 'Gia xe hoac ty le tra truoc khong hop le' };
      }

      let depositPaid = 0;
      if (order.ma_dat_coc) {
        const deposit = await DatCoc.findByPk(order.ma_dat_coc, { transaction });
        if (
          deposit &&
          String(deposit.ma_tai_khoan) === String(order.ma_tai_khoan) &&
          deposit.trang_thai === 'da_thanh_toan'
        ) {
          const deposits = await ThanhToan.findAll({
            where: {
              ma_dat_coc: order.ma_dat_coc,
              loai_thanh_toan: 'dat_coc',
              trang_thai: 'thanh_cong'
            },
            transaction
          });
          if (deposits.length === 1 && Number(deposits[0].so_tien) === Number(deposit.so_tien_coc)) {
            depositPaid = Number(deposits[0].so_tien);
          }
        }
      }

      const expected = Math.round((total * ratio) / 100);
      const remaining = expected - depositPaid;
      const payments = await ThanhToan.findAll({
        where: {
          ma_don_hang: order.ma_don_hang,
          loai_thanh_toan: 'tra_truoc_tra_gop',
          trang_thai: { [Op.in]: ['cho_thanh_toan', 'thanh_cong'] }
        },
        transaction
      });

      if (
        payments.length !== 1 ||
        Number(payments[0].ma_thanh_toan) !== paymentId ||
        Number(payment.so_tien) !== remaining ||
        remaining <= 0
      ) {
        return { status: 409, message: 'Giao dich tra truoc trung hoac sai so tien' };
      }
    }

    let depositToUpdate = null;
    if (trang_thai === 'thanh_cong' && payment.loai_thanh_toan === 'dat_coc') {
      if (!payment.ma_dat_coc) {
        return { status: 409, message: 'Giao dich dat coc thieu ma_dat_coc' };
      }
      depositToUpdate = await DatCoc.findByPk(payment.ma_dat_coc, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!depositToUpdate || ['da_huy', 'da_hoan_coc'].includes(depositToUpdate.trang_thai)) {
        return { status: 409, message: 'Phieu dat coc khong con hieu luc' };
      }
      if (Number(payment.so_tien) !== Number(depositToUpdate.so_tien_coc)) {
        return { status: 409, message: 'So tien giao dich khong khop tien coc' };
      }
      depositToUpdate.trang_thai = 'da_thanh_toan';
    }

    payment.trang_thai = trang_thai;
    if (trang_thai === 'thanh_cong') {
      payment.ngay_thanh_toan = new Date();
    }
    if (ma_giao_dich !== undefined) {
      payment.ma_giao_dich = ma_giao_dich;
    }
    if (autoReconcile && payment.phuong_thuc !== 'cong_thanh_toan') {
      payment.phuong_thuc = 'cong_thanh_toan';
    }

    await payment.save({ transaction });
    if (depositToUpdate) {
      await depositToUpdate.save({ transaction });
    }
    if (debt) {
      await debt.save({ transaction });
    }

    return {
      status: 200,
      data: payment.toJSON(),
      order,
      deposit: depositToUpdate,
      orderOwnerId: order ? order.ma_tai_khoan : (depositToUpdate ? depositToUpdate.ma_tai_khoan : null)
    };
  });

  if (result.status !== 200 || result.alreadyProcessed) {
    return result;
  }

  if (trang_thai === 'thanh_cong' && result.orderOwnerId) {
    try {
      const customer = await TaiKhoan.findByPk(result.orderOwnerId);
      if (customer) {
        const p = result.data;
        const recipientEmail = await resolveTransactionEmail({
          payment: p,
          order: result.order,
          deposit: result.deposit,
          account: customer
        });
        const refLabel = p.ma_don_hang ? `Đơn #DH-${p.ma_don_hang}` : `Phiếu cọc #DC-${p.ma_dat_coc}`;
        const sourceLabel = autoReconcile ? ' (Đối soát tự động qua Cổng thanh toán)' : '';
        await ThongBao.create({
          ma_tai_khoan: customer.ma_tai_khoan,
          tieu_de: `Xác nhận thanh toán #TT-${p.ma_thanh_toan} thành công${sourceLabel}`,
          noi_dung: `Đã ghi nhận thanh toán ${Number(p.so_tien).toLocaleString('vi-VN')} ₫ cho ${refLabel}.`
        });
        await sendOrderEmail({
          to: recipientEmail || customer.email,
          userId: customer.ma_tai_khoan,
          customerName: customer.ho_ten,
          subject: `Biên lai xác nhận thanh toán #TT-${p.ma_thanh_toan}`,
          title: 'Xác nhận thanh toán thành công',
          badge: autoReconcile ? 'ĐỐI SOÁT TỰ ĐỘNG THÀNH CÔNG' : 'ĐÃ XÁC NHẬN THANH TOÁN',
          intro: `Giao dịch thanh toán cho ${refLabel} của quý khách đã được đối soát thành công${sourceLabel}.`,
          summaryRows: [
            { label: 'Mã thanh toán', value: `#TT-${p.ma_thanh_toan}` },
            { label: 'Đối tượng', value: refLabel },
            { label: 'Mã giao dịch ngân hàng/cổng', value: p.ma_giao_dich || 'Đã đối soát tại showroom' },
            { label: 'Số tiền đã nhận', value: `${Number(p.so_tien).toLocaleString('vi-VN')} ₫`, highlight: true }
          ],
          nextSteps: [
            'Quý khách có thể theo dõi trạng thái xử lý và lịch sử giao dịch ngay trên tài khoản MotoVN.'
          ]
        });
      }
    } catch (mailErr) {
      console.error('Payment approval email error:', mailErr.message);
    }
  }

  return result;
}

module.exports = {
  reconcilePayment
};
