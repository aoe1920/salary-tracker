import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { GliderTabs, SelectField, SheetModal } from '@/components/ui/primitives';
import {
  DAY_CODES,
  SHIFT_TYPES,
  calculateHoursDiff,
  createId,
  detectShiftType,
  formatHoursLong,
  formatMoney,
  formatNumberInput,
  getShiftEarnings,
  getTodayDayCode,
  parseNumericInput,
  parseSmartTime,
  suggestDefaultShiftTimes
} from '@/lib/core';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '@/lib/i18n';

export function ShiftFormView({
  open,
  state,
  editingShift,
  onClose,
  onSave,
  onDelete
}) {
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const isEdit = Boolean(editingShift);
  const workplaces = state.settings.workplaces || [];

  const [workplace, setWorkplace] = useState('');
  const [rateText, setRateText] = useState('0');
  const [day, setDay] = useState(getTodayDayCode());
  const [type, setType] = useState('Evening');
  const [start, setStart] = useState('17:00');
  const [end, setEnd] = useState('21:00');
  const [otRate, setOtRate] = useState(1);
  const [allowanceText, setAllowanceText] = useState('0');
  const [deductionText, setDeductionText] = useState('0');
  const [note, setNote] = useState('');
  const [extrasOpen, setExtrasOpen] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!open) return;
    const currentState = stateRef.current;
    const wpList = currentState.settings.workplaces || [];
    const initWp = editingShift?.workplace || currentState.settings.defaultWorkplace || wpList[0] || '';
    const initRate = editingShift ? editingShift.rate : currentState.settings.workplaceRates[initWp] || 0;
    const suggested = editingShift ? null : suggestDefaultShiftTimes(currentState, initWp);
    setWorkplace(initWp);
    setRateText(formatNumberInput(initRate));
    setDay(editingShift?.day || getTodayDayCode());
    setType(editingShift?.type || suggested?.type || 'Evening');
    setStart(editingShift?.start || suggested?.start || '17:00');
    setEnd(editingShift?.end || suggested?.end || '21:00');
    setOtRate(Number(editingShift?.otRate) || 1);
    setAllowanceText(formatNumberInput(Number(editingShift?.allowance) || 0));
    setDeductionText(formatNumberInput(Number(editingShift?.deduction) || 0));
    setNote(editingShift?.note || '');
    setExtrasOpen(
      Boolean(editingShift && (editingShift.otRate !== 1 || editingShift.allowance > 0 || editingShift.deduction > 0 || editingShift.note))
    );
  }, [open, editingShift]);

  const parsedStart = parseSmartTime(start) || '17:00';
  const parsedEnd = parseSmartTime(end) || '21:00';
  const rate = parseNumericInput(rateText);
  const allowance = parseNumericInput(allowanceText);
  const deduction = parseNumericInput(deductionText);
  const { hours } = calculateHoursDiff(parsedStart, parsedEnd, 0);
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
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
      title={isEdit ? txt.editShift : txt.addShift}
      className="max-h-[90dvh] p-4 gap-3"
    >
      <form onSubmit={handleSubmit} className="overflow-y-auto no-scrollbar overscroll-contain flex flex-col gap-3 pb-1">
        <section className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex flex-col gap-3">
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

          <section className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex flex-col gap-3">
            <h2 className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.schedule}</h2>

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

          <section className="rounded-[16px] bg-surface-low border border-outline-variant/60 overflow-hidden">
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

          <article className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.estPay}</span>
              <span className="font-mono text-[13px] tabular-nums">{formatHoursLong(hours)}</span>
            </div>
            <p className="font-display text-[26px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(previewEarned, cur)}</p>
          </article>

          <div className={isEdit ? 'grid grid-cols-2 gap-3 pt-1' : 'pt-1'}>
            {isEdit && (
              <button
                type="button"
                onClick={() => onDelete(editingShift)}
                className="min-h-[44px] px-4 py-2.5 rounded-full border border-error/40 text-error text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer active:scale-[0.98]"
              >
                {txt.delete}
              </button>
            )}
            <button
              type="submit"
              className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
            >
              <span>{txt.saveShift}</span>
            </button>
          </div>
      </form>
    </SheetModal>
  );
}
