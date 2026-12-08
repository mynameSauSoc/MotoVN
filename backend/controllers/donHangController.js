
const { Op } = require('sequelize');
const { DonHang } = require('../models');

const trangThaiHopLe = [
  'cho_xac_nhan',
  'da_xac_nhan',
  'dang_xu_ly',
  'hoan_thanh',
  'da_huy'
];

function validId(value) {
  return /^\d+$/.test(String(value)) && BigInt(value) > 0n;
}

// GET /api/don-hang
exports.getAll = async (req, res, next) => {
  try {
    const where = {};
    const laAdmin = req.roleName === 'admin' || req.roleName === 'nhan_vien';

    // Khach hang chi xem don hang cua minh
    if (!laAdmin) {
      where.ma_tai_khoan = req.account.ma_tai_khoan;
    }

    // Loc trang thai
    if (req.query.trang_thai) {
      if (!trangThaiHopLe.includes(req.query.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: 'Trang thai don hang khong hop le'
        });
      }

      where.trang_thai = req.query.trang_thai;
    }

    // Tim kiem theo ma don hang
    const q = String(req.query.q || '').trim();

    if (q) {
      if (!validId(q)) {
        return res.status(400).json({
          success: false,
          message: 'Ma don hang tim kiem khong hop le'
        });
      }

      where.ma_don_hang = q;
    }

    // Admin co the loc theo khach hang
    if (laAdmin && req.query.ma_tai_khoan) {
      if (!validId(req.query.ma_tai_khoan)) {
        return res.status(400).json({
          success: false,
          message: 'Ma tai khoan khong hop le'
        });
      }

      where.ma_tai_khoan = req.query.ma_tai_khoan;
    }

    const data = await DonHang.findAll({
      where,
      order: [['ngay_dat', 'DESC'], ['ma_don_hang', 'DESC']],
      limit: 100
    });

    return res.json({
      success: true,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/don-hang/:id
exports.getById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Ma don hang khong hop le'
      });
    }

    const where = {
      ma_don_hang: req.params.id
    };

    // Khach hang khong duoc xem don cua nguoi khac
    if (req.roleName !== 'admin' && req.roleName !== 'nhan_vien') {
      where.ma_tai_khoan = req.account.ma_tai_khoan;
    }

    const donHang = await DonHang.findOne({ where });

    if (!donHang) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay don hang'
      });
    }

    return res.json({
      success: true,
      data: donHang
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/don-hang
exports.create = async (req, res, next) => {
  const {
    sequelize,
    XeCuThe,
    XeMay,
    DatCoc
  } = require('../models');

  const { Transaction } = require('sequelize');

  try {
    if (req.roleName !== 'khach_hang') {
      return res.status(403).json({
        success: false,
        message: 'Chi khach hang duoc tao don hang'
      });
    }

    const {
      ma_xe_cu_the,
      ma_dat_coc,
      dia_chi_nhan_xe,
      email_nhan,
      hinh_thuc_thanh_toan,
      tong_so_ky,
      ty_le_tra_truoc
    } = req.body;

    if (!validId(ma_xe_cu_the)) {
      return res.status(400).json({
        success: false,
        message: 'Ma xe cu the khong hop le'
      });
    }

    const coCoc = ma_dat_coc !== undefined &&
                  ma_dat_coc !== null;

    if (coCoc && !validId(ma_dat_coc)) {
      return res.status(400).json({
        success: false,
        message: 'Ma dat coc khong hop le'
      });
    }

    const hinhThuc = hinh_thuc_thanh_toan || 'mot_lan';

    if (!['mot_lan', 'tra_gop'].includes(hinhThuc)) {
      return res.status(400).json({
        success: false,
        message: 'Hinh thuc thanh toan khong hop le'
      });
    }

// Tra gop khong bat buoc dat coc. Van phai tra truoc 10-50%.

    let soKy = null;

    if (hinhThuc === 'tra_gop') {
      if (!Number.isInteger(tong_so_ky) || tong_so_ky <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Tong so ky tra gop khong hop le'
        });
      }

      soKy = tong_so_ky;
    }

    let tyLeTraTruoc = null;

    if (hinhThuc === 'tra_gop') {
      if (!Number.isInteger(ty_le_tra_truoc) ||
          ty_le_tra_truoc < 10 ||
          ty_le_tra_truoc > 50) {
        return res.status(400).json({
          success: false,
          message: 'Ty le tra truoc phai la so nguyen tu 10 den 50%'
        });
      }

      tyLeTraTruoc = ty_le_tra_truoc;
    } else if (ty_le_tra_truoc !== undefined &&
               ty_le_tra_truoc !== null) {
      return res.status(400).json({
        success: false,
        message: 'Don thanh toan mot lan khong co ty le tra truoc'
      });
    }

    if (
      dia_chi_nhan_xe !== undefined &&
      dia_chi_nhan_xe !== null &&
      (typeof dia_chi_nhan_xe !== 'string' ||
       dia_chi_nhan_xe.length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Dia chi nhan xe khong hop le'
      });
    }

    const { normalizeRecipientEmail } = require('../services/emailService');
    let explicitEmailNhan = null;
    if (email_nhan !== undefined && email_nhan !== null && String(email_nhan).trim() !== '') {
      explicitEmailNhan = normalizeRecipientEmail(String(email_nhan));
      if (!explicitEmailNhan) {
        return res.status(400).json({
          success: false,
          message: 'Email nhan thong bao khong hop le'
        });
      }
    }

    const donHang = await sequelize.transaction(
      {
        isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED
      },
      async (transaction) => {
        const xe = await XeCuThe.findByPk(ma_xe_cu_the, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!xe) {
          const err = new Error('Khong tim thay xe cu the');
          err.status = 404;
          throw err;
        }

        // Chan tao don trung cho xe dang co don chua huy
        const donDaTonTai = await DonHang.findOne({
          where: {
            ma_xe_cu_the,
            trang_thai: {
              [Op.ne]: 'da_huy'
            }
          },
          transaction
        });

        if (donDaTonTai) {
          const err = new Error('Xe da co don hang chua huy');
          err.status = 409;
          throw err;
        }

        const phienBan = await XeMay.findByPk(xe.ma_xe, {
          transaction
        });

        if (!phienBan || phienBan.trang_thai !== 'dang_ban') {
          const err = new Error('Phien ban xe khong duoc ban');
          err.status = 409;
          throw err;
        }

        let giaBan = phienBan.gia_niem_yet;

        if (coCoc) {
          const coc = await DatCoc.findByPk(ma_dat_coc, {
            transaction
          });

          if (
            !coc ||
            String(coc.ma_tai_khoan) !==
              String(req.account.ma_tai_khoan) ||
            String(coc.ma_xe_cu_the) !== String(ma_xe_cu_the) ||
            !['cho_xac_nhan', 'da_xac_nhan', 'da_thanh_toan']
              .includes(coc.trang_thai)
          ) {
            const err = new Error('Phieu dat coc khong hop le');
            err.status = 409;
            throw err;
          }

          if (xe.trang_thai !== 'da_dat_coc') {
            const err = new Error('Xe khong o trang thai da dat coc');
            err.status = 409;
            throw err;
          }

          giaBan = coc.gia_xe_khi_coc;
        } else if (xe.trang_thai !== 'con_ban') {
          const err = new Error('Xe khong con san sang de ban');
          err.status = 409;
          throw err;
        }

        if (giaBan === null || Number(giaBan) <= 0) {
          const err = new Error('Gia ban khong hop le');
          err.status = 409;
          throw err;
        }

        return DonHang.create({
          ma_tai_khoan: req.account.ma_tai_khoan,
          ma_xe: xe.ma_xe,
          ma_xe_cu_the: xe.ma_xe_cu_the,
          ma_dat_coc: coCoc ? ma_dat_coc : null,
          so_luong: 1,
          don_gia: giaBan,
          tong_tien: giaBan,
          dia_chi_nhan_xe: dia_chi_nhan_xe || null,
          email_nhan: explicitEmailNhan || normalizeRecipientEmail(coCoc?.email_nhan) || normalizeRecipientEmail(req.account.email),
          trang_thai: 'cho_xac_nhan',
          hinh_thuc_thanh_toan: hinhThuc,
          tong_so_ky: soKy,
          ty_le_tra_truoc: tyLeTraTruoc
        }, { transaction });
      }
    );

    let emailResult = null;
    try {
      const { XeMay, XeCuThe, CuaHang, ThongBao } = require('../models');
      const { sendOrderEmail } = require('../services/emailService');
      const [xeInfo, unitInfo, storeInfo] = await Promise.all([
        XeMay.findByPk(donHang.ma_xe),
        XeCuThe.findByPk(donHang.ma_xe_cu_the),
        donHang.ma_cua_hang ? CuaHang.findByPk(donHang.ma_cua_hang) : null
      ]);
      const isTraGop = donHang.hinh_thuc_thanh_toan === 'tra_gop';
      const downPay = isTraGop
        ? Math.round(Number(donHang.tong_tien) * Number(donHang.ty_le_tra_truoc) / 100)
        : Number(donHang.tong_tien);

      await ThongBao.create({
        ma_tai_khoan: req.account.ma_tai_khoan,
        tieu_de: `Đơn hàng #DH-${donHang.ma_don_hang} đã được tạo`,
        noi_dung: `Xe ${xeInfo?.ten_phien_ban || ''} (Số khung: ${unitInfo?.so_khung || ''}) đang ở trạng thái chờ xác nhận.`
      });

      emailResult = await sendOrderEmail({
        to: donHang.email_nhan || req.account.email,
        userId: req.account.ma_tai_khoan,
        customerName: req.account.ho_ten,
        subject: `Xác nhận đơn hàng #DH-${donHang.ma_don_hang}`,
        title: 'Xác nhận đơn đặt mua xe',
        badge: isTraGop ? `TRẢ GÓP ${donHang.ty_le_tra_truoc}% • ${donHang.tong_so_ky} THÁNG` : 'THANH TOÁN MỘT LẦN',
        intro: 'Đơn hàng của quý khách đã được ghi nhận trên hệ thống và khóa giữ đúng số khung xe.',
        items: [{
          ref_code: `DH-${donHang.ma_don_hang}`,
          ten_xe: xeInfo?.ten_phien_ban || `Mẫu xe #${donHang.ma_xe}`,
          so_khung: unitInfo?.so_khung || '',
          cua_hang: storeInfo ? `${storeInfo.ten_cua_hang} (${storeInfo.dia_chi})` : (donHang.dia_chi_nhan_xe || ''),
          hinh_thuc_label: isTraGop ? `Trả góp ${donHang.tong_so_ky} kỳ (Trả trước ${donHang.ty_le_tra_truoc}%)` : 'Thanh toán một lần',
          so_tien_can_thanh_toan: downPay,
          gia_niem_yet: Number(donHang.tong_tien)
        }],
        summaryRows: [
          { label: 'Tổng giá trị xe', value: `${Number(donHang.tong_tien).toLocaleString('vi-VN')} ₫` },
          { label: isTraGop ? 'Số tiền trả trước dự kiến' : 'Số tiền cần thanh toán', value: `${downPay.toLocaleString('vi-VN')} ₫`, highlight: true }
        ],
        nextSteps: [
          'Tiến hành thanh toán trong mục Đơn hàng của tôi.',
          'Showroom sẽ liên hệ xác nhận và làm thủ tục bàn giao xe nhanh chóng.'
        ]
      });
    } catch (mailErr) {
      console.error('Order email error:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Tao don hang thanh cong',
      data: donHang,
      email: emailResult
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    // MySQL trigger co the tu choi don hang khong hop le
    if (
      error.parent?.sqlState === '45000' ||
      error.original?.sqlState === '45000'
    ) {
      return res.status(409).json({
        success: false,
        message: error.parent?.sqlMessage ||
                 error.original?.sqlMessage ||
                 'Don hang vi pham quy tac du lieu'
      });
    }

    next(error);
  }
};// PATCH /api/don-hang/:id/trang-thai
exports.updateStatus = async (req, res, next) => {
  const { DonHang, ThanhToan } = require('../models');

  try {
    if (req.roleName !== 'admin' && req.roleName !== 'nhan_vien') {
      return res.status(403).json({
        success: false,
        message: 'Khong du quyen cap nhat trang thai don hang'
      });
    }

    const id = Number(req.params.id);
    const { trang_thai } = req.body || {};

    if (req.roleName === 'nhan_vien' && trang_thai === 'da_huy') {
      return res.status(403).json({
        success: false,
        message: 'Chi Admin duoc huy don hang'
      });
    }

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Ma don hang khong hop le'
      });
    }

    const transitions = {
      cho_xac_nhan: ['da_xac_nhan', 'da_huy'],
      da_xac_nhan: ['dang_xu_ly', 'da_huy'],
      dang_xu_ly: ['hoan_thanh', 'da_huy'],
      hoan_thanh: [],
      da_huy: []
    };

    if (!Object.prototype.hasOwnProperty.call(transitions, trang_thai)) {
      return res.status(400).json({
        success: false,
        message: 'Trang thai khong hop le'
      });
    }

    const result = await DonHang.sequelize.transaction(async transaction => {
      const don = await DonHang.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!don) {
        return { status: 404, message: 'Khong tim thay don hang' };
      }

      const allowed = transitions[don.trang_thai] || [];

      if (!allowed.includes(trang_thai)) {
        return {
          status: 409,
          message: 'Khong duoc chuyen tu ' +
            don.trang_thai + ' sang ' + trang_thai
        };
      }

      if (trang_thai === 'hoan_thanh') {
        // HANDOVER_GUARD_V1
        if (don.hinh_thuc_thanh_toan === 'tra_gop') {
          const {
            HopDongTraGop,
            DatCoc
          } = require('../models');

          const contract = await HopDongTraGop.findOne({
            where: {
              ma_don_hang: don.ma_don_hang
            },
            transaction
          });

          if (!contract ||
              contract.trang_thai !== 'dang_hieu_luc' ||
              !contract.ngay_ky) {
            return {
              status: 409,
              message: 'Hop dong tra gop chua ky hoac chua co hieu luc'
            };
          }

          const ratio = Number(don.ty_le_tra_truoc);
          const total = Number(don.tong_tien);
          const expected = Number(contract.so_tien_tra_truoc);

          if (!Number.isSafeInteger(total) ||
              total <= 0 ||
              !Number.isInteger(ratio) ||
              ratio < 10 ||
              ratio > 50 ||
              expected !== Math.round(total * ratio / 100)) {
            return {
              status: 409,
              message: 'Thong tin tra truoc khong khop hop dong'
            };
          }

          let depositPaid = 0;

          if (don.ma_dat_coc) {
            const deposit = await DatCoc.findByPk(
              don.ma_dat_coc,
              { transaction }
            );

            if (deposit &&
                String(deposit.ma_tai_khoan) ===
                  String(don.ma_tai_khoan) &&
                String(deposit.ma_xe_cu_the) ===
                  String(don.ma_xe_cu_the) &&
                deposit.trang_thai === 'da_thanh_toan') {

              const depositPayments = await ThanhToan.findAll({
                where: {
                  ma_dat_coc: don.ma_dat_coc,
                  loai_thanh_toan: 'dat_coc',
                  trang_thai: 'thanh_cong'
                },
                transaction
              });

              if (depositPayments.length === 1 &&
                  Number(depositPayments[0].so_tien) ===
                    Number(deposit.so_tien_coc)) {
                depositPaid = Number(deposit.so_tien_coc);
              }
            }
          }

          const downPayments = await ThanhToan.findAll({
            where: {
              ma_don_hang: don.ma_don_hang,
              loai_thanh_toan: 'tra_truoc_tra_gop',
              trang_thai: 'thanh_cong'
            },
            transaction
          });

          const downPaid = downPayments.reduce(
            (sum, p) => sum + Number(p.so_tien),
            0
          );

          if (!Number.isSafeInteger(depositPaid) ||
              !Number.isSafeInteger(downPaid) ||
              depositPaid + downPaid !== expected) {
            return {
              status: 409,
              message: 'Chua thu du tien tra truoc de ban giao xe'
            };
          }

          don.ngay_ky_hop_dong = contract.ngay_ky;
        } else if (don.hinh_thuc_thanh_toan !== 'mot_lan') {
          return {
            status: 409,
            message: 'Hinh thuc thanh toan khong hop le'
          };
        }

        if (don.hinh_thuc_thanh_toan === 'mot_lan') {
        const payments = await ThanhToan.findAll({
          where: {
            ma_don_hang: don.ma_don_hang,
            trang_thai: 'thanh_cong'
          },
          transaction
        });

        const toCents = value => {
          const n = Number(value);
          if (!Number.isFinite(n) || n < 0) {
            throw new Error('Gia tri tien khong hop le');
          }
          return Math.round(n * 100);
        };

        const total = toCents(don.tong_tien);

        // ONE_TIME_HANDOVER_V1
        const { DatCoc } = require('../models');

        let depositPaid = 0;

        if (don.ma_dat_coc) {
          const deposit = await DatCoc.findByPk(
            don.ma_dat_coc,
            { transaction }
          );

          if (!deposit ||
              String(deposit.ma_tai_khoan) !==
                String(don.ma_tai_khoan) ||
              String(deposit.ma_xe_cu_the) !==
                String(don.ma_xe_cu_the)) {
            return {
              status: 409,
              message: 'Phieu coc khong khop don hang'
            };
          }

          if (deposit.trang_thai === 'da_thanh_toan') {
            const deposits = await ThanhToan.findAll({
              where: {
                ma_dat_coc: don.ma_dat_coc,
                loai_thanh_toan: 'dat_coc',
                trang_thai: 'thanh_cong'
              },
              transaction
            });

            if (deposits.length !== 1 ||
                toCents(deposits[0].so_tien) !==
                  toCents(deposit.so_tien_coc)) {
              return {
                status: 409,
                message: 'Tien coc chua duoc doi soat'
              };
            }

            depositPaid = toCents(deposit.so_tien_coc);
          }
        }

        const validPayments = payments.filter(
          p => p.loai_thanh_toan === 'thanh_toan_mot_lan'
        );

        const paid = validPayments.reduce(
          (sum, p) => sum + toCents(p.so_tien),
          depositPaid
        );

        if (
          total <= 0 ||
          paid !== total ||
          validPayments.length !== 1 ||
          payments.some(p => p.loai_thanh_toan !== 'thanh_toan_mot_lan')
        ) {
          return {
            status: 409,
            message: 'Chua co dung mot giao dich thanh toan mot lan thanh cong du gia tri don hang'
          };
        }
        }

        don.ngay_ban_giao = new Date();
        don.trang_thai_ban_giao = 'da_ban_giao';
      }

      don.trang_thai = trang_thai;
      await don.save({ transaction });

      return { status: 200, data: don };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({
        success: false,
        message: result.message
      });
    }

    if (trang_thai === 'hoan_thanh') {
      try {
        const { TaiKhoan, XeMay, XeCuThe, CuaHang, ThongBao } = require('../models');
        const { sendOrderEmail, resolveTransactionEmail } = require('../services/emailService');
        const don = result.data;
        const [customer, xeInfo, unitInfo, storeInfo] = await Promise.all([
          TaiKhoan.findByPk(don.ma_tai_khoan),
          XeMay.findByPk(don.ma_xe),
          XeCuThe.findByPk(don.ma_xe_cu_the),
          don.ma_cua_hang ? CuaHang.findByPk(don.ma_cua_hang) : null
        ]);
        if (customer) {
          const recipientEmail = await resolveTransactionEmail({ order: don, account: customer });
          await ThongBao.create({
            ma_tai_khoan: customer.ma_tai_khoan,
            tieu_de: `Đơn hàng #DH-${don.ma_don_hang} đã hoàn thành bàn giao xe`,
            noi_dung: `Chúc mừng quý khách đã nhận bàn giao xe ${xeInfo?.ten_phien_ban || ''} (Số khung: ${unitInfo?.so_khung || ''}).`
          });
          await sendOrderEmail({
            to: recipientEmail || customer.email,
            userId: customer.ma_tai_khoan,
            customerName: customer.ho_ten,
            subject: `Bàn giao xe thành công - Đơn #DH-${don.ma_don_hang}`,
            title: 'Chúc mừng bàn giao xe thành công',
            badge: 'ĐÃ BÀN GIAO XE',
            intro: 'Showroom xác nhận đã hoàn tất thủ tục và bàn giao xe chính hãng cho quý khách.',
            items: [{
              ref_code: `DH-${don.ma_don_hang}`,
              ten_xe: xeInfo?.ten_phien_ban || '',
              so_khung: unitInfo?.so_khung || '',
              cua_hang: storeInfo ? storeInfo.ten_cua_hang : '',
              hinh_thuc_label: don.hinh_thuc_thanh_toan === 'tra_gop' ? 'Hợp đồng trả góp đang hiệu lực' : 'Đã thanh toán đủ',
              so_tien_can_thanh_toan: Number(don.tong_tien),
              gia_niem_yet: Number(don.tong_tien)
            }],
            nextSteps: [
              'Quý khách có thể theo dõi lịch sử bảo hành hoặc thanh toán kỳ trả góp (nếu có) ngay trên tài khoản web.'
            ]
          });
        }
      } catch (mailErr) {
        console.error('Handover email error:', mailErr.message);
      }
    }

    return res.json({
      success: true,
      message: 'Cap nhat trang thai thanh cong',
      data: result.data
    });

  } catch (error) {
    const dbError = error.parent || error.original;

    if (dbError?.sqlState === '45000') {
      return res.status(409).json({
        success: false,
        message: dbError.sqlMessage
      });
    }

    next(error);
  }
};
