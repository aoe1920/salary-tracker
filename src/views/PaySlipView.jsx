import React, { useState } from 'react';
import { motion } from 'motion/react';
import { SheetModal } from '@/components/ui/primitives';
import {
  formatHoursColon,
  formatHoursLong,
  formatMoney,
  formatWeekName,
  getShiftEarnings,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceColor
} from '@/lib/core';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '@/lib/i18n';

export function renderPaySlipTableCanvas(state, week, opts) {
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const txt = t(lang);
  const totals = getWeekTotals(week, state.settings);
  const dark = opts.theme === 'dark';
  const showPay = opts.showPay !== false;

  const outerPad = 24;
  const headerH = 42;
  const rowHeight = 46;
  const footerH = 44;
  const titleH = 30;
  const rows = week.shifts || [];
  const bodyH = rows.length > 0 ? rows.length * rowHeight : 56;
  const height = outerPad * 2 + titleH + headerH + bodyH + footerH;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '600 13px sans-serif';
  let maxShiftTextW = mctx.measureText(txt.shifts).width;
  rows.forEach((s) => {
    const labelW = mctx.measureText(`${DAY_LABELS[lang][s.day]} · ${SHIFT_TYPE_LABELS[lang][s.type]}`).width;
    if (labelW > maxShiftTextW) maxShiftTextW = labelW;
  });
  mctx.font = '500 13px monospace';
  let maxPayTextW = showPay ? mctx.measureText(txt.colPay).width : 0;
  if (showPay) {
    rows.forEach((s) => {
      const pw = mctx.measureText(formatMoney(getShiftEarnings(s, state.settings), cur)).width;
      if (pw > maxPayTextW) maxPayTextW = pw;
    });
    const totalPayW = mctx.measureText(formatMoney(totals.salary, cur)).width;
    if (totalPayW > maxPayTextW) maxPayTextW = totalPayW;
  }

  const minShiftW = Math.ceil(maxShiftTextW + 52);
  const minPayW = showPay ? Math.ceil(maxPayTextW + 34) : 0;
  const minInW = 72;
  const minOutW = 72;
  const minHoursW = 76;
  const baseTableW = 540;
  const neededTableW = minShiftW + minInW + minOutW + minHoursW + minPayW;
  const tableW = Math.max(baseTableW, neededTableW);
  const width = tableW + outerPad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  const bg = dark ? '#131314' : '#f8f9fa';
  const card = dark ? '#1e1f20' : '#ffffff';
  const line = dark ? '#3c4043' : '#dadce0';
  const fg = dark ? '#e3e3e3' : '#202124';
  const muted = dark ? '#b0b5bd' : '#5f6368';
  const moneyFg = dark ? '#81c995' : '#1e8e3e';
  const headBg = dark ? '#333538' : '#202124';
  const headFg = dark ? '#e3e3e3' : '#f8f9fa';
  const footBg = dark ? '#28292c' : '#f1f3f4';

  const extraW = tableW - neededTableW;
  const shiftW = minShiftW + extraW * (showPay ? 0.36 : 0.45);
  const inW = minInW + extraW * (showPay ? 0.16 : 0.18);
  const outW = minOutW + extraW * (showPay ? 0.16 : 0.18);
  const hoursW = minHoursW + extraW * (showPay ? 0.16 : 0.19);
  const x0 = outerPad;
  const tableTop = outerPad + titleH;
  const tableH = height - outerPad * 2 - titleH;
  const colInCenterX = x0 + shiftW + inW / 2;
  const colOutCenterX = x0 + shiftW + inW + outW / 2;
  const colHoursCenterX = x0 + shiftW + inW + outW + hoursW / 2;
  const colRightX = x0 + tableW - 18;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = muted;
  ctx.font = '600 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `${formatWeekName(week, lang, state.weeks)} · ${getWeekDateRange(week)}`,
    x0 + 2,
    outerPad + 16
  );

  ctx.save();
  roundRect(ctx, x0, tableTop, tableW, tableH, 12);
  ctx.clip();

  ctx.fillStyle = card;
  ctx.fillRect(x0, tableTop, tableW, tableH);

  let y = tableTop;
  ctx.fillStyle = headBg;
  ctx.fillRect(x0, y, tableW, headerH);
  ctx.fillStyle = headFg;
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(txt.shifts, x0 + 18, y + 26);
  ctx.textAlign = 'center';
  ctx.fillText(txt.colIn, colInCenterX, y + 26);
  ctx.fillText(txt.colOut, colOutCenterX, y + 26);
  ctx.fillText(txt.colHours, colHoursCenterX, y + 26);
  if (showPay) {
    ctx.textAlign = 'right';
    ctx.fillText(txt.colPay, colRightX, y + 26);
  }
  ctx.textAlign = 'left';
  y += headerH;

  if (rows.length === 0) {
    ctx.fillStyle = muted;
    ctx.font = '500 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(txt.emptyLabel, x0 + tableW / 2, y + 33);
    ctx.textAlign = 'left';
    y += bodyH;
  } else {
    rows.forEach((s, idx) => {
      const c = getWorkplaceColor(s.workplace, state.settings);
      const earned = getShiftEarnings(s, state.settings);
      if (idx % 2 === 1) {
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)';
        ctx.fillRect(x0, y, tableW, rowHeight);
      }
      if (idx > 0) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + tableW, y);
        ctx.stroke();
      }
      ctx.fillStyle = c.hex;
      ctx.beginPath();
      ctx.arc(x0 + 22, y + rowHeight / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${DAY_LABELS[lang][s.day]} · ${SHIFT_TYPE_LABELS[lang][s.type]}`, x0 + 34, y + 28);
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.font = '500 13px monospace';
      ctx.fillText(s.start, colInCenterX, y + 28);
      ctx.fillText(s.end, colOutCenterX, y + 28);
      ctx.fillStyle = fg;
      ctx.fillText(formatHoursColon(s.hours), colHoursCenterX, y + 28);
      if (showPay) {
        ctx.fillStyle = moneyFg;
        ctx.textAlign = 'right';
        ctx.fillText(formatMoney(earned, cur), colRightX, y + 28);
      }
      ctx.textAlign = 'left';
      y += rowHeight;
    });
  }

  ctx.fillStyle = footBg;
  ctx.fillRect(x0, y, tableW, footerH);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0 + tableW, y);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(txt.totalLabel, x0 + 18, y + 27);
  ctx.font = '600 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatHoursColon(totals.hours), colHoursCenterX, y + 27);
  if (showPay) {
    ctx.fillStyle = moneyFg;
    ctx.textAlign = 'right';
    ctx.fillText(formatMoney(totals.salary, cur), colRightX, y + 27);
  }
  ctx.textAlign = 'left';

  ctx.restore();

  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x0, tableTop, tableW, tableH, 12);
  ctx.stroke();

  return canvas;
}

export function renderPaySlipCanvas(state, week, opts) {
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const txt = t(lang);
  const totals = getWeekTotals(week, state.settings);
  const dark = opts.theme === 'dark';
  const showPay = opts.showPay !== false;

  const width = 760;
  const rowHeight = 46;
  const rows = opts.mode === 'detailed' ? week.shifts : [];
  const summaryH = showPay ? 102 : 70;
  const height = 168 + summaryH + (rows.length ? 48 + rows.length * rowHeight + 42 : 0) + 92;
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  const bg = dark ? '#131314' : '#f8f9fa';
  const card = dark ? '#1e1f20' : '#ffffff';
  const line = dark ? '#3c4043' : '#dadce0';
  const fg = dark ? '#e3e3e3' : '#202124';
  const muted = dark ? '#b0b5bd' : '#5f6368';
  const moneyFg = dark ? '#81c995' : '#1e8e3e';
  const primary = dark ? '#8ab4f8' : '#1a73e8';
  const primaryBg = dark ? '#174ea6' : '#d2e3fc';
  const primaryFg = dark ? '#d2e3fc' : '#174ea6';
  const boxBg = dark ? '#28292c' : '#f1f3f4';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const pad = 28;
  const cw = width - pad * 2;
  ctx.fillStyle = card;
  roundRect(ctx, pad, pad, cw, height - pad * 2, 20);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = primary;
  roundRect(ctx, pad + 26, pad + 24, 42, 42, 12);
  ctx.fill();
  ctx.fillStyle = dark ? '#041e49' : '#ffffff';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('ST', pad + 35, pad + 51);

  ctx.fillStyle = fg;
  ctx.font = '700 20px sans-serif';
  ctx.fillText(txt.appName, pad + 80, pad + 42);
  ctx.fillStyle = muted;
  ctx.font = '500 13px monospace';
  ctx.fillText(`@${opts.username || 'guest'}`, pad + 80, pad + 61);

  const badgeText = txt.paySlipBadge.toUpperCase();
  ctx.font = '600 11px monospace';
  const bw = ctx.measureText(badgeText).width + 20;
  ctx.fillStyle = primaryBg;
  roundRect(ctx, width - pad - 26 - bw, pad + 24, bw, 24, 12);
  ctx.fill();
  ctx.fillStyle = primaryFg;
  ctx.fillText(badgeText, width - pad - 26 - bw + 10, pad + 40);

  ctx.fillStyle = muted;
  ctx.textAlign = 'right';
  ctx.font = '500 12px monospace';
  ctx.fillText(formatWeekName(week, lang, state.weeks), width - pad - 26, pad + 64);
  ctx.textAlign = 'left';

  let y = pad + 86;
  ctx.strokeStyle = line;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(pad + 26, y);
  ctx.lineTo(width - pad - 26, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 20;
  ctx.fillStyle = boxBg;
  roundRect(ctx, pad + 26, y, cw - 52, summaryH, 14);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (showPay) {
    ctx.fillStyle = muted;
    ctx.font = '600 12px sans-serif';
    ctx.fillText(txt.netWeeklyPay.toUpperCase(), pad + 44, y + 26);
    ctx.textAlign = 'right';
    ctx.font = '400 12px sans-serif';
    ctx.fillText(getWeekDateRange(week), width - pad - 44, y + 26);
    ctx.textAlign = 'left';

    ctx.fillStyle = moneyFg;
    ctx.font = '700 34px sans-serif';
    ctx.fillText(formatMoney(totals.salary, cur), pad + 44, y + 66);

    ctx.fillStyle = muted;
    ctx.font = '500 13px monospace';
    ctx.fillText(`${totals.shiftCount} ${txt.shifts.toLowerCase()} · ${formatHoursLong(totals.hours)}`, pad + 44, y + 89);
  } else {
    ctx.fillStyle = fg;
    ctx.font = '700 22px sans-serif';
    ctx.fillText(`${totals.shiftCount} ${txt.shifts.toLowerCase()} · ${formatHoursLong(totals.hours)}`, pad + 44, y + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.font = '500 13px monospace';
    ctx.fillText(getWeekDateRange(week), width - pad - 44, y + 42);
    ctx.textAlign = 'left';
  }

  y += summaryH + 24;

  if (rows.length > 0) {
    const tx = pad + 26;
    const tw = cw - 52;
    const shiftW = tw * (showPay ? 0.30 : 0.40);
    const inW = tw * (showPay ? 0.15 : 0.20);
    const outW = tw * (showPay ? 0.15 : 0.20);
    const hoursW = tw * (showPay ? 0.15 : 0.20);
    const colInX = tx + shiftW + inW / 2;
    const colOutX = tx + shiftW + inW + outW / 2;
    const colHoursX = tx + shiftW + inW + outW + hoursW / 2;
    const colRightX = tx + tw - 16;

    ctx.fillStyle = dark ? '#333538' : '#202124';
    roundRect(ctx, tx, y, tw, 34, 8);
    ctx.fill();
    ctx.fillStyle = dark ? '#e3e3e3' : '#f8f9fa';
    ctx.font = '600 12px sans-serif';
    ctx.fillText(txt.shifts, tx + 16, y + 21);
    ctx.textAlign = 'center';
    ctx.fillText(txt.colIn, colInX, y + 21);
    ctx.fillText(txt.colOut, colOutX, y + 21);
    ctx.fillText(txt.colHours, colHoursX, y + 21);
    if (showPay) {
      ctx.textAlign = 'right';
      ctx.fillText(txt.colPay, colRightX, y + 21);
    }
    ctx.textAlign = 'left';
    y += 38;

    rows.forEach((s, idx) => {
      const c = getWorkplaceColor(s.workplace, state.settings);
      const earned = getShiftEarnings(s, state.settings);
      if (idx % 2 === 1) {
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)';
        ctx.fillRect(tx, y, tw, rowHeight);
      }
      ctx.fillStyle = c.hex;
      ctx.beginPath();
      ctx.arc(tx + 18, y + 23, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '600 13px sans-serif';
      ctx.fillText(`${DAY_LABELS[lang][s.day]} · ${SHIFT_TYPE_LABELS[lang][s.type]}`, tx + 30, y + 27);
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.font = '500 12px monospace';
      ctx.fillText(s.start, colInX, y + 27);
      ctx.fillText(s.end, colOutX, y + 27);
      ctx.fillStyle = fg;
      ctx.fillText(formatHoursColon(s.hours), colHoursX, y + 27);
      if (showPay) {
        ctx.fillStyle = moneyFg;
        ctx.textAlign = 'right';
        ctx.fillText(formatMoney(earned, cur), colRightX, y + 27);
      }
      ctx.textAlign = 'left';
      y += rowHeight;
    });

    ctx.fillStyle = boxBg;
    roundRect(ctx, tx, y, tw, 40, 8);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = '700 12px sans-serif';
    ctx.fillText(txt.totalLabel, tx + 16, y + 24);
    ctx.textAlign = 'center';
    ctx.font = '600 12px monospace';
    ctx.fillText(formatHoursColon(totals.hours), colHoursX, y + 24);
    if (showPay) {
      ctx.fillStyle = moneyFg;
      ctx.textAlign = 'right';
      ctx.fillText(formatMoney(totals.salary, cur), colRightX, y + 24);
    }
    ctx.textAlign = 'left';
  }

  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad + 26, height - pad - 48);
  ctx.lineTo(width - pad - 26, height - pad - 48);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '500 12px monospace';
  const genDate = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN');
  ctx.fillText(`${txt.generated} ${genDate}`, pad + 26, height - pad - 24);
  ctx.textAlign = 'right';
  ctx.fillText(`ID #${week.id.slice(0, 8).toUpperCase()}`, width - pad - 26, height - pad - 24);
  ctx.textAlign = 'left';

  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function PaySlipView({ direction = 0, state, currentWeek, onCopy, onDownload, onShare }) {
  const [exportAction, setExportAction] = useState(null);

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const withPayLabel = lang === 'en' ? 'With pay column' : lang === 'ja' ? '給与列あり' : 'Kèm cột lương';
  const withoutPayLabel = lang === 'en' ? 'Without pay column' : lang === 'ja' ? '給与列なし' : 'Không kèm cột lương';
  const totals = getWeekTotals(currentWeek, state.settings);
  const genDate = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <motion.main
      initial={{ opacity: 0, x: direction * 12 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, x: direction * -10, transition: { duration: 0.11, ease: [0.4, 0, 1, 1] } }}
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3 will-change-transform"
    >

        <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-on-surface-variant truncate">
                  {formatWeekName(currentWeek, lang, state.weeks)} · {getWeekDateRange(currentWeek)}
                </span>
              </div>
              <div className="rounded-[12px] border border-outline-variant overflow-hidden">
                <table className="w-full table-fixed border-collapse text-left">
                  <colgroup>
                    <col style={{ width: '34%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '24%' }} />
                  </colgroup>
                  <thead>
                    <tr className="bg-on-surface text-surface dark:bg-surface-high dark:text-on-surface">
                      <th className="py-2 px-2.5 text-[12px] font-semibold">{txt.shifts}</th>
                      <th className="py-2 px-1 text-[12px] font-semibold text-center">{txt.colIn}</th>
                      <th className="py-2 px-1 text-[12px] font-semibold text-center">{txt.colOut}</th>
                      <th className="py-2 px-1 text-[12px] font-semibold text-center">{txt.colHours}</th>
                      <th className="py-2 px-2.5 text-[12px] font-semibold text-right">{txt.colPay}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {currentWeek.shifts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-[13px] text-on-surface-variant">
                          {txt.emptyLabel}
                        </td>
                      </tr>
                    ) : (
                      currentWeek.shifts.map((s, idx) => {
                        const c = getWorkplaceColor(s.workplace, state.settings);
                        const earned = getShiftEarnings(s, state.settings);
                        return (
                          <tr key={s.id} className={idx % 2 === 1 ? 'bg-surface-low/60' : 'bg-surface'}>
                            <td className="py-2 px-2.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c.hex }} />
                                <span className="text-[12px] truncate">
                                  {DAY_LABELS[lang][s.day]} · {SHIFT_TYPE_LABELS[lang][s.type]}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-1 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">{s.start}</td>
                            <td className="py-2 px-1 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">{s.end}</td>
                            <td className="py-2 px-1 font-mono text-[12px] text-on-surface text-center tabular-nums">{formatHoursColon(s.hours)}</td>
                            <td className="py-2 px-2.5 font-mono text-[12px] font-semibold text-right tabular-nums whitespace-nowrap text-secondary">{formatMoney(earned, cur)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-surface-low border-t border-outline-variant">
                      <td colSpan={3} className="py-2 px-2.5 text-[12px] font-semibold truncate">
                        {txt.totalLabel}
                      </td>
                      <td className="py-2 px-1 font-mono text-[12px] font-semibold text-center tabular-nums">
                        {formatHoursColon(totals.hours)}
                      </td>
                      <td className="py-2 px-2.5 font-mono text-[12px] font-semibold text-right tabular-nums whitespace-nowrap text-secondary">{formatMoney(totals.salary, cur)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

          <footer className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/40">
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{txt.generated} {genDate}</span>
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">ID #{currentWeek.id.slice(0, 8).toUpperCase()}</span>
          </footer>
        </article>

        <footer className="mt-auto pt-3 border-t border-outline-variant/60 grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setExportAction('copy')}
            className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
          >
            {txt.copyPng}
          </button>
          <button
            type="button"
            onClick={() => setExportAction('download')}
            className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
          >
            {txt.downloadPng}
          </button>
          <button
            type="button"
            onClick={() => setExportAction('share')}
            className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
          >
            {txt.sharePng}
          </button>
        </footer>

        <SheetModal
          open={Boolean(exportAction)}
          onClose={() => setExportAction(null)}
          align="bottom"
        >
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                const action = exportAction;
                setExportAction(null);
                if (action === 'copy') onCopy({ mode: 'detailed', showPay: true });
                else if (action === 'download') onDownload({ mode: 'detailed', showPay: true });
                else onShare({ mode: 'detailed', showPay: true });
              }}
              className="w-full min-h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
            >
              {withPayLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                const action = exportAction;
                setExportAction(null);
                if (action === 'copy') onCopy({ mode: 'detailed', showPay: false });
                else if (action === 'download') onDownload({ mode: 'detailed', showPay: false });
                else onShare({ mode: 'detailed', showPay: false });
              }}
              className="w-full min-h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
            >
              {withoutPayLabel}
            </button>
          </div>
        </SheetModal>
    </motion.main>
  );
}
