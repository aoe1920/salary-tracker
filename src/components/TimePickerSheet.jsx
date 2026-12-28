import React, { useEffect, useRef, useState } from 'react';
import { SheetModal } from '@/components/ui/primitives';

const ITEM_HEIGHT = 44;
const VIEW_HEIGHT = 220;
const VISIBLE_HALF = 3;
const SLOT_OFFSETS = Array.from({ length: VISIBLE_HALF * 2 + 1 }, (_, i) => i - VISIBLE_HALF);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n) {
  return String(n).padStart(2, '0');
}

function wrapIndex(index, length) {
  return ((index % length) + length) % length;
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

function WheelColumn({ items, initialValue, open, onChange, label }) {
  const length = items.length;
  const slotRefs = useRef([]);
  const posRef = useRef(0);
  const velRef = useRef(0);
  const rafRef = useRef(0);
  const lastFrameRef = useRef(0);
  const lastEmittedRef = useRef(-1);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
    velocity: 0
  });

  const stopAnim = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  };

  const renderPosition = (pos) => {
    const center = Math.round(pos);
    const wrappedCenter = wrapIndex(center, length);
    if (wrappedCenter !== lastEmittedRef.current) {
      lastEmittedRef.current = wrappedCenter;
      onChange(items[wrappedCenter]);
    }
    const centerY = VIEW_HEIGHT / 2;
    for (let i = 0; i < SLOT_OFFSETS.length; i += 1) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const slotIdx = center + SLOT_OFFSETS[i];
      const dist = slotIdx - pos;
      const absDist = Math.abs(dist);
      const y = centerY + dist * ITEM_HEIGHT - ITEM_HEIGHT / 2;
      const scale = Math.max(0.76, 1 - absDist * 0.095);
      const opacity = absDist < 0.45 ? 1 : Math.max(0.12, 0.72 - absDist * 0.24);
      const rotateX = Math.max(-52, Math.min(52, -dist * 18));
      const itemValue = items[wrapIndex(slotIdx, length)];
      el.textContent = pad2(itemValue);
      el.style.transform = `translate3d(0, ${y}px, 0) perspective(280px) rotateX(${rotateX}deg) scale(${scale})`;
      el.style.opacity = String(opacity);
      el.style.fontWeight = absDist < 0.45 ? '600' : '400';
      el.style.color = absDist < 0.45 ? 'var(--color-on-surface)' : 'var(--color-on-surface-variant)';
    }
  };

  const animateToTarget = (target) => {
    stopAnim();
    lastFrameRef.current = performance.now();
    const tick = (now) => {
      const dt = Math.min(40, Math.max(1, now - lastFrameRef.current));
      lastFrameRef.current = now;
      const diff = target - posRef.current;
      if (Math.abs(diff) < 0.002) {
        posRef.current = wrapIndex(target, length);
        renderPosition(posRef.current);
        rafRef.current = 0;
        return;
      }
      posRef.current += diff * (1 - Math.exp(-dt * 0.018));
      renderPosition(posRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const startInertia = (initialVelocity) => {
    stopAnim();
    velRef.current = Math.max(-0.095, Math.min(0.095, initialVelocity * 1.35));
    lastFrameRef.current = performance.now();
    let settling = false;
    let target = Math.round(posRef.current);

    const tick = (now) => {
      const dt = Math.min(40, Math.max(1, now - lastFrameRef.current));
      lastFrameRef.current = now;

      if (!settling) {
        posRef.current += velRef.current * dt;
        velRef.current *= Math.pow(0.9955, dt);
        if (Math.abs(velRef.current) < 0.0011) {
          settling = true;
          target = Math.round(posRef.current + velRef.current * 60);
        }
      } else {
        const diff = target - posRef.current;
        if (Math.abs(diff) < 0.002) {
          posRef.current = wrapIndex(target, length);
          renderPosition(posRef.current);
          rafRef.current = 0;
          return;
        }
        posRef.current += diff * (1 - Math.exp(-dt * 0.02));
      }

      renderPosition(posRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (!open) {
      stopAnim();
      return;
    }
    const idx = Math.max(0, items.indexOf(initialValue));
    posRef.current = idx;
    velRef.current = 0;
    lastEmittedRef.current = -1;
    renderPosition(idx);
    return stopAnim;
  }, [open, initialValue, items]);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    stopAnim();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const now = performance.now();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: now,
      moved: false,
      velocity: 0
    };
  };

  const handlePointerMove = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dy = e.clientY - st.lastY;
    const dt = Math.max(1, now - st.lastTime);
    if (!st.moved && Math.abs(e.clientY - st.startY) > 4) {
      st.moved = true;
    }
    const deltaItems = -dy / ITEM_HEIGHT;
    const instVel = deltaItems / dt;
    st.velocity = st.velocity * 0.35 + instVel * 0.65;
    st.lastY = e.clientY;
    st.lastTime = now;
    posRef.current += deltaItems;
    renderPosition(posRef.current);
  };

  const handlePointerEnd = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (!st.moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relY = e.clientY - rect.top - rect.height / 2;
      const stepOffset = Math.round(relY / ITEM_HEIGHT);
      const clampedOffset = Math.max(-2, Math.min(2, stepOffset));
      animateToTarget(Math.round(posRef.current) + clampedOffset);
      return;
    }
    const age = performance.now() - st.lastTime;
    const releaseVel = age > 90 ? 0 : st.velocity;
    if (Math.abs(releaseVel) > 0.0022) {
      startInertia(releaseVel);
    } else {
      animateToTarget(Math.round(posRef.current));
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    stopAnim();
    const dir = Math.sign(e.deltaY);
    if (dir === 0) return;
    posRef.current += dir * 0.55;
    renderPosition(posRef.current);
    animateToTarget(Math.round(posRef.current + dir * 0.45));
  };

  return (
    <div
      role="spinbutton"
      aria-label={label}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onWheel={handleWheel}
      className="relative flex-1 min-w-0 h-[220px] overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    >
      {SLOT_OFFSETS.map((offset, i) => (
        <span
          key={offset}
          ref={(el) => {
            slotRefs.current[i] = el;
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[44px] flex items-center justify-center font-mono text-[22px] tabular-nums will-change-transform"
        />
      ))}
    </div>
  );
}

export function TimePickerSheet({ open, title, value, doneLabel, onClose, onConfirm }) {
  const [initParts, setInitParts] = useState(() => parseTimeParts(value));
  const hourRef = useRef(initParts.hour);
  const minuteRef = useRef(initParts.minute);

  useEffect(() => {
    if (!open) return;
    const parts = parseTimeParts(value);
    setInitParts(parts);
    hourRef.current = parts.hour;
    minuteRef.current = parts.minute;
  }, [open, value]);

  return (
    <SheetModal open={open} onClose={onClose} align="bottom" className="gap-4">
      <div className="relative rounded-[16px] bg-surface-low border border-outline-variant/60 overflow-hidden px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[44px] rounded-[12px] bg-surface-container border border-outline-variant/60"
        />
        <div className="relative z-10 flex items-center gap-2">
          <WheelColumn
            items={HOURS}
            initialValue={initParts.hour}
            open={open}
            onChange={(val) => {
              hourRef.current = val;
            }}
            label={title}
          />
          <span aria-hidden="true" className="font-mono text-[22px] font-semibold text-on-surface-variant pb-0.5 select-none">
            :
          </span>
          <WheelColumn
            items={MINUTES}
            initialValue={initParts.minute}
            open={open}
            onChange={(val) => {
              minuteRef.current = val;
            }}
            label={title}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[68px] bg-gradient-to-b from-surface-low to-transparent z-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[68px] bg-gradient-to-t from-surface-low to-transparent z-20"
        />
      </div>

      <button
        type="button"
        onClick={() => onConfirm(`${pad2(hourRef.current)}:${pad2(minuteRef.current)}`)}
        className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
      >
        {doneLabel}
      </button>
    </SheetModal>
  );
}
