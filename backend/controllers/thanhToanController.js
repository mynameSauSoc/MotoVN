const { Op } = require('sequelize');
const { ThanhToan, DonHang, LichTraGop, CongNoTraGop, HopDongTraGop } = require('../models');
const { sendOrderEmail, normalizeRecipientEmail, resolveTransactionEmail } = require('../services/emailService');

const getUser = req => req.account || {};

const isAdmin = req => req.roleName === 'admin';

const userId = req => {
  const u = getUser(req);
  return u.ma_tai_khoan ?? null;
};

const getAll = async (req, res) => {
  try {
    const { ma_don_hang, ma_dat_coc, trang_thai, loai_thanh_toan } = req.query;
    const { DatCoc } = require('../models');
    const where = {};

    if (ma_don_hang) where.ma_don_hang = ma_don_hang;
    if (ma_dat_coc) where.ma_dat_coc = ma_dat_coc;
    if (trang_thai) where.trang_thai = trang_thai;
    if (loai_thanh_toan) where.loai_thanh_toan = loai_thanh_toan;

    if (!isAdmin(req)) {
      const id = userId(req);
      if (!id) return res.status(401).json({ success: false, message: 'Khong xac dinh duoc tai khoan' });

      const [orders, deposits] = await Promise.all([
        DonHang.findAll({ where: { ma_tai_khoan: id }, attributes: ['ma_don_hang'] }),
        DatCoc.findAll({ where: { ma_tai_khoan: id }, attributes: ['ma_dat_coc'] })
      ]);

      const orderIds = orders.map(o => o.ma_don_hang);
      const depositIds = deposits.map(d => d.ma_dat_coc);

      if (ma_don_hang && !orderIds.some(oid => String(oid) === String(ma_don_hang))) {
        return res.status(403).json({ success: false, message: 'Khong co quyen xem don hang nay' });
      }
      if (ma_dat_coc && !depositIds.some(did => String(did) === String(ma_dat_coc))) {
        return res.status(403).json({ success: false, message: 'Khong co quyen xem phieu dat coc nay' });
      }

      if (!ma_don_hang && !ma_dat_coc) {
        const orConditions = [];
        if (orderIds.length > 0) orConditions.push({ ma_don_hang: { [Op.in]: orderIds } });
        if (depositIds.length > 0) orConditions.push({ ma_dat_coc: { [Op.in]: depositIds } });
        if (orConditions.length === 0) {
          return res.json({ success: true, total: 0, data: [] });
        }
        where[Op.or] = orConditions;
      }
    }

    const data = await ThanhToan.findAll({
      where,
      order: [['ma_thanh_toan', 'DESC']]
    });

    return res.json({ success: true, total: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const { DatCoc } = require('../models');
    const data = await ThanhToan.findByPk(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: 'Khong tim thay thanh toan' });

    if (!isAdmin(req)) {
      let owned = false;
      if (data.ma_don_hang) {
        const order = await DonHang.findByPk(data.ma_don_hang);
        owned = Boolean(order && String(order.ma_tai_khoan) === String(userId(req)));
      } else if (data.ma_dat_coc) {
        const deposit = await DatCoc.findByPk(data.ma_dat_coc);
        owned = Boolean(deposit && String(deposit.ma_tai_khoan) === String(userId(req)));
      }

      if (!owned) {
        return res.status(403).json({ success: false, message: 'Khong co quyen truy cap' });
      }
    }

    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getSummary = async (req, res) => {
  try {
    const order = await DonHang.findByPk(req.params.ma_don_hang);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay don hang'
      });
    }

    if (!isAdmin(req) &&
        String(order.ma_tai_khoan) !== String(userId(req))) {
      return res.status(403).json({
        success: false,
        message: 'Khong co quyen truy cap'
      });
    }

    const payments = await ThanhToan.findAll({
      where: {
        ma_don_hang: order.ma_don_hang,
        trang_thai: 'thanh_cong'
      }
    });

    const money = value => {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) {
        throw new Error('Du lieu tien khong hop le');
      }
      return Math.round(n * 100);
    };

    const toVnd = cents => cents / 100;

    const sumMoney = (rows, field) =>
      rows.reduce((sum, row) => sum + money(row[field]), 0);

    // SUMMARY_DEPOSIT_V1
    const { DatCoc } = require('../models');

    let tienCocDaThu = 0;

    if (order.ma_dat_coc) {
      const deposit = await DatCoc.findByPk(order.ma_dat_coc);

      if (!deposit ||
          String(deposit.ma_tai_khoan) !==
            String(order.ma_tai_khoan) ||
          String(deposit.ma_xe_cu_the) !==
            String(order.ma_xe_cu_the)) {
        return res.status(409).json({
          success: false,
          message: 'Phieu coc khong khop don hang'
        });
      }

      if (deposit.trang_thai === 'da_thanh_toan') {
        const depositPayments = await ThanhToan.findAll({
          where: {
            ma_dat_coc: order.ma_dat_coc,
            loai_thanh_toan: 'dat_coc',
            trang_thai: 'thanh_cong'
          }
        });

        if (depositPayments.length !== 1 ||
            money(depositPayments[0].so_tien) !==
              money(deposit.so_tien_coc)) {
          return res.status(409).json({
            success: false,
            message: 'Tien coc chua duoc doi soat'
          });
        }

        tienCocDaThu = money(deposit.so_tien_coc);
      }
    }

    // SUMMARY_DEPOSIT_NO_DOUBLE_COUNT_V1
    // Tien coc duoc doi soat rieng, khong cong lai trong payments.
    const paymentsKhongGomCoc = payments.filter(
      payment => payment.loai_thanh_toan !== 'dat_coc'
    );

    const daThanhToan =
      sumMoney(paymentsKhongGomCoc, 'so_tien') + tienCocDaThu;
    const giaDonHang = money(order.tong_tien);

    const lichTraGop = await LichTraGop.findAll({
      where: { ma_don_hang: order.ma_don_hang },
      order: [['so_ky', 'ASC']]
    });

    let tongLai = 0;
    let tongNghiaVu = giaDonHang;
    let traTruoc = 0;
    let duNoGocBanDau = 0;
    let thongBao = null;

    if (order.hinh_thuc_thanh_toan === 'tra_gop') {
      const { HopDongTraGop } = require('../models');

      const contract = await HopDongTraGop.findOne({
        where: { ma_don_hang: order.ma_don_hang }
      });

      if (!contract || lichTraGop.length === 0) {
        return res.status(409).json({
          success: false,
          message: 'Don hang tra gop chua co du hop dong va lich tra gop'
        });
      }

      if (lichTraGop.length !== Number(contract.tong_so_ky)) {
        return res.status(409).json({
          success: false,
          message: 'So ky trong lich khong khop hop dong'
        });
      }

      traTruoc = money(contract.so_tien_tra_truoc);
      duNoGocBanDau = money(contract.so_tien_con_lai);
      tongLai = sumMoney(lichTraGop, 'tien_lai');

      const tongGocLich = sumMoney(lichTraGop, 'tien_goc');
      const tongKy = sumMoney(lichTraGop, 'so_tien_phai_tra');

      if (tongGocLich !== duNoGocBanDau ||
          tongKy !== tongGocLich + tongLai ||
          traTruoc + duNoGocBanDau !== giaDonHang) {
        return res.status(409).json({
          success: false,
          message: 'Du lieu hop dong va lich tra gop khong khop'
        });
      }

      tongNghiaVu = traTruoc + tongKy;

      thongBao =
        'Da tinh tien coc hop le va cac giao dich thanh cong ' +
        'lien ket voi don hang.';
    }

    const conLaiThucTe = tongNghiaVu - daThanhToan;

    return res.json({
      success: true,
      data: {
        ma_don_hang: order.ma_don_hang,
        hinh_thuc_thanh_toan: order.hinh_thuc_thanh_toan,
        tong_tien: toVnd(giaDonHang),
        tong_tien_lai: toVnd(tongLai),
        tong_nghia_vu_thanh_toan: toVnd(tongNghiaVu),
        so_tien_tra_truoc_theo_hop_dong: toVnd(traTruoc),
        du_no_goc_ban_dau: toVnd(duNoGocBanDau),
        tien_coc_da_thu: toVnd(tienCocDaThu),
        da_thanh_toan: toVnd(daThanhToan),
        con_lai: toVnd(Math.max(0, conLaiThucTe)),
        thanh_toan_vuot: toVnd(Math.max(0, -conLaiThucTe)),
        lich_tra_gop: lichTraGop,
        ghi_chu_doi_soat: thongBao
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Khong the tong hop thanh toan'
    });
  }
};
const create = async (req, res) => {
  const sequelize = DonHang.sequelize;
  let transaction;

  try {
    const { ma_don_hang, so_tien, phuong_thuc, email_nhan } = req.body || {};

    const orderId = Number(ma_don_hang);
    const amount = Number(so_tien);

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0 ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      !['chuyen_khoan', 'tien_mat', 'cong_thanh_toan'].includes(phuong_thuc)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Du lieu thanh toan khong hop le'
      });
    }

    let explicitEmailNhan = null;
    if (email_nhan !== undefined && email_nhan !== null && String(email_nhan).trim() !== '') {
      explicitEmailNhan = normalizeRecipientEmail(String(email_nhan));
      if (!explicitEmailNhan) {
        return res.status(400).json({ success: false, message: 'Email nhan thong bao khong hop le' });
      }
    }

    transaction = await sequelize.transaction();

    // Khoa don hang cho den khi transaction ket thuc.
    const order = await DonHang.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Don hang khong ton tai'
      });
    }

    if (
      !isAdmin(req) &&
      String(order.ma_tai_khoan) !== String(userId(req))
    ) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: 'Khong co quyen thanh toan don hang nay'
      });
    }

    if (order.trang_thai === 'da_huy') {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'Don hang da huy'
      });
    }

    if (order.trang_thai === 'hoan_thanh') {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'Don hang da hoan thanh, can doi soat thanh toan'
      });
    }

    if (order.hinh_thuc_thanh_toan !== 'mot_lan') {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'Don hang tra gop can xu ly rieng'
      });
    }

    // ONE_TIME_DEPOSIT_V1
    const { DatCoc } = require('../models');

    const total = Number(order.tong_tien);
    let depositPaid = 0;

    if (!Number.isSafeInteger(total) || total <= 0) {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'Tong tien don hang khong hop le'
      });
    }

    if (order.ma_dat_coc) {
      const deposit = await DatCoc.findByPk(order.ma_dat_coc, {
        transaction
      });

      if (!deposit ||
          String(deposit.ma_tai_khoan) !==
            String(order.ma_tai_khoan) ||
          String(deposit.ma_xe_cu_the) !==
            String(order.ma_xe_cu_the)) {
        await transaction.rollback();
        return res.status(409).json({
          success: false,
          message: 'Phieu coc khong khop don hang'
        });
      }

      if (deposit.trang_thai === 'da_thanh_toan') {
        const depositPayments = await ThanhToan.findAll({
          where: {
            ma_dat_coc: order.ma_dat_coc,
            loai_thanh_toan: 'dat_coc',
            trang_thai: 'thanh_cong'
          },
          transaction
        });

        if (depositPayments.length !== 1 ||
            !Number.isSafeInteger(Number(deposit.so_tien_coc)) ||
            Number(depositPayments[0].so_tien) !==
              Number(deposit.so_tien_coc)) {
          await transaction.rollback();
          return res.status(409).json({
            success: false,
            message: 'Tien coc chua duoc doi soat hop le'
          });
        }

        depositPaid = Number(deposit.so_tien_coc);
      }
    }

    const remaining = total - depositPaid;

    if (!Number.isSafeInteger(remaining) ||
        remaining <= 0 ||
        amount !== remaining) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'So tien thanh toan phai bang ' +
          remaining + ' VND sau khi tru coc hop le'
      });
    }

    // Kiem tra giao dich trung trong cung transaction.
    const existing = await ThanhToan.findOne({
      where: {
        ma_don_hang: order.ma_don_hang,
        loai_thanh_toan: 'thanh_toan_mot_lan',
        trang_thai: {
          [Op.in]: ['cho_thanh_toan', 'thanh_cong']
        }
      },
      transaction
    });

    if (existing) {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'Don hang da co giao dich thanh toan'
      });
    }

    // Chi tao giao dich CHO THANH TOAN.
    // Khong tu dong xac nhan da nhan tien.
    const payment = await ThanhToan.create({
      ma_don_hang: order.ma_don_hang,
      so_tien: amount,
      phuong_thuc,
      loai_thanh_toan: 'thanh_toan_mot_lan',
      trang_thai: 'cho_thanh_toan',
      email_nhan: explicitEmailNhan || normalizeRecipientEmail(order.email_nhan) || normalizeRecipientEmail(req.account?.email)
    }, { transaction });

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: 'Tao giao dich thanh toan thanh cong',
      data: payment
    });

  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    console.error('Create payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Loi tao giao dich thanh toan'
    });
  }
};


const updateStatus = async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({
      success: false,
      message: 'Chi admin duoc cap nhat thanh toan'
    });
  }

  const paymentId = Number(req.params.id);
  const { trang_thai, ma_giao_dich } = req.body || {};

  if (
    !Number.isSafeInteger(paymentId) ||
    paymentId <= 0 ||
    !['thanh_cong', 'that_bai'].includes(trang_thai)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Du lieu cap nhat khong hop le'
    });
  }

  if (
    ma_giao_dich !== undefined &&
    ma_giao_dich !== null &&
    (
      typeof ma_giao_dich !== 'string' ||
      ma_giao_dich.length > 150
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Ma giao dich khong hop le'
    });
  }

  try {
    const result = await ThanhToan.sequelize.transaction(
      async transaction => {

        // Doc ma don truoc, chua khoa thanh toan.
        const reference = await ThanhToan.findByPk(paymentId, {
          transaction
        });

        if (!reference) {
          return {
            status: 404,
            message: 'Khong tim thay thanh toan'
          };
        }

        // Thong nhat khoa don hang truoc.
        let order = null;

        if (reference.ma_don_hang) {
          order = await DonHang.findByPk(reference.ma_don_hang, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });

          if (!order || order.trang_thai === 'da_huy') {
            return {
              status: 409,
              message: 'Don hang khong hop le hoac da huy'
            };
          }
        }

        // Sau do moi khoa giao dich.
        const payment = await ThanhToan.findByPk(paymentId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (
          !payment ||
          payment.trang_thai !== 'cho_thanh_toan' ||
          String(payment.ma_don_hang ?? '') !==
            String(reference.ma_don_hang ?? '')
        ) {
          return {
            status: 409,
            message: 'Giao dich da thay doi hoac khong con cho thanh toan'
          };
        }

        let period = null;
        let contract = null;
        let debt = null;
        let principal = 0;
        let interest = 0;

        if (
          trang_thai === 'thanh_cong' &&
          payment.loai_thanh_toan === 'tra_gop'
        ) {
          if (!payment.ma_ky || !order) {
            return {
              status: 409,
              message: 'Giao dich tra gop thieu don hang hoac ky'
            };
          }

          // Khoa va kiem tra truoc khi payment.save()
          // kich hoat trigger MySQL.
          period = await LichTraGop.findByPk(payment.ma_ky, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });

          if (
            !period ||
            String(period.ma_don_hang) !==
              String(payment.ma_don_hang) ||
            period.trang_thai !== 'chua_thanh_toan'
          ) {
            return {
              status: 409,
              message: 'Ky tra gop khong hop le hoac da thanh toan'
            };
          }

          contract = await HopDongTraGop.findByPk(
            period.ma_hop_dong,
            {
              transaction,
              lock: transaction.LOCK.UPDATE
            }
          );

          if (
            !contract ||
            String(contract.ma_don_hang) !==
              String(payment.ma_don_hang) ||
            contract.trang_thai !== 'dang_hieu_luc'
          ) {
            return {
              status: 409,
              message: 'Hop dong tra gop khong con hieu luc'
            };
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
            amounts.some(n => !Number.isFinite(n) || n < 0) ||
            expectedTotal <= 0 ||
            Math.abs(expectedPrincipal + expectedInterest -
              expectedTotal) > 0.005 ||
            Math.abs(principal - expectedPrincipal) > 0.005 ||
            Math.abs(interest - expectedInterest) > 0.005 ||
            Math.abs(actualTotal - expectedTotal) > 0.005
          ) {
            return {
              status: 409,
              message: 'So tien khong khop lich tra gop'
            };
          }

          debt = await CongNoTraGop.findOne({
            where: { ma_hop_dong: period.ma_hop_dong },
            transaction,
            lock: transaction.LOCK.UPDATE
          });

          if (!debt) {
            return {
              status: 409,
              message: 'Khong tim thay cong no tra gop'
            };
          }

          const totalPrincipal = Number(debt.tong_goc_phai_tra);
          const paidPrincipal = Number(debt.tong_goc_da_tra);
          const paidInterest = Number(debt.tong_lai_da_tra);
          const remainingPrincipal = Number(debt.du_no_goc);

          if (
            [totalPrincipal, paidPrincipal, paidInterest,
              remainingPrincipal].some(
                n => !Number.isFinite(n) || n < 0
              ) ||
            paidPrincipal + principal > totalPrincipal + 0.001 ||
            Math.abs(
              remainingPrincipal -
              (totalPrincipal - paidPrincipal)
            ) > 0.01
          ) {
            return {
              status: 409,
              message: 'Du lieu cong no khong hop le'
            };
          }

          debt.tong_goc_da_tra = paidPrincipal + principal;
          debt.tong_lai_da_tra = paidInterest + interest;
          debt.du_no_goc = totalPrincipal -
            Number(debt.tong_goc_da_tra);
        }

        // ONE_TIME_CONFIRM_V1
        if (
          trang_thai === 'thanh_cong' &&
          payment.loai_thanh_toan === 'thanh_toan_mot_lan'
        ) {
          const { DatCoc } = require('../models');

          if (!order ||
              order.hinh_thuc_thanh_toan !== 'mot_lan' ||
              ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
            return {
              status: 409,
              message: 'Don hang thanh toan mot lan khong hop le'
            };
          }

          const total = Number(order.tong_tien);
          let depositPaid = 0;

          if (!Number.isSafeInteger(total) || total <= 0) {
            return {
              status: 409,
              message: 'Tong tien don hang khong hop le'
            };
          }

          if (order.ma_dat_coc) {
            const deposit = await DatCoc.findByPk(
              order.ma_dat_coc,
              { transaction }
            );

            if (!deposit ||
                String(deposit.ma_tai_khoan) !==
                  String(order.ma_tai_khoan) ||
                String(deposit.ma_xe_cu_the) !==
                  String(order.ma_xe_cu_the)) {
              return {
                status: 409,
                message: 'Phieu coc khong khop don hang'
              };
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

              if (deposits.length !== 1 ||
                  Number(deposits[0].so_tien) !==
                    Number(deposit.so_tien_coc)) {
                return {
                  status: 409,
                  message: 'Tien coc chua doi soat hop le'
                };
              }

              depositPaid = Number(deposit.so_tien_coc);
            }
          }

          const expected = total - depositPaid;

          const activePayments = await ThanhToan.findAll({
            where: {
              ma_don_hang: order.ma_don_hang,
              loai_thanh_toan: 'thanh_toan_mot_lan',
              trang_thai: {
                [Op.in]: ['cho_thanh_toan', 'thanh_cong']
              }
            },
            transaction
          });

          if (!Number.isSafeInteger(expected) ||
              expected <= 0 ||
              Number(payment.so_tien) !== expected ||
              activePayments.length !== 1 ||
              Number(activePayments[0].ma_thanh_toan) !== paymentId) {
            return {
              status: 409,
              message: 'Giao dich thanh toan mot lan trung hoac sai so tien'
            };
          }
        }
        // DOWN_PAYMENT_CONFIRM_GUARD_V1
        if (
          trang_thai === 'thanh_cong' &&
          payment.loai_thanh_toan === 'tra_truoc_tra_gop'
        ) {
          if (!order ||
              order.hinh_thuc_thanh_toan !== 'tra_gop' ||
              ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
            return {
              status: 409,
              message: 'Don hang tra truoc khong hop le'
            };
          }

          const ratio = Number(order.ty_le_tra_truoc);
          const total = Number(order.tong_tien);

          if (!Number.isInteger(ratio) ||
              ratio < 10 || ratio > 50 ||
              !Number.isSafeInteger(total) || total <= 0) {
            return {
              status: 409,
              message: 'Gia xe hoac ty le tra truoc khong hop le'
            };
          }

          let depositPaid = 0;

          if (order.ma_dat_coc) {
            const { DatCoc } = require('../models');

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

          const expected = Math.round(total * ratio / 100);
          const remaining = expected - depositPaid;

          const payments = await ThanhToan.findAll({
            where: {
              ma_don_hang: order.ma_don_hang,
              loai_thanh_toan: 'tra_truoc_tra_gop',
              trang_thai: {
                [Op.in]: ['cho_thanh_toan', 'thanh_cong']
              }
            },
            transaction
          });

          if (payments.length !== 1 ||
              Number(payments[0].ma_thanh_toan) !== paymentId ||
              Number(payment.so_tien) !== remaining ||
              remaining <= 0) {
            return {
              status: 409,
              message: 'Giao dich tra truoc trung hoac sai so tien'
            };
          }
        }
        // DEPOSIT_CONFIRM_V1
        let depositToUpdate = null;
        if (
          trang_thai === 'thanh_cong' &&
          payment.loai_thanh_toan === 'dat_coc'
        ) {
          const { DatCoc } = require('../models');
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

        // Trigger MySQL tu cap nhat lich_tra_gop.
        payment.trang_thai = trang_thai;

        if (trang_thai === 'thanh_cong') {
          payment.ngay_thanh_toan = new Date();
        }

        if (ma_giao_dich !== undefined) {
          payment.ma_giao_dich = ma_giao_dich;
        }

        await payment.save({ transaction });

        if (depositToUpdate) {
          await depositToUpdate.save({ transaction });
        }

        // Chi cap nhat cong no, khong period.save().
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
      }
    );

    if (result.status !== 200) {
      return res.status(result.status).json({
        success: false,
        message: result.message
      });
    }

    if (trang_thai === 'thanh_cong' && result.orderOwnerId) {
      try {
        const { TaiKhoan, ThongBao } = require('../models');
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
          await ThongBao.create({
            ma_tai_khoan: customer.ma_tai_khoan,
            tieu_de: `Xác nhận thanh toán #TT-${p.ma_thanh_toan} thành công`,
            noi_dung: `Đã ghi nhận thanh toán ${Number(p.so_tien).toLocaleString('vi-VN')} ₫ cho ${refLabel}.`
          });
          await sendOrderEmail({
            to: recipientEmail || customer.email,
            userId: customer.ma_tai_khoan,
            customerName: customer.ho_ten,
            subject: `Biên lai xác nhận thanh toán #TT-${p.ma_thanh_toan}`,
            title: 'Xác nhận thanh toán thành công',
            badge: 'ĐÃ XÁC NHẬN THANH TOÁN',
            intro: `Giao dịch thanh toán cho ${refLabel} của quý khách đã được đối soát thành công.`,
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

    return res.json({
      success: true,
      message: 'Cap nhat thanh toan thanh cong',
      data: result.data
    });

  } catch (error) {
    console.error('Update payment status error:', error);

    const dbError = error.parent || error.original;

    if (dbError?.sqlState === '45000') {
      return res.status(409).json({
        success: false,
        message: dbError.sqlMessage ||
          'Thanh toan vi pham quy tac du lieu'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Loi cap nhat trang thai thanh toan'
    });
  }
};

const createDownPayment = async (req, res) => {
  const orderId = Number(req.body?.ma_don_hang);
  const method = req.body?.phuong_thuc;
  const rawEmailNhan = req.body?.email_nhan;

  if (!Number.isSafeInteger(orderId) || orderId <= 0 ||
      !['chuyen_khoan', 'tien_mat', 'cong_thanh_toan'].includes(method)) {
    return res.status(400).json({
      success: false,
      message: 'Du lieu thanh toan tra truoc khong hop le'
    });
  }

  let explicitEmailNhan = null;
  if (rawEmailNhan !== undefined && rawEmailNhan !== null && String(rawEmailNhan).trim() !== '') {
    explicitEmailNhan = normalizeRecipientEmail(String(rawEmailNhan));
    if (!explicitEmailNhan) {
      return res.status(400).json({ success: false, message: 'Email nhan thong bao khong hop le' });
    }
  }

  try {
    const result = await DonHang.sequelize.transaction(async transaction => {
      const order = await DonHang.findByPk(orderId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!order) {
        return { status: 404, message: 'Khong tim thay don hang' };
      }

      if (!isAdmin(req) &&
          String(order.ma_tai_khoan) !== String(userId(req))) {
        return { status: 403, message: 'Khong co quyen' };
      }

      if (order.hinh_thuc_thanh_toan !== 'tra_gop' ||
          ['da_huy', 'hoan_thanh'].includes(order.trang_thai)) {
        return { status: 409, message: 'Don hang khong hop le' };
      }

      const ratio = Number(order.ty_le_tra_truoc);
      const total = Number(order.tong_tien);

      if (!Number.isInteger(ratio) || ratio < 10 || ratio > 50 ||
          !Number.isSafeInteger(total) || total <= 0) {
        return { status: 409, message: 'Ty le hoac gia xe khong hop le' };
      }

      const expected = Math.round(total * ratio / 100);

      let depositPaid = 0;

      if (order.ma_dat_coc) {
        const { DatCoc } = require('../models');

        const deposit = await DatCoc.findByPk(order.ma_dat_coc, {
          transaction
        });

        if (deposit &&
            String(deposit.ma_tai_khoan) === String(order.ma_tai_khoan) &&
            deposit.trang_thai === 'da_thanh_toan') {

          const depositPayments = await ThanhToan.findAll({
            where: {
              ma_dat_coc: order.ma_dat_coc,
              loai_thanh_toan: 'dat_coc',
              trang_thai: 'thanh_cong'
            },
            transaction
          });

          const paid = depositPayments.reduce(
            (sum, p) => sum + Number(p.so_tien), 0
          );

          if (depositPayments.length === 1 &&
              paid === Number(deposit.so_tien_coc)) {
            depositPaid = paid;
          }
        }
      }

      const existing = await ThanhToan.findAll({
        where: {
          ma_don_hang: orderId,
          loai_thanh_toan: 'tra_truoc_tra_gop',
          trang_thai: {
            [Op.in]: ['cho_thanh_toan', 'thanh_cong']
          }
        },
        transaction
      });

      if (existing.length > 0) {
        return {
          status: 409,
          message: 'Don hang da co giao dich tra truoc'
        };
      }

      const remaining = expected - depositPaid;

      if (!Number.isSafeInteger(remaining) || remaining < 0) {
        return {
          status: 409,
          message: 'So tien tra truoc khong hop le'
        };
      }

      if (remaining === 0) {
        return {
          status: 200,
          message: 'Tien coc hop le da du so tien tra truoc',
          data: {
            ma_don_hang: orderId,
            tien_tra_truoc: expected,
            tien_coc_da_thu: depositPaid,
            can_dong_them: 0
          }
        };
      }

      const payment = await ThanhToan.create({
        ma_don_hang: orderId,
        loai_thanh_toan: 'tra_truoc_tra_gop',
        so_tien: remaining,
        phuong_thuc: method,
        trang_thai: 'cho_thanh_toan',
        email_nhan: explicitEmailNhan || normalizeRecipientEmail(order.email_nhan) || normalizeRecipientEmail(req.account?.email)
      }, { transaction });

      return {
        status: 201,
        data: {
          payment,
          tien_tra_truoc: expected,
          tien_coc_da_thu: depositPaid,
          can_dong_them: remaining
        }
      };
    });

    return res.status(result.status).json({
      success: result.status < 400,
      message: result.message || 'Tao giao dich tra truoc thanh cong',
      data: result.data
    });
  } catch (error) {
    console.error('Create down payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Loi tao giao dich tra truoc'
    });
  }
};

const createDepositPayment = async (req, res) => {
  const depositId = Number(req.body?.ma_dat_coc);
  const method = req.body?.phuong_thuc;
  const rawEmailNhan = req.body?.email_nhan;

  if (!Number.isSafeInteger(depositId) || depositId <= 0 ||
      !['chuyen_khoan', 'tien_mat', 'cong_thanh_toan'].includes(method)) {
    return res.status(400).json({
      success: false,
      message: 'Du lieu thanh toan dat coc khong hop le'
    });
  }

  let explicitEmailNhan = null;
  if (rawEmailNhan !== undefined && rawEmailNhan !== null && String(rawEmailNhan).trim() !== '') {
    explicitEmailNhan = normalizeRecipientEmail(String(rawEmailNhan));
    if (!explicitEmailNhan) {
      return res.status(400).json({ success: false, message: 'Email nhan thong bao khong hop le' });
    }
  }

  try {
    const { DatCoc } = require('../models');
    const result = await DonHang.sequelize.transaction(async transaction => {
      const deposit = await DatCoc.findByPk(depositId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!deposit) {
        return { status: 404, message: 'Khong tim thay phieu dat coc' };
      }

      if (!isAdmin(req) && String(deposit.ma_tai_khoan) !== String(userId(req))) {
        return { status: 403, message: 'Khong co quyen thanh toan phieu coc nay' };
      }

      if (!['cho_xac_nhan', 'da_xac_nhan'].includes(deposit.trang_thai)) {
        return { status: 409, message: 'Phieu dat coc khong o trang thai cho thanh toan' };
      }

      const existing = await ThanhToan.findOne({
        where: {
          ma_dat_coc: depositId,
          loai_thanh_toan: 'dat_coc',
          trang_thai: { [Op.in]: ['cho_thanh_toan', 'thanh_cong'] }
        },
        transaction
      });

      if (existing) {
        return { status: 409, message: 'Phieu coc da co giao dich thanh toan' };
      }

      const payment = await ThanhToan.create({
        ma_dat_coc: depositId,
        so_tien: deposit.so_tien_coc,
        loai_thanh_toan: 'dat_coc',
        phuong_thuc: method,
        trang_thai: 'cho_thanh_toan',
        email_nhan: explicitEmailNhan || normalizeRecipientEmail(deposit.email_nhan) || normalizeRecipientEmail(req.account?.email)
      }, { transaction });

      return { status: 201, data: payment };
    });

    return res.status(result.status).json({
      success: result.status < 400,
      message: result.message || 'Tao giao dich thanh toan coc thanh cong',
      data: result.data
    });
  } catch (error) {
    console.error('Create deposit payment error:', error);
    return res.status(500).json({ success: false, message: 'Loi tao giao dich dat coc' });
  }
};

const checkoutCart = async (req, res) => {
  if (req.roleName !== 'khach_hang') {
    return res.status(403).json({
      success: false,
      message: 'Chi tai khoan khach hang moi duoc chot don tu gio hang'
    });
  }

  const {
    items,
    phuong_thuc,
    dia_chi_nhan_xe,
    ghi_chu,
    email_nhan,
    ma_voucher
  } = req.body || {};

  if (!Array.isArray(items) || items.length === 0 || items.length > 10) {
    return res.status(400).json({
      success: false,
      message: 'Gio hang phai co tu 1 den 10 xe de thanh toan'
    });
  }

  if (!['chuyen_khoan', 'tien_mat', 'cong_thanh_toan'].includes(phuong_thuc)) {
    return res.status(400).json({
      success: false,
      message: 'Phuong thuc thanh toan khong hop le'
    });
  }

  const recipientEmail = (email_nhan && typeof email_nhan === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email_nhan.trim()))
    ? email_nhan.trim().toLowerCase()
    : req.account.email;

  const addressText = dia_chi_nhan_xe ? String(dia_chi_nhan_xe).trim().slice(0, 255) : (req.account.dia_chi || null);
  const noteText = ghi_chu ? String(ghi_chu).trim().slice(0, 1000) : null;

  try {
    const { Transaction } = require('sequelize');
    const { XeMay, XeCuThe, CuaHang, DatCoc, ThongBao, KhuyenMai } = require('../models');
    const { sendOrderEmail } = require('../services/emailService');
    const { normalizeVoucherCode, validateVoucherForItems } = require('../services/khuyenMaiService');
    const { computeDepositDeadline } = require('../services/depositExpiryService');

    const voucherCode = ma_voucher ? normalizeVoucherCode(ma_voucher) : '';
    const defaultHoldDeadline = await computeDepositDeadline();

    const createdResult = await DonHang.sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
      async (transaction) => {
        const usedUnitIds = [];
        const prepared = [];

        for (let idx = 0; idx < items.length; idx++) {
          const raw = items[idx] || {};
          const maXe = Number(raw.ma_xe);
          const maCuaHang = Number(raw.ma_cua_hang);
          const mode = ['dat_coc', 'mot_lan', 'tra_gop'].includes(raw.mode) ? raw.mode : 'dat_coc';

          if (!Number.isSafeInteger(maXe) || maXe <= 0 || !Number.isSafeInteger(maCuaHang) || maCuaHang <= 0) {
            const err = new Error(`San pham thu ${idx + 1} thieu thong tin mau xe hoac cua hang`);
            err.status = 400;
            throw err;
          }

          const [xe, cuaHang] = await Promise.all([
            XeMay.findByPk(maXe, { transaction }),
            CuaHang.findByPk(maCuaHang, { transaction })
          ]);

          if (!xe || xe.trang_thai !== 'dang_ban') {
            const err = new Error(`Mau xe #${maXe} khong ton tai hoac da ngung ban`);
            err.status = 404;
            throw err;
          }

          if (!cuaHang || cuaHang.trang_thai !== 'hoat_dong') {
            const err = new Error(`Cua hang #${maCuaHang} khong con hoat dong`);
            err.status = 409;
            throw err;
          }

          const unitWhere = {
            ma_xe: maXe,
            ma_cua_hang: maCuaHang,
            trang_thai: 'con_ban'
          };
          if (usedUnitIds.length > 0) {
            unitWhere.ma_xe_cu_the = { [Op.notIn]: usedUnitIds };
          }

          const unit = await XeCuThe.findOne({
            where: unitWhere,
            order: [['ma_xe_cu_the', 'ASC']],
            transaction,
            lock: transaction.LOCK.UPDATE
          });

          if (!unit) {
            const err = new Error(`"${xe.ten_phien_ban}" tai ${cuaHang.ten_cua_hang} da het xe san giao`);
            err.status = 409;
            throw err;
          }

          usedUnitIds.push(Number(unit.ma_xe_cu_the));
          const gia = Number(xe.gia_niem_yet);

          if (!Number.isSafeInteger(gia) || gia <= 0) {
            const err = new Error(`Gia xe "${xe.ten_phien_ban}" khong hop le`);
            err.status = 409;
            throw err;
          }

          let tyLe = null;
          let soKy = null;
          if (mode === 'tra_gop') {
            tyLe = Number(raw.ty_le_tra_truoc);
            soKy = Number(raw.tong_so_ky);
            if (!Number.isInteger(tyLe) || tyLe < 10 || tyLe > 50 || !Number.isInteger(soKy) || soKy < 1 || soKy > 120) {
              const err = new Error('Ty le tra truoc (10-50%) hoac ky han tra gop (1-120 thang) khong hop le');
              err.status = 400;
              throw err;
            }
          }

          prepared.push({ xe, cuaHang, unit, gia, gia_niem_yet: gia, mode, tyLe, soKy });
        }

        let voucher = null;
        let voucherResult = null;
        if (voucherCode) {
          voucher = await KhuyenMai.findOne({
            where: { ma_voucher: voucherCode },
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          voucherResult = validateVoucherForItems(voucher, prepared);
        }

        const outcomes = [];
        for (let idx = 0; idx < prepared.length; idx++) {
          const { xe, cuaHang, unit, gia, mode, tyLe, soKy } = prepared[idx];
          const itemDiscount = voucherResult?.per_item_discounts?.[idx] || 0;
          const giaSauGiam = gia - itemDiscount;
          const maKhuyenMai = itemDiscount > 0 ? voucherResult.ma_khuyen_mai : null;
          const appliedCode = itemDiscount > 0 ? voucherResult.ma_voucher : null;

          if (mode === 'dat_coc') {
            const tienCoc = Math.round(gia * 0.10);
            const coc = await DatCoc.create({
              ma_tai_khoan: req.account.ma_tai_khoan,
              ma_xe: xe.ma_xe,
              ma_xe_cu_the: unit.ma_xe_cu_the,
              ma_cua_hang: cuaHang.ma_cua_hang,
              gia_xe_khi_coc: gia,
              so_tien_coc: tienCoc,
              trang_thai: 'cho_xac_nhan',
              ghi_chu: noteText,
              email_nhan: recipientEmail,
              han_giu_xe: defaultHoldDeadline
            }, { transaction });

            const pay = await ThanhToan.create({
              ma_dat_coc: coc.ma_dat_coc,
              so_tien: tienCoc,
              loai_thanh_toan: 'dat_coc',
              phuong_thuc,
              trang_thai: 'cho_thanh_toan',
              ghi_chu: noteText,
              email_nhan: recipientEmail
            }, { transaction });

            outcomes.push({
              mode,
              ref_code: `DC-${coc.ma_dat_coc}`,
              ma_dat_coc: coc.ma_dat_coc,
              ma_thanh_toan: pay.ma_thanh_toan,
              ten_xe: xe.ten_phien_ban,
              so_khung: unit.so_khung,
              cua_hang: `${cuaHang.ten_cua_hang} (${cuaHang.dia_chi})`,
              hinh_thuc_label: 'Đặt cọc giữ xe 10%',
              gia_niem_yet: gia,
              so_tien_giam: 0,
              so_tien_can_thanh_toan: tienCoc
            });
          } else if (mode === 'mot_lan') {
            const don = await DonHang.create({
              ma_tai_khoan: req.account.ma_tai_khoan,
              ma_xe: xe.ma_xe,
              ma_xe_cu_the: unit.ma_xe_cu_the,
              ma_cua_hang: cuaHang.ma_cua_hang,
              ma_dat_coc: null,
              ma_khuyen_mai: maKhuyenMai,
              ma_voucher: appliedCode,
              so_tien_giam: itemDiscount,
              so_luong: 1,
              don_gia: giaSauGiam,
              tong_tien: giaSauGiam,
              dia_chi_nhan_xe: addressText,
              email_nhan: recipientEmail,
              trang_thai: 'cho_xac_nhan',
              hinh_thuc_thanh_toan: 'mot_lan',
              tong_so_ky: null,
              ty_le_tra_truoc: null
            }, { transaction });

            const pay = await ThanhToan.create({
              ma_don_hang: don.ma_don_hang,
              so_tien: giaSauGiam,
              loai_thanh_toan: 'thanh_toan_mot_lan',
              phuong_thuc,
              trang_thai: 'cho_thanh_toan',
              ghi_chu: noteText,
              email_nhan: recipientEmail
            }, { transaction });

            outcomes.push({
              mode,
              ref_code: `DH-${don.ma_don_hang}`,
              ma_don_hang: don.ma_don_hang,
              ma_thanh_toan: pay.ma_thanh_toan,
              ten_xe: xe.ten_phien_ban,
              so_khung: unit.so_khung,
              cua_hang: `${cuaHang.ten_cua_hang} (${cuaHang.dia_chi})`,
              hinh_thuc_label: itemDiscount > 0 ? `Mua một lần (Voucher ${appliedCode})` : 'Mua một lần (Thanh toán toàn bộ)',
              gia_niem_yet: gia,
              so_tien_giam: itemDiscount,
              so_tien_can_thanh_toan: giaSauGiam
            });
          } else {
            const traTruoc = Math.round(giaSauGiam * tyLe / 100);
            const don = await DonHang.create({
              ma_tai_khoan: req.account.ma_tai_khoan,
              ma_xe: xe.ma_xe,
              ma_xe_cu_the: unit.ma_xe_cu_the,
              ma_cua_hang: cuaHang.ma_cua_hang,
              ma_dat_coc: null,
              ma_khuyen_mai: maKhuyenMai,
              ma_voucher: appliedCode,
              so_tien_giam: itemDiscount,
              so_luong: 1,
              don_gia: giaSauGiam,
              tong_tien: giaSauGiam,
              dia_chi_nhan_xe: addressText,
              email_nhan: recipientEmail,
              trang_thai: 'cho_xac_nhan',
              hinh_thuc_thanh_toan: 'tra_gop',
              tong_so_ky: soKy,
              ty_le_tra_truoc: tyLe
            }, { transaction });

            const pay = await ThanhToan.create({
              ma_don_hang: don.ma_don_hang,
              so_tien: traTruoc,
              loai_thanh_toan: 'tra_truoc_tra_gop',
              phuong_thuc,
              trang_thai: 'cho_thanh_toan',
              ghi_chu: noteText,
              email_nhan: recipientEmail
            }, { transaction });

            outcomes.push({
              mode,
              ref_code: `DH-${don.ma_don_hang}`,
              ma_don_hang: don.ma_don_hang,
              ma_thanh_toan: pay.ma_thanh_toan,
              ten_xe: xe.ten_phien_ban,
              so_khung: unit.so_khung,
              cua_hang: `${cuaHang.ten_cua_hang} (${cuaHang.dia_chi})`,
              hinh_thuc_label: `Trả góp ${soKy} tháng (Trả trước ${tyLe}%)${itemDiscount > 0 ? ` • Voucher ${appliedCode}` : ''}`,
              gia_niem_yet: gia,
              so_tien_giam: itemDiscount,
              so_tien_can_thanh_toan: traTruoc
            });
          }
        }

        if (voucher && voucherResult && voucherResult.so_tien_giam > 0) {
          voucher.da_su_dung = Number(voucher.da_su_dung || 0) + 1;
          await voucher.save({ transaction });
        }

        return { outcomes, voucherResult };
      }
    );

    const outcomes = createdResult.outcomes;
    const voucherInfo = createdResult.voucherResult;
    const tongGiaTri = outcomes.reduce((s, x) => s + Number(x.gia_niem_yet), 0);
    const tongGiamGia = outcomes.reduce((s, x) => s + Number(x.so_tien_giam || 0), 0);
    const tongThanhToanNgay = outcomes.reduce((s, x) => s + Number(x.so_tien_can_thanh_toan), 0);
    const methodLabel = phuong_thuc === 'chuyen_khoan'
      ? 'Chuyển khoản ngân hàng'
      : phuong_thuc === 'tien_mat'
        ? 'Tiền mặt tại showroom'
        : 'Cổng thanh toán trực tuyến';

    await ThongBao.create({
      ma_tai_khoan: req.account.ma_tai_khoan,
      tieu_de: `Đặt giữ ${outcomes.length} xe thành công (${outcomes.map(x => '#' + x.ref_code).join(', ')})`,
      noi_dung: `Tổng thanh toán dự kiến: ${tongThanhToanNgay.toLocaleString('vi-VN')} ₫${tongGiamGia > 0 ? ` (đã giảm ${tongGiamGia.toLocaleString('vi-VN')} ₫ từ mã ${voucherInfo.ma_voucher})` : ''} qua ${methodLabel}. Email xác nhận đã được gửi tới ${recipientEmail}.`
    });

    const summaryRows = [
      { label: 'Tổng giá trị niêm yết', value: `${tongGiaTri.toLocaleString('vi-VN')} ₫` },
      ...(tongGiamGia > 0 ? [{ label: `Giảm giá Voucher (${voucherInfo.ma_voucher})`, value: `-${tongGiamGia.toLocaleString('vi-VN')} ₫` }] : []),
      { label: 'Phương thức thanh toán', value: methodLabel },
      { label: 'Địa chỉ nhận xe / liên hệ', value: addressText || 'Nhận trực tiếp tại showroom' },
      { label: 'Tổng tiền cần thanh toán đợt này', value: `${tongThanhToanNgay.toLocaleString('vi-VN')} ₫`, highlight: true }
    ];

    const emailResult = await sendOrderEmail({
      to: recipientEmail,
      userId: req.account.ma_tai_khoan,
      customerName: req.account.ho_ten,
      subject: `Xác nhận đặt xe thành công (${outcomes.map(x => '#' + x.ref_code).join(', ')})`,
      title: 'Xác nhận đơn hàng & giữ xe thành công',
      badge: `${outcomes.length} XE ĐÃ KHÓA SỐ KHUNG`,
      intro: `Cảm ơn quý khách đã tin tưởng đặt xe. Hệ thống đã tự động khóa số khung xe chính hãng tại cửa hàng cho quý khách.`,
      items: outcomes,
      summaryRows,
      nextSteps: [
        phuong_thuc === 'chuyen_khoan'
          ? `Chuyển khoản đúng số tiền ${tongThanhToanNgay.toLocaleString('vi-VN')} ₫ kèm nội dung ${outcomes.map(x => x.ref_code).join(' ')} để Admin đối soát tức thì.`
          : 'Mang theo CCCD và mã đơn hàng tới showroom đã chọn để hoàn tất thủ tục.',
        'Nếu chọn hình thức trả góp, nhân viên sẽ khởi tạo hợp đồng & lịch trả góp lãi suất 8%/năm ngay khi nhận tiền trả trước.'
      ]
    });

    return res.status(201).json({
      success: true,
      message: 'Xac nhan dat xe & tao thanh toan thanh cong',
      data: {
        items: outcomes,
        tong_gia_tri: tongGiaTri,
        ma_voucher: voucherInfo?.ma_voucher || null,
        tong_giam_gia: tongGiamGia,
        tong_thanh_toan_ngay: tongThanhToanNgay,
        phuong_thuc,
        email: emailResult
      }
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    const dbError = error.parent || error.original;
    if (dbError?.sqlState === '45000') {
      return res.status(409).json({ success: false, message: dbError.sqlMessage || 'Du lieu vi pham rang buoc' });
    }
    console.error('Checkout cart error:', error);
    return res.status(500).json({ success: false, message: 'Loi xu ly dat hang tu gio hang' });
  }
};

module.exports = {
  getAll,
  getById,
  getSummary,
  create,
  updateStatus,
  createDownPayment,
  createDepositPayment,
  checkoutCart
};
