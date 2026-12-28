import React, { useEffect, useRef, useState } from 'react';
import { SheetModal } from '@/components/ui/primitives';

const ITEM_HEIGHT = 44;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseTimeParts(value) {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(String(value || '').trim());
  if (!match) return { hour: 0, minute: 0 };
  const rawHour = Number(match[1]);
  const rawMinute = Number(match[2]);
  return {
    hour: rawHour === 24 ? 0 : Math.max(0, Math.min(23, rawHour)),
    minute: Math.max(0, Math.min(59, rawMinute))
  };
}

function WheelColumn({ items, value, onChange, label }) {
  const listRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const idx = items.indexOf(value);
    if (idx < 0) return;
    const targetTop = idx * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 1) {
      el.scrollTop = targetTop;
    }
  }, [items, value]);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleScroll = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = listRef.current;
      if (!el) return;
      const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
      const next = items[idx];
      if (next !== value) onChange(next);
    });
  };

  return (
    <div className="relative flex-1 min-w-0">
      <div
        ref={listRef}
        role="listbox"
        aria-label={label}
        onScroll={handleScroll}
        className="h-[220px] overflow-y-auto snap-y snap-mandatory no-scrollbar touch-pan-y overscroll-contain py-[88px]"
      >
        {items.map((item) => {
          const active = item === value;
          return (
            <button
              key={item}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => {
                const el = listRef.current;
                const idx = items.indexOf(item);
                if (el && idx >= 0) {
                  el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
                }
                if (item !== value) onChange(item);
              }}
              className={`snap-center w-full h-[44px] flex items-center justify-center font-mono text-[22px] tabular-nums cursor-pointer select-none transition-colors duration-100 ${
                active ? 'font-semibold text-on-surface' : 'font-normal text-on-surface-variant/45'
              }`}
            >
              {pad2(item)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimePickerSheet({ open, title, value, doneLabel, onClose, onConfirm }) {
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (!open) return;
    const parts = parseTimeParts(value);
    setHour(parts.hour);
    setMinute(parts.minute);
  }, [open, value]);

  return (
    <SheetModal open={open} onClose={onClose} align="bottom" className="gap-4">
      <header className="flex items-center justify-between gap-3">
        <span className="text-[14px] font-semibold text-on-surface-variant">{title}</span>
        <span className="font-mono text-[22px] font-bold tabular-nums text-primary">
          {pad2(hour)}:{pad2(minute)}
        </span>
      </header>

      <div className="relative rounded-[16px] bg-surface-low border border-outline-variant/60 overflow-hidden px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[44px] rounded-[12px] bg-surface-container border border-outline-variant/60"
        />
        <div className="relative z-10 flex items-center gap-2">
          <WheelColumn items={HOURS} value={hour} onChange={setHour} label={title} />
          <span aria-hidden="true" className="font-mono text-[22px] font-semibold text-on-surface-variant pb-0.5 select-none">
            :
          </span>
          <WheelColumn items={MINUTES} value={minute} onChange={setMinute} label={title} />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[72px] bg-gradient-to-b from-surface-low to-transparent z-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-surface-low to-transparent z-20"
        />
      </div>

      <button
        type="button"
        onClick={() => onConfirm(`${pad2(hour)}:${pad2(minute)}`)}
        className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
      >
        {doneLabel}
      </button>
    </SheetModal>
  );
}
