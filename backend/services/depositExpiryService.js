'use strict';

const { Op } = require('sequelize');
const {
  sequelize,
  DatCoc,
  DonHang,
  ThanhToan,
  XeCuThe,
  ThongBao,
  CaiDat
} = require('../models');

let isSweeping = false;

async function getDepositHoldHours() {
  try {
    const row = await CaiDat.findByPk('so_gio_giu_coc');
    const hrs = Number(row?.gia_tri);
    if (Number.isFinite(hrs) && hrs >= 1 && hrs <= 720) return hrs;
  } catch {}
  return 48;
}

async function computeDepositDeadline(fromDate = new Date()) {
  const hours = await getDepositHoldHours();
  return new Date(fromDate.getTime() + hours * 3600 * 1000);
}

async function sweepExpiredDeposits({ dryRun = false } = {}) {
  if (isSweeping) {
    return {
      busy: true,
      scanned: 0,
      cancelled_count: 0,
      skipped_count: 0,
      cancelled_ids: [],
      released_unit_ids: [],
      details: []
    };
  }

  isSweeping = true;
  try {
    const now = new Date();
    const candidates = await DatCoc.findAll({
      where: {
        trang_thai: { [Op.in]: ['cho_xac_nhan', 'da_xac_nhan'] },
        han_giu_xe: { [Op.ne]: null, [Op.lte]: now }
      },
      order: [['ma_dat_coc', 'ASC']],
      limit: 100
    });

    const cancelledIds = [];
    const releasedUnitIds = [];
    const details = [];
    let skippedCount = 0;

    for (const candidate of candidates) {
      let outcome;
      try {
        outcome = await sequelize.transaction(async (transaction) => {
          const coc = await DatCoc.findByPk(candidate.ma_dat_coc, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });

          if (
            !coc ||
            !['cho_xac_nhan', 'da_xac_nhan'].includes(coc.trang_thai) ||
            !coc.han_giu_xe ||
            new Date(coc.han_giu_xe) > new Date()
          ) {
            return { action: 'skip', reason: 'khong_con_qua_han' };
          }

          const unitBefore = await XeCuThe.findByPk(coc.ma_xe_cu_the, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          if (!unitBefore || unitBefore.trang_thai === 'da_ban') {
            return { action: 'skip', reason: 'xe_da_ban' };
          }

          const activeOrder = await DonHang.findOne({
            where: {
              ma_dat_coc: coc.ma_dat_coc,
              trang_thai: { [Op.ne]: 'da_huy' }
            },
            transaction
          });
          if (activeOrder) {
            return { action: 'skip', reason: 'da_co_don_hang_hieu_luc' };
          }

          const paidPayment = await ThanhToan.findOne({
            where: {
              ma_dat_coc: coc.ma_dat_coc,
              trang_thai: 'thanh_cong'
            },
            transaction
          });
          if (paidPayment) {
            return { action: 'skip', reason: 'da_thanh_toan_coc' };
          }

          if (dryRun) {
            return {
              action: 'would_cancel',
              ma_dat_coc: coc.ma_dat_coc,
              ma_xe_cu_the: coc.ma_xe_cu_the,
              han_giu_xe: coc.han_giu_xe
            };
          }

          await ThanhToan.update(
            {
              trang_thai: 'that_bai',
              ghi_chu: 'Tu dong huy do phieu dat coc qua han giu xe'
            },
            {
              where: {
                ma_dat_coc: coc.ma_dat_coc,
                loai_thanh_toan: 'dat_coc',
                trang_thai: 'cho_thanh_toan'
              },
              transaction
            }
          );

          const stamp = new Date().toISOString();
          const prevNote = coc.ghi_chu ? `${coc.ghi_chu}\n` : '';
          coc.trang_thai = 'da_huy';
          coc.ghi_chu = `${prevNote}[Hủy tự động quá hạn giữ xe lúc ${stamp}]`.slice(0, 2000);
          await coc.save({ transaction });

          // Trigger v2_coc_sync_update tu dong tra xe_cu_the ve con_ban neu khong con don/coc khac
          const unit = await XeCuThe.findByPk(coc.ma_xe_cu_the, { transaction });
          await ThongBao.create({
            ma_tai_khoan: coc.ma_tai_khoan,
            tieu_de: `Phiếu đặt cọc #DC-${coc.ma_dat_coc} đã tự động hủy do quá hạn`,
            noi_dung: `Phiếu đặt cọc giữ xe #DC-${coc.ma_dat_coc} đã quá hạn thanh toán (${new Date(coc.han_giu_xe).toLocaleString('vi-VN')}). Hệ thống đã tự động hủy giữ xe và mở bán lại xe #${coc.ma_xe_cu_the}.`
          }, { transaction });

          return {
            action: 'cancelled',
            ma_dat_coc: coc.ma_dat_coc,
            ma_xe_cu_the: coc.ma_xe_cu_the,
            unit_status: unit?.trang_thai || 'con_ban'
          };
        });
      } catch (err) {
        console.error(`[DepositCron] Loi xu ly phieu coc #${candidate.ma_dat_coc}:`, err.message);
        outcome = { action: 'skip', reason: 'error' };
      }

      if (outcome.action === 'cancelled') {
        cancelledIds.push(outcome.ma_dat_coc);
        releasedUnitIds.push(outcome.ma_xe_cu_the);
        details.push(outcome);
      } else if (outcome.action === 'would_cancel') {
        details.push(outcome);
      } else {
        skippedCount++;
      }
    }

    return {
      dry_run: Boolean(dryRun),
      scanned: candidates.length,
      cancelled_count: cancelledIds.length,
      skipped_count: skippedCount,
      cancelled_ids: cancelledIds,
      released_unit_ids: releasedUnitIds,
      details
    };
  } finally {
    isSweeping = false;
  }
}

function startDepositExpiryCron(intervalMs = Number(process.env.DEPOSIT_SWEEP_INTERVAL_MS || 5 * 60 * 1000)) {
  const safeInterval = Math.max(10000, Number.isFinite(intervalMs) ? intervalMs : 5 * 60 * 1000);
  const run = async () => {
    try {
      const res = await sweepExpiredDeposits();
      if (res.cancelled_count > 0) {
        console.log(`[DepositCron] Da tu dong huy ${res.cancelled_count} phieu coc qua han: #${res.cancelled_ids.join(', #')}`);
      }
    } catch (err) {
      console.error('[DepositCron] Loi quet coc qua han:', err.message);
    }
  };
  const initTimer = setTimeout(run, 5000);
  if (typeof initTimer.unref === 'function') initTimer.unref();
  const timer = setInterval(run, safeInterval);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

module.exports = {
  getDepositHoldHours,
  computeDepositDeadline,
  sweepExpiredDeposits,
  startDepositExpiryCron
};
