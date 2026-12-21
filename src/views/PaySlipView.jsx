import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Download, Eye, EyeOff } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { GliderTabs, ThemeToggleButton } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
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

  const width = 760;
  const outerPad = 24;
  const tableW = width - outerPad * 2;
  const headerH = 42;
  const rowHeight = 46;
  const footerH = 44;
  const rows = week.shifts || [];
  const bodyH = rows.length > 0 ? rows.length * rowHeight : 56;
  const height = outerPad * 2 + headerH + bodyH + footerH;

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

  const shiftW = tableW * (showPay ? 0.40 : 0.52);
  const inW = tableW * (showPay ? 0.17 : 0.24);
  const outW = tableW * (showPay ? 0.17 : 0.24);
  const x0 = outerPad;
  const colInCenterX = x0 + shiftW + inW / 2;
  const colOutCenterX = x0 + shiftW + inW + outW / 2;
  const colTimeCenterX = x0 + shiftW + (inW + outW) / 2;
  const colRightX = x0 + tableW - 18;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  roundRect(ctx, x0, outerPad, tableW, height - outerPad * 2, 14);
  ctx.clip();

  ctx.fillStyle = card;
  ctx.fillRect(x0, outerPad, tableW, height - outerPad * 2);

  let y = outerPad;
  ctx.fillStyle = headBg;
  ctx.fillRect(x0, y, tableW, headerH);
  ctx.fillStyle = headFg;
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(txt.shifts, x0 + 18, y + 26);
  ctx.textAlign = 'center';
  ctx.fillText(txt.colIn, colInCenterX, y + 26);
  ctx.fillText(txt.colOut, colOutCenterX, y + 26);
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
    ctx.fillText(txt.emptyShiftsTitle, x0 + tableW / 2, y + 33);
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
  ctx.fillText(`${txt.totalLabel} · ${totals.shiftCount} ${txt.shifts.toLowerCase()}`, x0 + 18, y + 27);
  ctx.font = '600 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatHoursLong(totals.hours), colTimeCenterX, y + 27);
  if (showPay) {
    ctx.fillStyle = moneyFg;
    ctx.textAlign = 'right';
    ctx.fillText(formatMoney(totals.salary, cur), colRightX, y + 27);
  }
  ctx.textAlign = 'left';

  ctx.restore();

  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x0, outerPad, tableW, height - outerPad * 2, 14);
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
  ctx.fillText(week.name, width - pad - 26, pad + 64);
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
    const shiftW = tw * (showPay ? 0.40 : 0.52);
    const inW = tw * (showPay ? 0.17 : 0.24);
    const outW = tw * (showPay ? 0.17 : 0.24);
    const colInX = tx + shiftW + inW / 2;
    const colOutX = tx + shiftW + inW + outW / 2;
    const colTimeCenterX = tx + shiftW + (inW + outW) / 2;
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
    ctx.fillText(`${txt.totalLabel} · ${totals.shiftCount} ${txt.shifts.toLowerCase()}`, tx + 16, y + 24);
    ctx.textAlign = 'center';
    ctx.font = '600 12px monospace';
    ctx.fillText(formatHoursLong(totals.hours), colTimeCenterX, y + 24);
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

export function PaySlipView({ state, currentWeek, theme, user, onToggleTheme, onCopy, onShare }) {
  const [mode, setMode] = useState('detailed');
  const [showPay, setShowPay] = useState(true);

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totals = getWeekTotals(currentWeek, state.settings);
  const username = user?.username || 'guest';
  const genDate = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-[80px]"
    >
      <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-[17px] font-semibold leading-tight truncate">{txt.paySlip}</h1>
          <p className="text-[12px] text-on-surface-variant tabular-nums truncate">
            {currentWeek.name} · {getWeekDateRange(currentWeek)}
          </p>
        </div>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex-1 px-4 pt-4 pb-4 flex flex-col gap-4">
        <section className="flex items-center justify-between gap-2" aria-label="Pay slip options">
          <GliderTabs
            layoutId="slip-mode-glider"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'detailed', label: txt.detailed },
              { value: 'compact', label: txt.compact }
            ]}
          />
          <button
            type="button"
            onClick={() => setShowPay((v) => !v)}
            aria-pressed={showPay}
            className="h-10 px-3.5 rounded-full bg-surface border border-outline-variant text-on-surface inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95 shrink-0"
          >
            {showPay ? <Eye size={15} /> : <EyeOff size={15} />}
            <span>{txt.showPayCol}</span>
          </button>
        </section>

        <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <header className="flex items-start justify-between gap-3 pb-3 border-b border-dashed border-outline-variant">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src={appLogo} alt={txt.appName} className="w-9 h-9 rounded-[10px] shrink-0 object-cover" />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-tight truncate">{txt.appName}</p>
                <p className="font-mono text-[12px] text-on-surface-variant truncate">@{username}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block px-2 py-0.5 rounded-full bg-primary-container border border-primary/25 font-mono text-[11px] text-on-primary-container uppercase tracking-wider">
                {txt.paySlipBadge}
              </span>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-1">{currentWeek.name}</p>
            </div>
          </header>

          <section className="p-3.5 rounded-[12px] bg-surface-low border border-outline-variant/60 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.netWeeklyPay}</span>
              <span className="text-[12px] text-on-surface-variant tabular-nums">{getWeekDateRange(currentWeek)}</span>
            </div>
            <p className="font-display text-[28px] font-bold tabular-nums leading-none text-secondary">{formatMoney(totals.salary, cur)}</p>
            <p className="font-mono text-[12px] text-on-surface-variant tabular-nums pt-0.5">
              {totals.shiftCount} {txt.shifts.toLowerCase()} · {formatHoursLong(totals.hours)}
            </p>
          </section>

          {mode === 'detailed' && (
            <section className="flex flex-col gap-2 pt-3 border-t border-outline-variant/60">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftBreakdown}</span>
              <div className="rounded-[12px] border border-outline-variant overflow-hidden">
                <table className="w-full table-fixed border-collapse text-left">
                  <colgroup>
                    <col style={{ width: showPay ? '40%' : '52%' }} />
                    <col style={{ width: showPay ? '17%' : '24%' }} />
                    <col style={{ width: showPay ? '17%' : '24%' }} />
                    {showPay && <col style={{ width: '26%' }} />}
                  </colgroup>
                  <thead>
                    <tr className="bg-on-surface text-surface dark:bg-surface-high dark:text-on-surface">
                      <th className="py-2 px-2.5 text-[12px] font-semibold">{txt.shifts}</th>
                      <th className="py-2 px-1 text-[12px] font-semibold text-center">{txt.colIn}</th>
                      <th className="py-2 px-1 text-[12px] font-semibold text-center">{txt.colOut}</th>
                      {showPay && <th className="py-2 px-2.5 text-[12px] font-semibold text-right">{txt.colPay}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {currentWeek.shifts.length === 0 ? (
                      <tr>
                        <td colSpan={showPay ? 4 : 3} className="py-4 text-center text-[12px] text-on-surface-variant">
                          {txt.emptyShiftsTitle}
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
                                  {DAY_LABELS[lang][s.day]} {SHIFT_TYPE_LABELS[lang][s.type]}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-1 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">{s.start}</td>
                            <td className="py-2 px-1 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">{s.end}</td>
                            {showPay && (
                              <td className="py-2 px-2.5 font-mono text-[12px] font-semibold text-right tabular-nums whitespace-nowrap text-secondary">{formatMoney(earned, cur)}</td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-surface-low border-t border-outline-variant">
                      <td className="py-2 px-2.5 text-[12px] font-semibold truncate">
                        {txt.totalLabel} · {totals.shiftCount} {txt.shifts.toLowerCase()}
                      </td>
                      <td colSpan={2} className="py-2 px-1 font-mono text-[12px] text-center tabular-nums">
                        {formatHoursLong(totals.hours)}
                      </td>
                      {showPay && (
                        <td className="py-2 px-2.5 font-mono text-[12px] font-semibold text-right tabular-nums whitespace-nowrap text-secondary">{formatMoney(totals.salary, cur)}</td>
                      )}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          )}

          <footer className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/40">
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{txt.generated} {genDate}</span>
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">ID #{currentWeek.id.slice(0, 8).toUpperCase()}</span>
          </footer>
        </article>

        <section className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onCopy({ mode, showPay })}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface inline-flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95"
          >
            <Copy size={17} />
            <span>{txt.copyPng}</span>
          </button>
          <button
            type="button"
            onClick={() => onShare({ mode, showPay })}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-primary text-on-primary inline-flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-95"
          >
            <Download size={17} />
            <span>{txt.sharePng}</span>
          </button>
        </section>
      </main>
    </motion.div>
  );
}
