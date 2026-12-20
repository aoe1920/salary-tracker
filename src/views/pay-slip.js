import {
  escapeHtml,
  formatMoney,
  formatShiftShortDate,
  getShiftEarnings,
  getWeekDateRange,
  getWeekTotals
} from '../lib/core.js';
import { DAY_LABELS, t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

export function renderPaySlip(ctx) {
  const { state, currentWeek, slipCompact, slipHideMoney } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  return `
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg pb-[96px] animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60 flex items-center gap-3">
        <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon('arrowLeft', 18)}
        </button>
        <h1 class="font-display text-[18px] font-bold flex-1 truncate">${escapeHtml(txt.paySlip)}</h1>
      </header>

      <main class="flex-1 px-4 pt-4 flex flex-col gap-3.5">
        <div class="flex items-center justify-between gap-2">
          <div class="inline-flex p-1 rounded-full bg-surface-low border border-outline-variant/60 gap-0.5">
            <button type="button" data-action="slip-mode" data-compact="0" class="h-8 px-3 rounded-full text-[12px] font-semibold cursor-pointer ${!slipCompact ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${escapeHtml(txt.detailed)}</button>
            <button type="button" data-action="slip-mode" data-compact="1" class="h-8 px-3 rounded-full text-[12px] font-semibold cursor-pointer ${slipCompact ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${escapeHtml(txt.compact)}</button>
          </div>
          <button type="button" data-action="slip-privacy" class="h-9 px-3 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon(slipHideMoney ? 'eyeOff' : 'eye', 15)}
            <span>${escapeHtml(slipHideMoney ? txt.showMoney : txt.hideMoney)}</span>
          </button>
        </div>

        <div class="rounded-[16px] overflow-hidden border border-outline-variant bg-white shadow-sm">
          <canvas id="slip-canvas" class="w-full h-auto block"></canvas>
        </div>
      </main>

      <div class="fixed bottom-0 left-0 right-0 z-30 flex justify-center px-4 pb-safe bg-bg/92 backdrop-blur-md border-t border-outline-variant/60 pt-2.5">
        <div class="w-full max-w-[398px] flex items-center gap-2">
          <button type="button" data-action="slip-copy" class="flex-1 h-11 rounded-full bg-surface border border-outline-variant text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95">
            ${icon('copy', 16)}
            <span>${escapeHtml(txt.copyPng)}</span>
          </button>
          <button type="button" data-action="slip-share" class="flex-1 h-11 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95">
            ${icon('download', 16)}
            <span>${escapeHtml(txt.sharePng)}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function drawSlipCanvas(canvas, week, settings, compact, hideMoney) {
  if (!canvas || !week) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const lang = settings.language;
  const cur = settings.currency;
  const txt = t(lang);
  const width = 760;
  const rowH = compact ? 42 : 52;
  const headerH = 148;
  const footerH = 100;
  const rows = Math.max(1, week.shifts.length);
  canvas.width = width;
  canvas.height = headerH + rows * rowH + footerH;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, canvas.height);
  ctx.fillStyle = '#1a73e8';
  ctx.fillRect(0, 0, width, 10);

  ctx.fillStyle = '#202124';
  ctx.font = '700 30px "Wix Madefor Display", sans-serif';
  ctx.fillText('Salary Tracker', 40, 62);

  ctx.fillStyle = '#5f6368';
  ctx.font = '500 18px "Instrument Sans", sans-serif';
  ctx.fillText(`${week.name} · ${getWeekDateRange(week)}`, 40, 96);

  ctx.fillStyle = '#dadce0';
  ctx.fillRect(40, 118, width - 80, 1);

  ctx.fillStyle = '#5f6368';
  ctx.font = '600 13px "Source Code Pro", monospace';
  ctx.fillText('DAY', 40, 140);
  ctx.fillText('WORKPLACE', 160, 140);
  if (!compact) ctx.fillText('TIME', 415, 140);
  ctx.fillText('HOURS', 555, 140);
  if (!hideMoney) ctx.fillText('PAY', 648, 140);

  if (week.shifts.length === 0) {
    ctx.fillStyle = '#5f6368';
    ctx.font = '400 18px "Instrument Sans", sans-serif';
    ctx.fillText(txt.noData, 40, headerH + 34);
  } else {
    week.shifts.forEach((s, idx) => {
      const y = headerH + idx * rowH;
      if (idx % 2 === 0) {
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(32, y + 5, width - 64, rowH - 8);
      }
      ctx.fillStyle = '#202124';
      ctx.font = '600 15px "Source Code Pro", monospace';
      ctx.fillText(`${DAY_LABELS[lang][s.day]} ${formatShiftShortDate(week, s.day)}`, 40, y + (compact ? 27 : 33));
      ctx.font = '500 15px "Instrument Sans", sans-serif';
      ctx.fillText(s.workplace.slice(0, 22), 160, y + (compact ? 27 : 33));
      ctx.font = '500 14px "Source Code Pro", monospace';
      if (!compact) ctx.fillText(`${s.start}-${s.end}`, 415, y + 33);
      ctx.fillText(`${Number(s.hours).toFixed(1)}h`, 555, y + (compact ? 27 : 33));
      if (!hideMoney) {
        ctx.fillStyle = '#174ea6';
        ctx.fillText(formatMoney(getShiftEarnings(s, settings), cur), 640, y + (compact ? 27 : 33));
      }
    });
  }

  const totals = getWeekTotals(week, settings);
  const fy = headerH + rows * rowH + 14;
  ctx.fillStyle = '#dadce0';
  ctx.fillRect(40, fy, width - 80, 1);
  ctx.fillStyle = '#202124';
  ctx.font = '700 20px "Wix Madefor Display", sans-serif';
  ctx.fillText(`${totals.shiftCount} ${txt.shifts} · ${totals.hours.toFixed(1)}h`, 40, fy + 48);
  if (!hideMoney) {
    ctx.fillStyle = '#1a73e8';
    ctx.textAlign = 'right';
    ctx.fillText(formatMoney(totals.salary, cur), width - 40, fy + 48);
    ctx.textAlign = 'left';
  }
}
