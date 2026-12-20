import {
  escapeHtml,
  formatHoursLong,
  formatMoney,
  getShiftEarnings,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceColor
} from '../lib/core.js';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderLangSwitcher, renderThemeButton } from './shared.js';

export function renderPaySlipCanvas(state, week, opts) {
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const txt = t(lang);
  const totals = getWeekTotals(week, state.settings);
  const dark = opts.theme === 'dark';
  const mask = (val) => (opts.hideMoney ? '••••••' : val);

  const width = 760;
  const rowHeight = 46;
  const rows = opts.mode === 'detailed' ? week.shifts : [];
  const height = 270 + (rows.length ? 48 + rows.length * rowHeight : 0) + 92;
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
  roundRect(ctx, pad + 26, y, cw - 52, 102, 14);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '600 12px sans-serif';
  ctx.fillText(txt.netWeeklyPay.toUpperCase(), pad + 44, y + 26);
  ctx.textAlign = 'right';
  ctx.font = '400 12px sans-serif';
  ctx.fillText(getWeekDateRange(week), width - pad - 44, y + 26);
  ctx.textAlign = 'left';

  ctx.fillStyle = fg;
  ctx.font = '700 34px sans-serif';
  ctx.fillText(mask(formatMoney(totals.salary, cur)), pad + 44, y + 66);

  ctx.fillStyle = muted;
  ctx.font = '500 13px monospace';
  ctx.fillText(`${totals.shiftCount} ${txt.shifts.toLowerCase()} · ${formatHoursLong(totals.hours)}`, pad + 44, y + 89);

  y += 126;

  if (rows.length > 0) {
    ctx.fillStyle = dark ? '#333538' : '#202124';
    roundRect(ctx, pad + 26, y, cw - 52, 34, 8);
    ctx.fill();
    ctx.fillStyle = dark ? '#e3e3e3' : '#f8f9fa';
    ctx.font = '600 12px sans-serif';
    ctx.fillText(txt.shiftType, pad + 42, y + 21);
    ctx.textAlign = 'center';
    ctx.fillText('In', width / 2 - 20, y + 21);
    ctx.fillText('Out', width / 2 + 80, y + 21);
    ctx.textAlign = 'right';
    ctx.fillText('Pay', width - pad - 42, y + 21);
    ctx.textAlign = 'left';
    y += 38;

    rows.forEach((s, idx) => {
      const c = getWorkplaceColor(s.workplace, state.settings);
      const earned = getShiftEarnings(s, state.settings);
      if (idx % 2 === 1) {
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)';
        ctx.fillRect(pad + 26, y, cw - 52, rowHeight);
      }
      ctx.fillStyle = c.hex;
      ctx.beginPath();
      ctx.arc(pad + 44, y + 23, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '600 13px sans-serif';
      ctx.fillText(`${DAY_LABELS[lang][s.day]} · ${s.workplace}`.slice(0, 26), pad + 56, y + 27);
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.font = '500 12px monospace';
      ctx.fillText(s.start, width / 2 - 20, y + 27);
      ctx.fillText(s.end, width / 2 + 80, y + 27);
      ctx.fillStyle = fg;
      ctx.textAlign = 'right';
      ctx.fillText(mask(formatMoney(earned, cur)), width - pad - 42, y + 27);
      ctx.textAlign = 'left';
      y += rowHeight;
    });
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
  ctx.fillText(`ID #${week.id.toUpperCase()}`, width - pad - 26, height - pad - 24);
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

export function renderPaySlip(ctx) {
  const { state, currentWeek, theme, slipMode, slipHideMoney, user, langMenuOpen } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totals = getWeekTotals(currentWeek, state.settings);
  const mask = (v) => (slipHideMoney ? '••••••' : v);
  const username = user?.username || 'guest';
  const genDate = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe animate-view-enter">
      <header class="sticky top-0 z-20 bg-bg/88 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon('arrowLeft', 19)}
          </button>
          <div class="min-w-0">
            <h1 class="font-display text-[15px] font-semibold leading-tight truncate">${escapeHtml(txt.paySlip)}</h1>
            <p class="text-[12px] text-on-surface-variant tabular-nums truncate">${escapeHtml(currentWeek.name)} · ${escapeHtml(getWeekDateRange(currentWeek))}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 relative">
          ${renderLangSwitcher(lang, langMenuOpen, 'right-12')}
          ${renderThemeButton(theme)}
        </div>
      </header>

      <main class="flex-1 px-4 pt-4 pb-6 flex flex-col gap-4">
        <section class="flex items-center justify-between gap-2" aria-label="Pay slip options">
          <div class="flex items-center gap-1.5">
            <button type="button" data-action="set-slip-mode" data-mode="detailed" class="min-h-9 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${slipMode === 'detailed' ? 'bg-primary text-on-primary' : 'bg-surface border border-outline-variant text-on-surface-variant'}">
              ${escapeHtml(txt.detailed)}
            </button>
            <button type="button" data-action="set-slip-mode" data-mode="compact" class="min-h-9 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${slipMode === 'compact' ? 'bg-primary text-on-primary' : 'bg-surface border border-outline-variant text-on-surface-variant'}">
              ${escapeHtml(txt.compact)}
            </button>
          </div>
          <button type="button" data-action="toggle-slip-hide" aria-pressed="${slipHideMoney ? 'true' : 'false'}" class="min-h-9 px-3 py-1.5 rounded-full bg-surface border border-outline-variant text-on-surface inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon(slipHideMoney ? 'eye' : 'eyeOff', 15)}
            <span>${escapeHtml(slipHideMoney ? txt.showMoney : txt.hideAmounts)}</span>
          </button>
        </section>

        <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <header class="flex items-start justify-between gap-3 pb-3 border-b border-dashed border-outline-variant">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-[12px] bg-primary text-on-primary flex items-center justify-center shrink-0">
                ${icon('wallet', 18)}
              </div>
              <div class="min-w-0">
                <p class="text-[13px] font-semibold leading-tight truncate">${escapeHtml(txt.appName)}</p>
                <p class="font-mono text-[12px] text-on-surface-variant truncate">@${escapeHtml(username)}</p>
              </div>
            </div>
            <div class="text-right shrink-0">
              <span class="inline-block px-2 py-0.5 rounded-full bg-primary-container border border-primary/25 font-mono text-[11px] text-on-primary-container uppercase tracking-wider">${escapeHtml(txt.paySlipBadge)}</span>
              <p class="font-mono text-[12px] text-on-surface-variant tabular-nums mt-1">${escapeHtml(currentWeek.name)}</p>
            </div>
          </header>

          <section class="p-3.5 rounded-[12px] bg-surface-low border border-outline-variant/60 flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.netWeeklyPay)}</span>
              <span class="text-[12px] text-on-surface-variant tabular-nums">${escapeHtml(getWeekDateRange(currentWeek))}</span>
            </div>
            <p class="font-display text-[28px] font-bold tabular-nums leading-none">${escapeHtml(mask(formatMoney(totals.salary, cur)))}</p>
            <p class="font-mono text-[12px] text-on-surface-variant tabular-nums pt-0.5">${totals.shiftCount} ${escapeHtml(txt.shifts.toLowerCase())} · ${escapeHtml(formatHoursLong(totals.hours))}</p>
          </section>

          ${slipMode === 'detailed' ? `
            <section class="flex flex-col gap-2 pt-3 border-t border-outline-variant/60">
              <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.shiftBreakdown)}</span>
              <div class="rounded-[12px] border border-outline-variant overflow-hidden">
                <table class="w-full border-collapse text-left">
                  <thead>
                    <tr class="bg-on-surface text-surface dark:bg-surface-high dark:text-on-surface">
                      <th class="py-2 px-2.5 text-[12px] font-semibold">${escapeHtml(txt.shifts)}</th>
                      <th class="py-2 px-1.5 text-[12px] font-semibold text-center">In</th>
                      <th class="py-2 px-1.5 text-[12px] font-semibold text-center">Out</th>
                      <th class="py-2 px-2.5 text-[12px] font-semibold text-right">Pay</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-outline-variant/40">
                    ${currentWeek.shifts.length === 0 ? `
                      <tr><td colspan="4" class="py-4 text-center text-[12px] text-on-surface-variant">${escapeHtml(txt.emptyShiftsTitle)}</td></tr>
                    ` : currentWeek.shifts
                      .map((s, idx) => {
                        const c = getWorkplaceColor(s.workplace, state.settings);
                        const earned = getShiftEarnings(s, state.settings);
                        return `<tr class="${idx % 2 === 1 ? 'bg-surface-low/60' : 'bg-surface'}">
                          <td class="py-2 px-2.5">
                            <div class="flex items-center gap-1.5">
                              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${c.hex}"></span>
                              <span class="text-[12px] whitespace-nowrap">${DAY_LABELS[lang][s.day]} ${escapeHtml(SHIFT_TYPE_LABELS[lang][s.type])}</span>
                            </div>
                          </td>
                          <td class="py-2 px-1.5 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">${escapeHtml(s.start)}</td>
                          <td class="py-2 px-1.5 font-mono text-[12px] text-on-surface-variant text-center tabular-nums">${escapeHtml(s.end)}</td>
                          <td class="py-2 px-2.5 font-mono text-[12px] text-right tabular-nums">${escapeHtml(mask(formatMoney(earned, cur)))}</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                  <tfoot>
                    <tr class="bg-surface-low border-t border-outline-variant">
                      <td colspan="2" class="py-2 px-2.5 text-[12px] font-semibold">${totals.shiftCount} ${escapeHtml(txt.shifts.toLowerCase())}</td>
                      <td class="py-2 px-1.5 font-mono text-[12px] text-center tabular-nums">${escapeHtml(formatHoursLong(totals.hours))}</td>
                      <td class="py-2 px-2.5 font-mono text-[12px] text-right tabular-nums">${escapeHtml(mask(formatMoney(totals.salary, cur)))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          ` : ''}

          <footer class="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/40">
            <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">${escapeHtml(txt.generated)} ${escapeHtml(genDate)}</span>
            <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">ID #${escapeHtml(currentWeek.id.slice(0, 8).toUpperCase())}</span>
          </footer>
        </article>

        <section class="grid grid-cols-2 gap-2.5">
          <button type="button" data-action="copy-slip" class="min-h-[44px] px-4 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface inline-flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon('copy', 17)}
            <span>${escapeHtml(txt.copyPng)}</span>
          </button>
          <button type="button" data-action="share-slip" class="min-h-[44px] px-4 py-2.5 rounded-full bg-primary text-on-primary inline-flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-95">
            ${icon('download', 17)}
            <span>${escapeHtml(txt.sharePng)}</span>
          </button>
        </section>
      </main>
    </div>
  `;
}
