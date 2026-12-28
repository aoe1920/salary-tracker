import React, { memo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock } from 'lucide-react';
import { ChevronDown, ChevronUp } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import { GliderTabs, INPUT_CLASS, SelectField, SheetModal } from '@/components/ui/primitives';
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

export const ShiftFormView = memo(function ShiftFormView({
  open,
  state,
  editingShift,
  onClose,
  onSave,
  onDelete
}) {
  const activeShiftRef = useRef(editingShift);
  if (open) {
    activeShiftRef.current = editingShift;
  }
  const activeShift = open ? editingShift : activeShiftRef.current;

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
      className="h-[88dvh] max-h-[88dvh] flex flex-col overflow-hidden p-3 gap-3"
    >
      <ShiftFormBody
        key={activeShift?.id || 'new'}
        state={state}
        editingShift={activeShift}
        onSave={onSave}
        onDelete={onDelete}
      />
    </SheetModal>
  );
});

function ShiftFormBody({ state, editingShift, onSave, onDelete }) {
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const isEdit = Boolean(editingShift);
  const workplaces = state.settings.workplaces || [];

  const [init] = useState(() => {
    const wp = editingShift?.workplace || state.settings.defaultWorkplace || workplaces[0] || '';
    const rate = editingShift ? editingShift.rate : state.settings.workplaceRates[wp] || 0;
    const suggested = editingShift ? null : suggestDefaultShiftTimes(state, wp);
    return {
      workplace: wp,
      rateText: formatNumberInput(rate),
      day: editingShift?.day || getTodayDayCode(),
      type: editingShift?.type || suggested?.type || 'Evening',
      start: editingShift?.start || suggested?.start || '17:00',
      end: editingShift?.end || suggested?.end || '21:00',
      otRate: Number(editingShift?.otRate) || 1,
      allowanceText: formatNumberInput(Number(editingShift?.allowance) || 0),
      deductionText: formatNumberInput(Number(editingShift?.deduction) || 0),
      note: editingShift?.note || '',
      extrasOpen: Boolean(
        editingShift && (editingShift.otRate !== 1 || editingShift.allowance > 0 || editingShift.deduction > 0 || editingShift.note)
      )
    };
  });

  const [workplace, setWorkplace] = useState(init.workplace);
  const [rateText, setRateText] = useState(init.rateText);
  const [day, setDay] = useState(init.day);
  const [type, setType] = useState(init.type);
  const [start, setStart] = useState(init.start);
  const [end, setEnd] = useState(init.end);
  const [otRate, setOtRate] = useState(init.otRate);
  const [allowanceText, setAllowanceText] = useState(init.allowanceText);
  const [deductionText, setDeductionText] = useState(init.deductionText);
  const [note, setNote] = useState(init.note);
  const [extrasOpen, setExtrasOpen] = useState(init.extrasOpen);
  const [pickerField, setPickerField] = useState(null);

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
    <>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 gap-3">
        <div
          style={{ contain: 'layout style' }}
          className="flex-1 min-h-0 overflow-y-auto no-scrollbar touch-pan-y overscroll-contain flex flex-col gap-3"
        >
          <section className="shrink-0 p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex flex-col gap-3">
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
                    className={INPUT_CLASS}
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
                className={INPUT_CLASS}
              />
            </label>
          </section>

          <section className="shrink-0 p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex flex-col gap-3">
            <h2 className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.schedule}</h2>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{txt.day}</span>
              <GliderTabs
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
                size="sm"
                value={type}
                onChange={setType}
                className="w-full"
                options={SHIFT_TYPES.map((tp) => ({ value: tp, label: SHIFT_TYPE_LABELS[lang][tp] }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface-variant">{txt.start}</span>
                <button
                  type="button"
                  onClick={() => setPickerField('start')}
                  className={`${INPUT_CLASS} flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-container/60 transition-colors`}
                >
                  <span className="font-mono tabular-nums">{parsedStart}</span>
                  <Clock size={16} className="text-on-surface-variant shrink-0" />
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface-variant">{txt.end}</span>
                <button
                  type="button"
                  onClick={() => setPickerField('end')}
                  className={`${INPUT_CLASS} flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-container/60 transition-colors`}
                >
                  <span className="font-mono tabular-nums">{parsedEnd}</span>
                  <Clock size={16} className="text-on-surface-variant shrink-0" />
                </button>
              </div>
            </div>
          </section>

          <section className="shrink-0 rounded-[16px] bg-surface-low border border-outline-variant/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setExtrasOpen((v) => !v)}
              aria-expanded={extrasOpen}
              className="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low transition-colors"
            >
              <div>
                <span className="text-[13px] font-semibold">{txt.extras}</span>
                <p className="text-[12px] text-on-surface-variant">{txt.extrasSub}</p>
              </div>
              <span className="text-on-surface-variant shrink-0">
                <MorphIcon icon={extrasOpen ? ChevronUp : ChevronDown} size={20} strokeWidth={2} />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {extrasOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="px-3.5 pb-3.5 pt-3 border-t border-outline-variant/50 flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-semibold text-on-surface-variant">{txt.otRate}</span>
                      <GliderTabs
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
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[12px] font-semibold text-on-surface-variant">{txt.deduction}</span>
                        <input
                          inputMode="numeric"
                          value={deductionText}
                          onChange={(e) => setDeductionText(formatNumberInput(parseNumericInput(e.target.value)))}
                          placeholder="0"
                          className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

        </div>

        <div className="shrink-0 flex flex-col gap-3">
          <article className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.estPay}</span>
              <span className="font-mono text-[13px] tabular-nums">{formatHoursLong(hours)}</span>
            </div>
            <p className="font-display text-[26px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(previewEarned, cur)}</p>
          </article>

          <div className={isEdit ? 'grid grid-cols-2 gap-3' : ''}>
            {isEdit && (
              <button
                type="button"
                onClick={() => onDelete(editingShift)}
                className="min-h-[44px] px-4 py-2.5 rounded-full bg-error text-surface text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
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
        </div>
      </form>

      <TimePickerSheet
        open={Boolean(pickerField)}
        title={pickerField === 'end' ? txt.end : txt.start}
        value={pickerField === 'end' ? parsedEnd : parsedStart}
        doneLabel={txt.done}
        onClose={() => setPickerField(null)}
        onConfirm={(nextTime) => {
          if (pickerField === 'start') {
            setStart(nextTime);
            setType(detectShiftType(nextTime, parsedEnd));
          } else if (pickerField === 'end') {
            setEnd(nextTime);
            setType(detectShiftType(parsedStart, nextTime));
          }
          setPickerField(null);
        }}
      />
    </>
  );
}
