import {
  DAY_CODES,
  SHIFT_TYPES,
  calculateHoursDiff,
  escapeHtml,
  formatHoursLong,
  formatMoney,
  formatNumberInput,
  getShiftEarnings,
  getTodayDayCode
} from '../lib/core.js';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderLangSwitcher, renderThemeButton } from './shared.js';

export function renderShiftForm(ctx) {
  const { state, currentWeek, editingShift, theme, extrasOpen, langMenuOpen } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const isEdit = Boolean(editingShift);
  const workplaces = state.settings.workplaces || [];
  const defaultWp = editingShift?.workplace || state.settings.defaultWorkplace || workplaces[0] || '';
  const defaultRate = editingShift ? editingShift.rate : state.settings.workplaceRates[defaultWp] || 0;
  const start = editingShift?.start || '17:00';
  const end = editingShift?.end || '21:00';
  const day = editingShift?.day || getTodayDayCode();
  const type = editingShift?.type || 'Evening';
  const otRate = Number(editingShift?.otRate) || 1;
  const allowance = Number(editingShift?.allowance) || 0;
  const deduction = Number(editingShift?.deduction) || 0;
  const note = editingShift?.note || '';
  const { hours, overnight } = calculateHoursDiff(start, end, 0);
  const previewEarned = getShiftEarnings(
    { hours, rate: defaultRate, otRate, allowance, deduction, workplace: defaultWp },
    state.settings
  );
  const hasExtras = otRate !== 1 || allowance > 0 || deduction > 0 || Boolean(note);
  const showExtras = extrasOpen || hasExtras;

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe animate-view-enter">
      <header class="sticky top-0 z-20 bg-bg/88 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon('arrowLeft', 19)}
          </button>
          <div class="min-w-0">
            <h1 class="font-display text-[15px] font-semibold leading-tight truncate">${escapeHtml(isEdit ? txt.editShift : txt.addShift)}</h1>
            <p class="text-[12px] text-on-surface-variant tabular-nums truncate">${escapeHtml(currentWeek.name)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 relative">
          ${renderLangSwitcher(lang, langMenuOpen, 'right-12')}
          ${renderThemeButton(theme)}
        </div>
      </header>

      <main class="flex-1 px-4 pt-4 pb-6 flex flex-col gap-4">
        <form id="spa-shift-form" class="flex flex-col gap-4">
          <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <h2 class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.sourceRate)}</h2>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-semibold">${escapeHtml(txt.workplace)}</span>
              ${workplaces.length > 0 ? `
                <select id="sf-workplace" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary">
                  ${workplaces
                    .map(
                      (wp) => `<option value="${escapeHtml(wp)}" ${defaultWp === wp ? 'selected' : ''}>${escapeHtml(wp)} (${escapeHtml(formatMoney(state.settings.workplaceRates[wp] || 0, cur))}/h)</option>`
                    )
                    .join('')}
                </select>
              ` : `
                <input id="sf-workplace" type="text" required value="${escapeHtml(defaultWp)}" placeholder="${escapeHtml(txt.wpNamePh)}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary">
                <span class="text-[12px] text-on-surface-variant">${escapeHtml(txt.noWpHint)}</span>
              `}
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-semibold">${escapeHtml(txt.rate)}</span>
              <input id="sf-rate" inputmode="numeric" value="${escapeHtml(formatNumberInput(defaultRate))}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary">
            </label>
          </section>

          <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.schedule)}</h2>
              <span id="sf-overnight" ${overnight ? '' : 'hidden'} class="px-2 py-0.5 rounded-full bg-surface-container font-mono text-[12px] text-on-surface">${escapeHtml(txt.overnight)} +1d</span>
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="text-[13px] font-semibold">${escapeHtml(txt.day)}</span>
              <div class="grid grid-cols-7 gap-1" role="radiogroup">
                ${DAY_CODES.map(
                  (d) => `<button type="button" data-sf-day="${d}" class="min-h-[40px] rounded-full border text-[12px] font-semibold cursor-pointer transition-colors ${day === d ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">${DAY_LABELS[lang][d]}</button>`
                ).join('')}
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="text-[13px] font-semibold">${escapeHtml(txt.shiftType)}</span>
              <div class="grid grid-cols-4 gap-1.5" role="radiogroup">
                ${SHIFT_TYPES.map(
                  (tp) => `<button type="button" data-sf-type="${tp}" class="min-h-[40px] rounded-full border text-[12px] font-semibold cursor-pointer transition-colors ${type === tp ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">${escapeHtml(SHIFT_TYPE_LABELS[lang][tp])}</button>`
                ).join('')}
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <label class="flex flex-col gap-1.5">
                <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.start)}</span>
                <input id="sf-start" type="text" inputmode="numeric" value="${escapeHtml(start)}" class="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary">
              </label>
              <label class="flex flex-col gap-1.5">
                <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.end)}</span>
                <input id="sf-end" type="text" inputmode="numeric" value="${escapeHtml(end)}" class="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary">
              </label>
            </div>
          </section>

          <section class="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
            <button type="button" id="sf-extras-toggle" aria-expanded="${showExtras ? 'true' : 'false'}" class="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low transition-colors">
              <div>
                <span class="text-[13px] font-semibold">${escapeHtml(txt.extras)}</span>
                <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.extrasSub)}</p>
              </div>
              <span id="sf-extras-chevron" class="text-on-surface-variant transition-transform ${showExtras ? 'rotate-180' : ''}">${icon('chevronDown', 20)}</span>
            </button>

            <div id="sf-extras-body" ${showExtras ? '' : 'hidden'} class="px-4 pb-4 pt-3 border-t border-outline-variant/50 flex flex-col gap-3">
              <div class="flex flex-col gap-1.5">
                <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.otRate)}</span>
                <div class="grid grid-cols-4 gap-1.5">
                  ${[1, 1.25, 1.5, 2]
                    .map(
                      (ot) => `<button type="button" data-sf-ot="${ot}" class="min-h-10 rounded-full border font-mono text-[12px] tabular-nums cursor-pointer ${otRate === ot ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">${ot}x</button>`
                    )
                    .join('')}
                </div>
                <input id="sf-ot" type="hidden" value="${otRate}">
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <label class="flex flex-col gap-1">
                  <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.allowance)}</span>
                  <input id="sf-allowance" inputmode="numeric" value="${escapeHtml(formatNumberInput(allowance))}" class="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums">
                </label>
                <label class="flex flex-col gap-1">
                  <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.deduction)}</span>
                  <input id="sf-deduction" inputmode="numeric" value="${escapeHtml(formatNumberInput(deduction))}" class="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums">
                </label>
              </div>

              <label class="flex flex-col gap-1">
                <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.note)}</span>
                <input id="sf-note" type="text" value="${escapeHtml(note)}" placeholder="${escapeHtml(txt.notePh)}" class="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface">
              </label>
            </div>
          </section>

          <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex items-center justify-between gap-3">
            <div class="flex flex-col gap-0.5">
              <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.estPay)}</span>
              <span id="sf-preview-hours" class="font-mono text-[13px] tabular-nums">${escapeHtml(formatHoursLong(hours))}</span>
            </div>
            <p id="sf-preview-total" class="font-display text-[28px] font-bold leading-tight tabular-nums">${escapeHtml(formatMoney(previewEarned, cur))}</p>
          </article>

          <div class="grid grid-cols-3 gap-2.5 pt-1">
            ${isEdit ? `
              <button type="button" data-action="delete-shift" data-shift-id="${escapeHtml(editingShift.id)}" class="min-h-[44px] px-4 py-2.5 rounded-full border border-error/40 text-error text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer active:scale-[0.98]">
                ${escapeHtml(txt.delete)}
              </button>
            ` : `
              <button type="button" data-action="nav" data-to="dashboard" class="min-h-[44px] px-4 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:bg-surface-container active:scale-[0.98]">
                ${escapeHtml(txt.cancel)}
              </button>
            `}
            <button type="submit" class="col-span-2 min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-[0.98]">
              ${icon('check', 18)}
              <span>${escapeHtml(txt.saveShift)}</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  `;
}
