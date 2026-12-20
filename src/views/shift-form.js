import {
  calculateHoursDiff,
  DAY_CODES,
  escapeHtml,
  formatMoney,
  formatNumberInput,
  getTodayDayCode,
  SHIFT_TYPES
} from '../lib/core.js';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

export function renderShiftForm(ctx) {
  const { state, editingShift } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const wps = state.settings.workplaces;
  const defWp = editingShift?.workplace || state.settings.defaultWorkplace || wps[0] || '';
  const defRate = editingShift?.rate ?? state.settings.workplaceRates[defWp] ?? 0;
  const defDay = editingShift?.day || getTodayDayCode();
  const defType = editingShift?.type || 'Evening';
  const defStart = editingShift?.start || '17:00';
  const defEnd = editingShift?.end || '21:00';
  const { hours, overnight } = calculateHoursDiff(defStart, defEnd, 0);
  const est = Math.max(0, Math.round(hours * defRate * (editingShift?.otRate || 1) + (editingShift?.allowance || 0) - (editingShift?.deduction || 0)));
  const extrasOpen = Boolean(editingShift && (editingShift.otRate !== 1 || editingShift.allowance > 0 || editingShift.deduction > 0 || editingShift.note));

  return `
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60 flex items-center gap-3">
        <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon('arrowLeft', 18)}
        </button>
        <h1 class="font-display text-[18px] font-bold flex-1 truncate">${escapeHtml(editingShift ? txt.editShift : txt.addShift)}</h1>
        ${editingShift ? `
          <button type="button" data-action="delete-shift" data-shift-id="${escapeHtml(editingShift.id)}" aria-label="${escapeHtml(txt.deleteShift)}" class="w-10 h-10 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center cursor-pointer shrink-0">
            ${icon('trash2', 17)}
          </button>
        ` : ''}
      </header>

      <form id="spa-shift-form" class="flex-1 px-4 py-4 flex flex-col gap-4 pb-[110px]">
        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
          <div class="flex flex-col gap-1.5">
            <label for="sf-workplace" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.workplace)}</label>
            ${wps.length > 0 ? `
              <select id="sf-workplace" class="w-full h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3 text-[14px] outline-none focus:border-primary">
                ${wps.map((wp) => `<option value="${escapeHtml(wp)}" ${wp === defWp ? 'selected' : ''}>${escapeHtml(wp)}</option>`).join('')}
              </select>
            ` : `
              <input id="sf-workplace" type="text" value="${escapeHtml(defWp)}" placeholder="${escapeHtml(txt.noWpHint)}" class="w-full h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:border-primary" required />
            `}
          </div>

          <div class="flex flex-col gap-1.5">
            <label for="sf-rate" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.rate)}</label>
            <input id="sf-rate" inputmode="numeric" value="${escapeHtml(formatNumberInput(defRate))}" placeholder="25.000" class="w-full h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:border-primary" />
          </div>
        </div>

        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3.5">
          <div class="flex flex-col gap-1.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.day)}</span>
            <div class="grid grid-cols-7 gap-1" id="sf-day-group">
              ${DAY_CODES.map((d) => `<button type="button" data-sf-day="${d}" class="h-10 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors ${d === defDay ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">${DAY_LABELS[lang][d]}</button>`).join('')}
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.shiftType)}</span>
            <div class="grid grid-cols-4 gap-1.5" id="sf-type-group">
              ${SHIFT_TYPES.map((st) => `<button type="button" data-sf-type="${st}" class="h-9 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors ${st === defType ? 'bg-primary-container text-on-primary-container border-primary/40' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">${SHIFT_TYPE_LABELS[lang][st]}</button>`).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div class="flex flex-col gap-1.5">
              <label for="sf-start" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.start)}</label>
              <input id="sf-start" inputmode="numeric" value="${escapeHtml(defStart)}" placeholder="17:00" class="w-full h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:border-primary" required />
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="sf-end" class="flex items-center justify-between text-[12px] font-semibold text-on-surface-variant">
                <span>${escapeHtml(txt.end)}</span>
                <span id="sf-overnight" ${overnight ? '' : 'hidden'} class="text-[10px] px-1.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container">${escapeHtml(txt.overnight)}</span>
              </label>
              <input id="sf-end" inputmode="numeric" value="${escapeHtml(defEnd)}" placeholder="21:00" class="w-full h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:border-primary" required />
            </div>
          </div>
        </div>

        <div class="rounded-[16px] bg-surface border border-outline-variant/80 overflow-hidden">
          <button type="button" id="sf-extras-toggle" class="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold cursor-pointer">
            <span>${escapeHtml(txt.extras)}</span>
            <span id="sf-extras-chevron" class="transition-transform ${extrasOpen ? 'rotate-180' : ''}">${icon('chevronDown', 16)}</span>
          </button>
          <div id="sf-extras-body" ${extrasOpen ? '' : 'hidden'} class="px-4 pb-4 flex flex-col gap-3 border-t border-outline-variant/50 pt-3">
            <div class="grid grid-cols-2 gap-2.5">
              <div class="flex flex-col gap-1">
                <label for="sf-allowance" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.allowance)}</label>
                <input id="sf-allowance" inputmode="numeric" value="${escapeHtml(formatNumberInput(editingShift?.allowance || 0))}" placeholder="0" class="w-full h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 font-mono text-[13px] tabular-nums outline-none focus:border-primary" />
              </div>
              <div class="flex flex-col gap-1">
                <label for="sf-deduction" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.deduction)}</label>
                <input id="sf-deduction" inputmode="numeric" value="${escapeHtml(formatNumberInput(editingShift?.deduction || 0))}" placeholder="0" class="w-full h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 font-mono text-[13px] tabular-nums outline-none focus:border-primary" />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2.5">
              <div class="flex flex-col gap-1">
                <label for="sf-ot" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.otRate)}</label>
                <input id="sf-ot" inputmode="decimal" value="${escapeHtml(String(editingShift?.otRate || 1))}" class="w-full h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 font-mono text-[13px] tabular-nums outline-none focus:border-primary" />
              </div>
              <div class="col-span-2 flex flex-col gap-1">
                <label for="sf-note" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.note)}</label>
                <input id="sf-note" type="text" value="${escapeHtml(editingShift?.note || '')}" placeholder="${escapeHtml(txt.notePh)}" class="w-full h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 text-[13px] outline-none focus:border-primary" />
              </div>
            </div>
          </div>
        </div>

        <div class="rounded-[14px] bg-primary-container/60 border border-primary/20 px-4 py-3 flex items-center justify-between">
          <span class="text-[13px] font-semibold text-on-primary-container">${escapeHtml(txt.estPay)}</span>
          <div class="flex items-center gap-2 font-mono tabular-nums text-on-primary-container">
            <span id="sf-preview-hours" class="text-[12px] opacity-80">${hours.toFixed(1)}h</span>
            <span id="sf-preview-total" class="text-[16px] font-bold">${escapeHtml(formatMoney(est, cur))}</span>
          </div>
        </div>

        <div class="fixed bottom-0 left-0 right-0 z-30 flex justify-center px-4 pb-safe pointer-events-none">
          <div class="w-full max-w-[398px] pointer-events-auto">
            <button type="submit" class="w-full h-12 rounded-full bg-primary text-on-primary font-semibold text-[15px] shadow-md cursor-pointer active:scale-[0.98]">${escapeHtml(txt.saveShift)}</button>
          </div>
        </div>
      </form>
    </div>
  `;
}
