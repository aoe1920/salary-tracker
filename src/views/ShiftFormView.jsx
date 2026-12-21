import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import { GliderTabs, SelectField, ThemeToggleButton } from '@/components/ui/primitives';
import {
  DAY_CODES,
  SHIFT_TYPES,
  calculateHoursDiff,
  createId,
  detectShiftType,
  formatHoursLong,
  formatMoney,
  formatNumberInput,
  formatWeekName,
  getShiftEarnings,
  getTodayDayCode,
  parseNumericInput,
  parseSmartTime,
  suggestDefaultShiftTimes
} from '@/lib/core';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '@/lib/i18n';

export function ShiftFormView({
  state,
  currentWeek,
  editingShift,
  theme,
  onToggleTheme,
  onCancel,
  onSave,
  onDelete
}) {
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const isEdit = Boolean(editingShift);
  const workplaces = state.settings.workplaces || [];
  const initWp = editingShift?.workplace || state.settings.defaultWorkplace || workplaces[0] || '';
  const initRate = editingShift ? editingShift.rate : state.settings.workplaceRates[initWp] || 0;
  const [suggested] = useState(() => (editingShift ? null : suggestDefaultShiftTimes(state, initWp)));

  const [workplace, setWorkplace] = useState(initWp);
  const [rateText, setRateText] = useState(formatNumberInput(initRate));
  const [day, setDay] = useState(editingShift?.day || getTodayDayCode());
  const [type, setType] = useState(editingShift?.type || suggested?.type || 'Evening');
  const [start, setStart] = useState(editingShift?.start || suggested?.start || '17:00');
  const [end, setEnd] = useState(editingShift?.end || suggested?.end || '21:00');
  const [otRate, setOtRate] = useState(Number(editingShift?.otRate) || 1);
  const [allowanceText, setAllowanceText] = useState(formatNumberInput(Number(editingShift?.allowance) || 0));
  const [deductionText, setDeductionText] = useState(formatNumberInput(Number(editingShift?.deduction) || 0));
  const [note, setNote] = useState(editingShift?.note || '');
  const [extrasOpen, setExtrasOpen] = useState(
    Boolean(editingShift && (editingShift.otRate !== 1 || editingShift.allowance > 0 || editingShift.deduction > 0 || editingShift.note))
  );

  const parsedStart = parseSmartTime(start) || '17:00';
  const parsedEnd = parseSmartTime(end) || '21:00';
  const rate = parseNumericInput(rateText);
  const allowance = parseNumericInput(allowanceText);
  const deduction = parseNumericInput(deductionText);
  const { hours, overnight } = calculateHoursDiff(parsedStart, parsedEnd, 0);
  const previewEarned = getShiftEarnings(
    { hours, rate, otRate, allowance, deduction, workplace },
    state.settings
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanWp = String(workplace || '').trim() || 'General';
    onSave({
      id: editingShift?.id || createId('shift'),
      day,
      type,
      workplace: cleanWp,
      start: parsedStart,
      end: parsedEnd,
      breakMinutes: 0,
      hours,
      rate,
      otRate,
      allowance,
      deduction,
      note: String(note || '').trim().slice(0, 240)
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe"
    >
      <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-outline-variant/60 px-3 pt-safe pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            aria-label={txt.back}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95"
          >
            <ArrowLeft size={19} />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-[15px] font-semibold leading-tight truncate">
              {isEdit ? txt.editShift : txt.addShift}
            </h1>
            <p className="text-[12px] text-on-surface-variant tabular-nums truncate">{formatWeekName(currentWeek, lang, state.weeks)}</p>
          </div>
        </div>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex-1 px-3 pt-3 pb-6 flex flex-col gap-3">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <h2 className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.sourceRate}</h2>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{txt.workplace}</span>
              {workplaces.length > 0 ? (
                <SelectField
                  value={workplace}
                  onChange={(e) => {
                    const nextWp = e.target.value;
                    setWorkplace(nextWp);
                    setRateText(formatNumberInput(state.settings.workplaceRates[nextWp] || 0));
                  }}
                >
                  {workplaces.map((wp) => (
                    <option key={wp} value={wp}>
                      {wp} ({formatMoney(state.settings.workplaceRates[wp] || 0, cur)}/h)
                    </option>
                  ))}
                </SelectField>
              ) : (
                <>
                  <input
                    type="text"
                    required
                    value={workplace}
                    onChange={(e) => setWorkplace(e.target.value)}
                    placeholder={txt.wpNamePh}
                    className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-[12px] text-on-surface-variant">{txt.noWpHint}</span>
                </>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{txt.rate}</span>
              <input
                inputMode="numeric"
                value={rateText}
                onChange={(e) => setRateText(formatNumberInput(parseNumericInput(e.target.value)))}
                placeholder="0"
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </section>

          <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.schedule}</h2>
              {overnight && (
                <span className="px-2 py-0.5 rounded-full bg-surface-container font-mono text-[12px] text-on-surface">
                  {txt.overnight} +1d
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{txt.day}</span>
              <GliderTabs
                layoutId="shift-day-glider"
                variant="primary"
                size="sm"
                value={day}
                onChange={setDay}
                className="w-full"
                options={DAY_CODES.map((d) => ({ value: d, label: DAY_LABELS[lang][d] }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{txt.shiftType}</span>
              <GliderTabs
                layoutId="shift-type-glider"
                variant="primary"
                size="sm"
                value={type}
                onChange={setType}
                className="w-full"
                options={SHIFT_TYPES.map((tp) => ({ value: tp, label: SHIFT_TYPE_LABELS[lang][tp] }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface-variant">{txt.start}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={start}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStart(val);
                    const p = parseSmartTime(val);
                    if (p) setType(detectShiftType(p === '24:00' ? '00:00' : p, parseSmartTime(end)));
                  }}
                  onBlur={() => {
                    const p = parseSmartTime(start) || editingShift?.start || '17:00';
                    const normalized = p === '24:00' ? '00:00' : p;
                    setStart(normalized);
                    setType(detectShiftType(normalized, parseSmartTime(end) || editingShift?.end || '21:00'));
                  }}
                  placeholder="HH:MM"
                  className="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface-variant">{txt.end}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={end}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEnd(val);
                    const pEnd = parseSmartTime(val);
                    const pStart = parseSmartTime(start);
                    if (pStart && pEnd) {
                      setType(detectShiftType(pStart === '24:00' ? '00:00' : pStart, pEnd));
                    }
                  }}
                  onBlur={() => {
                    const p = parseSmartTime(end) || editingShift?.end || '21:00';
                    setEnd(p);
                    const pStart = parseSmartTime(start) || editingShift?.start || '17:00';
                    setType(detectShiftType(pStart === '24:00' ? '00:00' : pStart, p));
                  }}
                  placeholder="HH:MM"
                  className="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
          </section>

          <section className="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setExtrasOpen((v) => !v)}
              aria-expanded={extrasOpen}
              className="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low transition-colors"
            >
              <div>
                <span className="text-[13px] font-semibold">{txt.extras}</span>
                <p className="text-[12px] text-on-surface-variant">{txt.extrasSub}</p>
              </div>
              <ChevronDown size={20} className={`text-on-surface-variant transition-transform duration-200 ${extrasOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence initial={false}>
              {extrasOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-3 border-t border-outline-variant/50 flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-semibold text-on-surface-variant">{txt.otRate}</span>
                      <GliderTabs
                        layoutId="shift-ot-glider"
                        variant="primary"
                        size="sm"
                        value={otRate}
                        onChange={setOtRate}
                        className="w-full"
                        options={[1, 1.25, 1.5, 2].map((ot) => ({ value: ot, label: `${ot}x` }))}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1">
                        <span className="text-[12px] font-semibold text-on-surface-variant">{txt.allowance}</span>
                        <input
                          inputMode="numeric"
                          value={allowanceText}
                          onChange={(e) => setAllowanceText(formatNumberInput(parseNumericInput(e.target.value)))}
                          placeholder="0"
                          className="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[12px] font-semibold text-on-surface-variant">{txt.deduction}</span>
                        <input
                          inputMode="numeric"
                          value={deductionText}
                          onChange={(e) => setDeductionText(formatNumberInput(parseNumericInput(e.target.value)))}
                          placeholder="0"
                          className="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface tabular-nums"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-[12px] font-semibold text-on-surface-variant">{txt.note}</span>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={txt.notePh}
                        className="min-h-[44px] px-3 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface"
                      />
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.estPay}</span>
              <span className="font-mono text-[13px] tabular-nums">{formatHoursLong(hours)}</span>
            </div>
            <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(previewEarned, cur)}</p>
          </article>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {isEdit ? (
              <button
                type="button"
                onClick={() => onDelete(editingShift)}
                className="min-h-[44px] px-4 py-2.5 rounded-full border border-error/40 text-error text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer active:scale-[0.98]"
              >
                {txt.delete}
              </button>
            ) : (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] px-4 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:bg-surface-container active:scale-[0.98]"
              >
                {txt.cancel}
              </button>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-[0.98]"
            >
              <Check size={18} strokeWidth={2.2} />
              <span>{txt.saveShift}</span>
            </button>
          </div>
        </form>
      </main>
    </motion.div>
  );
}
