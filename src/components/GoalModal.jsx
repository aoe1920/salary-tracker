import React from 'react';
import { INPUT_CLASS, SelectField, SheetModal } from '@/components/ui/primitives';
import {
  GOAL_DAY_OPTIONS,
  formatDateDigitsInput,
  formatIsoToDisplay,
  formatNumberInput,
  parseNumericInput,
  parseSmartDate
} from '@/lib/core';

export function GoalModal({
  open,
  onClose,
  hasGoal,
  lang,
  txt,
  goalDays,
  setGoalDays,
  goalStart,
  setGoalStart,
  goalAmount,
  setGoalAmount,
  onSubmit,
  onDelete
}) {
  return (
    <SheetModal open={open} onClose={onClose} align="bottom">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.period}</span>
          <SelectField value={String(goalDays)} onChange={(e) => setGoalDays(Number(e.target.value))}>
            {GOAL_DAY_OPTIONS.map((days) => (
              <option key={days} value={String(days)}>
                {lang === 'en' ? `${days} days` : lang === 'ja' ? `${days}日間` : `${days} ngày`}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">
            {lang === 'en' ? 'Start date (DD/MM/YYYY)' : lang === 'ja' ? '開始日 (DD/MM/YYYY)' : 'Ngày bắt đầu (DD/MM/YYYY)'}
          </span>
          <input
            inputMode="numeric"
            required
            maxLength={10}
            value={goalStart}
            onChange={(e) => setGoalStart(formatDateDigitsInput(e.target.value))}
            onBlur={() => {
              const parsed = parseSmartDate(goalStart);
              if (parsed) setGoalStart(formatIsoToDisplay(parsed));
            }}
            placeholder="DD/MM/YYYY"
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.targetAmount}</span>
          <input
            inputMode="numeric"
            required
            value={goalAmount}
            onChange={(e) => setGoalAmount(formatNumberInput(parseNumericInput(e.target.value)))}
            placeholder="0"
            className={INPUT_CLASS}
          />
        </label>
        <footer className={hasGoal ? 'grid grid-cols-2 gap-3 pt-2' : 'pt-2'}>
          {hasGoal && (
            <button
              type="button"
              onClick={onDelete}
              className="min-h-[44px] px-4 py-2 rounded-full bg-error text-surface text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
            >
              {txt.delete}
            </button>
          )}
          <button
            type="submit"
            className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
          >
            {txt.saveGoal}
          </button>
        </footer>
      </form>
    </SheetModal>
  );
}
