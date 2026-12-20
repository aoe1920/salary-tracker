import { ChevronDown, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BottomSheet, Button, Input, Label } from '@/components/ui/primitives';
import {
  calculateHoursDiff,
  detectShiftType,
  formatHoursDecimal,
  formatMoney,
  formatNumberInput,
  getTodayDayCode,
  parseNumericInput,
  parseSmartTime
} from '@/lib/calculator';
import { DAY_LABELS, getText, SHIFT_TYPE_LABELS } from '@/lib/i18n';
import {
  DAY_CODES,
  SHIFT_TYPES,
  type AppSettings,
  type DayCode,
  type Shift,
  type ShiftType
} from '@/lib/types';
import { cn, createId } from '@/lib/utils';

interface ShiftSheetProps {
  open: boolean;
  editingShift: Shift | null;
  settings: AppSettings;
  onClose: () => void;
  onSave: (shift: Shift, isEdit: boolean) => void;
  onDelete: (shift: Shift) => void;
}

export function ShiftSheet({ open, editingShift, settings, onClose, onSave, onDelete }: ShiftSheetProps) {
  const txt = getText(settings.language);
  const [workplace, setWorkplace] = useState(settings.defaultWorkplace);
  const [rateText, setRateText] = useState('');
  const [day, setDay] = useState<DayCode>(getTodayDayCode());
  const [type, setType] = useState<ShiftType>('Tối');
  const [start, setStart] = useState('17:00');
  const [end, setEnd] = useState('21:00');
  const [allowanceText, setAllowanceText] = useState('');
  const [deductionText, setDeductionText] = useState('');
  const [otText, setOtText] = useState('1');
  const [note, setNote] = useState('');
  const [extrasOpen, setExtrasOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingShift) {
      setWorkplace(editingShift.workplace);
      const r = editingShift.rate ?? settings.workplaceRates[editingShift.workplace] ?? 0;
      setRateText(formatNumberInput(r));
      setDay(editingShift.day);
      setType(editingShift.type);
      setStart(editingShift.start);
      setEnd(editingShift.end);
      setAllowanceText(formatNumberInput(editingShift.allowance));
      setDeductionText(formatNumberInput(editingShift.deduction));
      setOtText(String(editingShift.otRate || 1));
      setNote(editingShift.note || '');
      setExtrasOpen(Boolean(editingShift.allowance || editingShift.deduction || editingShift.otRate !== 1 || editingShift.note));
    } else {
      const defWp = settings.defaultWorkplace;
      setWorkplace(defWp);
      setRateText(formatNumberInput(settings.workplaceRates[defWp] ?? 0));
      setDay(getTodayDayCode());
      setStart('17:00');
      setEnd('21:00');
      setType(detectShiftType('17:00'));
      setAllowanceText('');
      setDeductionText('');
      setOtText('1');
      setNote('');
      setExtrasOpen(false);
    }
  }, [open, editingShift, settings]);

  const parsedStart = parseSmartTime(start) ?? '17:00';
  const parsedEnd = parseSmartTime(end) ?? '21:00';
  const hours = calculateHoursDiff(parsedStart, parsedEnd, 0);
  const rate = parseNumericInput(rateText);
  const otRate = Math.max(0.1, Math.min(10, Number(otText.replace(',', '.')) || 1));
  const allowance = parseNumericInput(allowanceText);
  const deduction = parseNumericInput(deductionText);
  const estimated = Math.max(0, Math.round(hours * rate * otRate + allowance - deduction));

  const handleSubmit = () => {
    const finalStart = parseSmartTime(start) ?? '17:00';
    const finalEnd = parseSmartTime(end) ?? '21:00';
    const shift: Shift = {
      id: editingShift?.id ?? createId('shift'),
      day,
      type,
      workplace,
      start: finalStart,
      end: finalEnd,
      breakMinutes: editingShift?.breakMinutes ?? 0,
      hours: calculateHoursDiff(finalStart, finalEnd, editingShift?.breakMinutes ?? 0),
      rate,
      otRate,
      allowance,
      deduction,
      note: note.trim().slice(0, 240)
    };
    onSave(shift, Boolean(editingShift));
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingShift ? txt.editShift : txt.addShift}
      subtitle={`${parsedStart} – ${parsedEnd} · ${formatHoursDecimal(hours)}`}
      closeLabel={txt.close}
      footer={
        <div className="flex items-center gap-2">
          {editingShift ? (
            <Button
              variant="danger"
              size="icon"
              onClick={() => onDelete(editingShift)}
              aria-label={txt.deleteShift}
              className="w-11 h-11 shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          ) : null}
          <Button variant="primary" size="md" className="flex-1" onClick={handleSubmit}>
            {txt.saveShift}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="shift-wp">{txt.workplace}</Label>
            <select
              id="shift-wp"
              value={workplace}
              onChange={(e) => {
                const nextWp = e.target.value;
                setWorkplace(nextWp);
                setRateText(formatNumberInput(settings.workplaceRates[nextWp] ?? 0));
              }}
              className="w-full h-11 rounded-[12px] bg-[var(--surface-low)] border border-[var(--outline-variant)] px-3 text-[14px] text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            >
              {settings.workplaces.map((wp) => (
                <option key={wp} value={wp}>
                  {wp}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="shift-rate">{txt.hourlyRate}</Label>
            <Input
              id="shift-rate"
              inputMode="numeric"
              className="font-mono tabular-nums"
              value={rateText}
              onChange={(e) => setRateText(formatNumberInput(parseNumericInput(e.target.value)))}
              placeholder="25.000"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{txt.day}</Label>
          <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label={txt.day}>
            {DAY_CODES.map((d) => {
              const active = day === d;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDay(d)}
                  className={cn(
                    'h-10 rounded-full text-[12px] font-semibold border transition-colors duration-100 cursor-pointer',
                    active
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                      : 'bg-[var(--surface-low)] text-[var(--on-surface-variant)] border-[var(--outline-variant)]/60'
                  )}
                >
                  {DAY_LABELS[settings.language][d]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{txt.shiftType}</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {SHIFT_TYPES.map((st) => {
              const active = type === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setType(st)}
                  className={cn(
                    'h-9 rounded-full text-[12px] font-semibold border transition-colors duration-100 cursor-pointer',
                    active
                      ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)] border-[var(--primary)]/40'
                      : 'bg-[var(--surface-low)] text-[var(--on-surface-variant)] border-[var(--outline-variant)]/60'
                  )}
                >
                  {SHIFT_TYPE_LABELS[settings.language][st]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="shift-start">{txt.startTime}</Label>
            <Input
              id="shift-start"
              inputMode="numeric"
              className="font-mono tabular-nums"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              onBlur={() => {
                const p = parseSmartTime(start);
                if (p) {
                  setStart(p);
                  setType(detectShiftType(p));
                }
              }}
              placeholder="17:00"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="shift-end">{txt.endTime}</Label>
            <Input
              id="shift-end"
              inputMode="numeric"
              className="font-mono tabular-nums"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              onBlur={() => {
                const p = parseSmartTime(end);
                if (p) setEnd(p);
              }}
              placeholder="21:00"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExtrasOpen((v) => !v)}
          className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-[12px] bg-[var(--surface-low)] border border-[var(--outline-variant)]/70 text-[13px] font-semibold text-[var(--on-surface)] cursor-pointer"
        >
          <span>{txt.extras}</span>
          <ChevronDown className={cn('w-4 h-4 transition-transform duration-150', extrasOpen && 'rotate-180')} />
        </button>

        {extrasOpen ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="shift-allowance">{txt.allowance}</Label>
                <Input
                  id="shift-allowance"
                  inputMode="numeric"
                  className="font-mono tabular-nums"
                  value={allowanceText}
                  onChange={(e) => setAllowanceText(formatNumberInput(parseNumericInput(e.target.value)))}
                  placeholder="0"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="shift-deduction">{txt.deduction}</Label>
                <Input
                  id="shift-deduction"
                  inputMode="numeric"
                  className="font-mono tabular-nums"
                  value={deductionText}
                  onChange={(e) => setDeductionText(formatNumberInput(parseNumericInput(e.target.value)))}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="shift-ot">{txt.otMultiplier}</Label>
                <Input
                  id="shift-ot"
                  inputMode="decimal"
                  className="font-mono tabular-nums"
                  value={otText}
                  onChange={(e) => setOtText(e.target.value)}
                  placeholder="1"
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <Label htmlFor="shift-note">{txt.note}</Label>
                <Input
                  id="shift-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={txt.notePlaceholder}
                />
              </div>
            </div>
          </div>
        ) : null}

        <div className="rounded-[14px] bg-[var(--primary-container)]/55 border border-[var(--primary)]/20 px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-[var(--on-primary-container)]">{txt.previewTotal}</span>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-[12px] text-[var(--on-primary-container)]/80">{formatHoursDecimal(hours)}</span>
            <span className="text-[16px] font-bold text-[var(--on-primary-container)]">
              {formatMoney(estimated, settings.currency)}
            </span>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
