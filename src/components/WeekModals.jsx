import React from 'react';
import { INPUT_CLASS, SheetModal } from '@/components/ui/primitives';
import {
  formatDateDigitsInput,
  formatHoursLong,
  formatIsoToDisplay,
  formatMoney,
  formatWeekName,
  getWeekTotals,
  parseSmartDate
} from '@/lib/core';

export function AllWeeksModal({ open, onClose, state, currentWeekId, lang, cur, txt, onSelectWeek }) {
  return (
    <SheetModal open={open} onClose={onClose} align="bottom">
      <div className="min-h-0 flex-1 overflow-y-auto touch-pan-y overscroll-contain flex flex-col gap-2 max-h-[60dvh] no-scrollbar">
        {[...state.weeks].reverse().map((w) => {
          const wt = getWeekTotals(w, state.settings);
          const active = w.id === currentWeekId;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onSelectWeek(w.id)}
              className={`w-full p-3.5 rounded-[14px] border flex items-center justify-between gap-2 text-left cursor-pointer ${active ? 'bg-primary-container/50 border-primary/50' : 'bg-surface-low border-outline-variant/60 hover:bg-surface-container'}`}
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold truncate">{formatWeekName(w, lang, state.weeks)}</p>
                <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                  {wt.shiftCount} {txt.shifts.toLowerCase()} · {formatHoursLong(wt.hours)}
                </p>
              </div>
              <span className="font-mono text-[13px] font-semibold tabular-nums shrink-0">{formatMoney(wt.salary, cur)}</span>
            </button>
          );
        })}
      </div>
    </SheetModal>
  );
}

export function EditWeekModal({ open, onClose, ewStart, setEwStart, onSubmit, txt }) {
  return (
    <SheetModal open={open} onClose={onClose} align="bottom">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.weekStart}</span>
          <input
            inputMode="numeric"
            required
            maxLength={10}
            value={ewStart}
            onChange={(e) => setEwStart(formatDateDigitsInput(e.target.value))}
            onBlur={() => {
              const parsed = parseSmartDate(ewStart);
              if (parsed) setEwStart(formatIsoToDisplay(parsed));
            }}
            placeholder="DD/MM/YYYY"
            className={INPUT_CLASS}
          />
        </label>
        <footer className="pt-1">
          <button
            type="submit"
            className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
          >
            {txt.saveWeek}
          </button>
        </footer>
      </form>
    </SheetModal>
  );
}
