import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { AlertCircle, BarChart3, Check, ChevronDown, Home, User, X } from 'lucide-react';
import { Eye, EyeOff, Moon, Sun } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import appLogo from '@/assets/logo.png';
import { cn } from '@/lib/utils';

export const INPUT_CLASS = 'w-full h-[44px] px-3.5 rounded-[12px] bg-surface-low border border-outline-variant font-sans text-[14px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary';

export function FlagIcon({ lang, className = 'w-5 h-3.5 rounded-[3px] shrink-0' }) {
  if (lang === 'vi') {
    return (
      <svg viewBox="0 0 30 20" className={cn(className, 'ring-1 ring-black/10 dark:ring-white/15')} aria-hidden="true">
        <rect width="30" height="20" fill="#DA251D" />
        <polygon
          fill="#FFCD00"
          points="15,4.2 16.5,8.9 21.4,8.9 17.4,11.7 18.9,16.4 15,13.5 11.1,16.4 12.6,11.7 8.6,8.9 13.5,8.9"
        />
      </svg>
    );
  }
  if (lang === 'ja') {
    return (
      <svg viewBox="0 0 30 20" className={cn(className, 'ring-1 ring-black/10 dark:ring-white/15')} aria-hidden="true">
        <rect width="30" height="20" fill="#FFFFFF" />
        <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 20" className={cn(className, 'ring-1 ring-black/10 dark:ring-white/15')} aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF" />
      <rect y="0" width="30" height="1.54" fill="#B22234" />
      <rect y="3.08" width="30" height="1.54" fill="#B22234" />
      <rect y="6.15" width="30" height="1.54" fill="#B22234" />
      <rect y="9.23" width="30" height="1.54" fill="#B22234" />
      <rect y="12.31" width="30" height="1.54" fill="#B22234" />
      <rect y="15.38" width="30" height="1.54" fill="#B22234" />
      <rect y="18.46" width="30" height="1.54" fill="#B22234" />
      <rect width="12" height="10.77" fill="#3C3B6E" />
      <g fill="#FFFFFF">
        <circle cx="1.8" cy="1.9" r="0.52" />
        <circle cx="4.6" cy="1.9" r="0.52" />
        <circle cx="7.4" cy="1.9" r="0.52" />
        <circle cx="10.2" cy="1.9" r="0.52" />
        <circle cx="3.2" cy="4.2" r="0.52" />
        <circle cx="6" cy="4.2" r="0.52" />
        <circle cx="8.8" cy="4.2" r="0.52" />
        <circle cx="1.8" cy="6.5" r="0.52" />
        <circle cx="4.6" cy="6.5" r="0.52" />
        <circle cx="7.4" cy="6.5" r="0.52" />
        <circle cx="10.2" cy="6.5" r="0.52" />
        <circle cx="3.2" cy="8.8" r="0.52" />
        <circle cx="6" cy="8.8" r="0.52" />
        <circle cx="8.8" cy="8.8" r="0.52" />
      </g>
    </svg>
  );
}

export function GliderTabs({ options, value, onChange, className, size = 'md' }) {
  const [thumbRef, animateThumb] = useAnimate();
  const activeIndex = Math.max(0, options.findIndex((opt) => opt.value === value));

  const playSlime = (isSameTab) => {
    const el = thumbRef.current;
    if (!el) return;
    if (isSameTab) {
      animateThumb(
        el,
        { scaleX: [1, 1.09, 0.95, 1], scaleY: [1, 0.86, 1.07, 1] },
        { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      );
      return;
    }
    animateThumb(
      el,
      { scaleX: [1, 1.14, 0.97, 1], scaleY: [1, 0.88, 1.04, 1] },
      { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
    );
  };

  return (
    <div
      role="tablist"
      className={cn(
        'relative p-1 rounded-full bg-surface-container border border-outline-variant/60 glider-track inline-grid',
        className
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
        <span
          aria-hidden="true"
          style={{
            width: `calc((100% - 8px) / ${options.length})`,
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
          className="pointer-events-none absolute top-1 bottom-1 left-1 transform-gpu"
        >
          <span
            ref={thumbRef}
            className="block w-full h-full rounded-full bg-primary glider-thumb-primary transform-gpu"
          />
        </span>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel || (typeof opt.label === 'string' ? opt.label : undefined)}
            onClick={() => {
              if (active) {
                playSlime(true);
                return;
              }
              onChange(opt.value);
              playSlime(false);
            }}
            className={cn(
              'relative z-10 rounded-full font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 select-none text-[12px]',
              size === 'sm' ? 'min-h-8 px-2.5' : 'min-h-9 px-3',
              active
                ? 'text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

const DIGIT_REEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function RollingText({ value, className }) {
  const chars = Array.from(String(value ?? ''));
  const len = chars.length;

  return (
    <span className={cn('inline-flex items-baseline whitespace-nowrap tabular-nums leading-[1.15]', className)}>
      {chars.map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        const slotKey = `r-${len - 1 - idx}`;
        if (!isDigit) {
          return (
            <span key={`${slotKey}-${ch}`} className="inline-block whitespace-pre">
              {ch}
            </span>
          );
        }
        const digit = Number(ch);
        return (
          <span
            key={slotKey}
            className="relative inline-block h-[1.15em] leading-[1.15em] overflow-hidden align-baseline"
          >
            <span aria-hidden="true" className="invisible inline-block select-none">
              8
            </span>
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(0, -${digit * 10}%, 0)`,
                transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
              className="absolute left-0 top-0 flex flex-col items-center w-full"
            >
              {DIGIT_REEL.map((n) => (
                <span key={n} className="block h-[1.15em] leading-[1.15em]">
                  {n}
                </span>
              ))}
            </span>
            <span className="sr-only">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

function HeaderLogoButton() {
  const [logoRef, animateLogo] = useAnimate();
  const [sheenRef, animateSheen] = useAnimate();
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);
  const flipSignRef = useRef(1);
  const spinDegRef = useRef(0);

  const handleClick = () => {
    const now = Date.now();
    if (now - lastTapRef.current > 1800) tapCountRef.current = 0;
    lastTapRef.current = now;
    tapCountRef.current += 1;
    flipSignRef.current = -flipSignRef.current;
    const sign = flipSignRef.current;
    const isFlip = tapCountRef.current >= 5;

    if (isFlip) {
      tapCountRef.current = 0;
      spinDegRef.current += 360 * sign;
      if (logoRef.current) {
        animateLogo(
          logoRef.current,
          { rotateY: spinDegRef.current, y: [0, -4, 0] },
          {
            rotateY: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
            y: { duration: 0.44, ease: [0.22, 1, 0.36, 1] }
          }
        );
      }
      if (sheenRef.current) {
        animateSheen(
          sheenRef.current,
          { x: ['-130%', '140%'], opacity: [0, 0.85, 0] },
          { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
        );
      }
      return;
    }

    if (logoRef.current) {
      animateLogo(
        logoRef.current,
        { rotateY: [spinDegRef.current, spinDegRef.current + 18 * sign, spinDegRef.current] },
        { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      );
    }
    if (sheenRef.current) {
      animateSheen(
        sheenRef.current,
        { x: ['-130%', '140%'], opacity: [0, 0.6, 0] },
        { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Salary Tracker"
      data-app-logo="header"
      style={{ perspective: 420 }}
      className="relative w-9 h-9 shrink-0 cursor-pointer focus:outline-none select-none overflow-visible"
    >
      <motion.span
        ref={logoRef}
        className="relative block w-9 h-9 rounded-[10px] overflow-hidden will-change-transform transform-gpu"
      >
        <img src={appLogo} alt="" className="w-full h-full object-cover pointer-events-none" />
        <span
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/75 to-transparent opacity-0 will-change-transform"
        />
      </motion.span>
    </button>
  );
}

export function TabHeader({ title, subtitle, theme, onToggleTheme, logoHidden = false }) {
  return (
    <header className="sticky top-0 z-20 mx-auto w-full max-w-[430px] bg-bg/85 backdrop-blur-md border-b border-x border-outline-variant/60 border-x-outline-variant/40 px-3 pt-safe pb-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {logoHidden ? (
          <div data-app-logo="header" className="w-9 h-9 rounded-[10px] shrink-0" aria-hidden="true" />
        ) : (
          <HeaderLogoButton />
        )}
        <div className="min-w-0">
          <h1 className={`font-display font-semibold leading-tight truncate ${subtitle ? 'text-[16px]' : 'text-[18px]'}`}>{title}</h1>
          {subtitle && (
            <p className="text-[12px] text-on-surface-variant tabular-nums truncate">{subtitle}</p>
          )}
        </div>
      </div>
      <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
    </header>
  );
}

export function ThemeToggleButton({ theme, onToggle }) {
  return (
    <button
      type="button"
      onClick={(e) => onToggle?.(e)}
      aria-label="Toggle theme"
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface border border-outline-variant shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 transition-transform overflow-hidden"
    >
      <MorphIcon icon={theme === 'dark' ? Sun : Moon} size={18} strokeWidth={1.9} />
    </button>
  );
}

export function PasswordToggleIcon({ visible }) {
  return <MorphIcon icon={visible ? EyeOff : Eye} size={18} strokeWidth={1.9} />;
}

export function PasswordField({ className, value, autoComplete, onScroll, onCopy, onCut, ...props }) {
  const [visible, setVisible] = useState(false);
  const [animPhase, setAnimPhase] = useState(null);
  const [animKey, setAnimKey] = useState(0);
  const timerRef = useRef(null);
  const overlayRef = useRef(null);
  const textValue = value == null ? '' : String(value);
  const chars = Array.from(textValue);
  const isAnimating = Boolean(animPhase && chars.length > 0);
  const showOverlay = chars.length > 0 && (!visible || isAnimating);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleToggle = () => {
    clearTimeout(timerRef.current);
    const nextVisible = !visible;
    setVisible(nextVisible);
    if (chars.length === 0) return;
    setAnimPhase(nextVisible ? 'to-text' : 'to-dot');
    setAnimKey((k) => k + 1);
    const totalMs = Math.min(chars.length, 14) * 12 + 250;
    timerRef.current = setTimeout(() => {
      setAnimPhase(null);
    }, totalMs);
  };

  const handleScroll = (e) => {
    if (overlayRef.current) {
      overlayRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
    onScroll?.(e);
  };

  return (
    <div className="relative flex items-center w-full">
      <input
        {...props}
        type="text"
        value={value}
        autoComplete={autoComplete || 'off'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onScroll={handleScroll}
        onCopy={(e) => {
          if (!visible) e.preventDefault();
          onCopy?.(e);
        }}
        onCut={(e) => {
          if (!visible) e.preventDefault();
          onCut?.(e);
        }}
        onContextMenu={(e) => {
          if (!visible) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (!visible) e.preventDefault();
        }}
        className={cn(
          'password-input',
          INPUT_CLASS,
          'font-mono pr-11 tracking-normal',
          showOverlay && 'is-masked',
          className
        )}
      />
      {showOverlay && (
        <span
          ref={overlayRef}
          key={isAnimating ? `anim-${animKey}` : 'dots'}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[15px] right-[45px] font-mono text-[14px] leading-[1.4] tracking-normal flex items-center overflow-hidden whitespace-pre"
        >
          {chars.map((ch, idx) => {
            const delayMs = isAnimating ? Math.min(idx, 14) * 12 : 0;
            const toText = animPhase === 'to-text';
            return (
              <span
                key={idx}
                className="relative inline-flex items-center justify-center w-[1ch] h-[1.4em] shrink-0"
              >
                <span
                  className={cn(
                    'w-[5.5px] h-[5.5px] rounded-full bg-on-surface will-change-transform',
                    isAnimating && (toText ? 'pw-wave-out' : 'pw-wave-in')
                  )}
                  style={isAnimating ? { animationDelay: `${delayMs}ms` } : undefined}
                />
                {isAnimating && (
                  <span
                    className={cn(
                      'absolute inset-0 inline-flex items-center justify-center font-mono text-[14px] text-on-surface will-change-transform',
                      toText ? 'pw-wave-in' : 'pw-wave-out'
                    )}
                    style={{ animationDelay: `${delayMs}ms` }}
                  >
                    {ch}
                  </span>
                )}
              </span>
            );
          })}
        </span>
      )}
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => e.preventDefault()}
        onClick={handleToggle}
        aria-label="Toggle password visibility"
        className="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer overflow-hidden"
      >
        <PasswordToggleIcon visible={visible} />
      </button>
    </div>
  );
}

let activeSheetCount = 0;
const openSheetClosers = [];

export function closeTopSheet() {
  if (openSheetClosers.length === 0) return false;
  const top = openSheetClosers[openSheetClosers.length - 1];
  top.close();
  return true;
}
let keyboardVisible = false;
let lastKeyboardDismissAt = 0;
let swallowNextClickUntil = 0;
let keyboardTrackerBound = false;
const keyboardListeners = new Set();

function setKeyboardVisible(next) {
  if (keyboardVisible === next) return;
  keyboardVisible = next;
  keyboardListeners.forEach((cb) => cb(next));
}

const NON_TEXT_INPUT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);

function isEditableElement(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUT_TYPES.has(String(el.type || 'text').toLowerCase());
  return Boolean(el.isContentEditable);
}

function dismissKeyboardIfOpen() {
  const active = document.activeElement;
  const hadEditable = isEditableElement(active);
  const wasOpen = keyboardVisible || hadEditable;
  if (!wasOpen) return false;
  lastKeyboardDismissAt = Date.now();
  if (hadEditable) active.blur();
  if (Capacitor.isNativePlatform()) void Keyboard.hide().catch(() => {});
  return true;
}

export function ensureKeyboardTracker() {
  if (keyboardTrackerBound || typeof window === 'undefined') return;
  keyboardTrackerBound = true;
  document.addEventListener('focusin', (e) => {
    if (isEditableElement(e.target)) setKeyboardVisible(true);
  });
  document.addEventListener('focusout', (e) => {
    if (isEditableElement(e.target)) {
      lastKeyboardDismissAt = Date.now();
      setKeyboardVisible(false);
    }
  });
  document.addEventListener(
    'pointerdown',
    (e) => {
      const active = document.activeElement;
      if (!isEditableElement(active) && !keyboardVisible) return;
      const target = e.target;
      if (target === active || isEditableElement(target)) return;
      if (target instanceof Element) {
        const label = target.closest('label');
        if (label && label.control === active) return;
      }
      swallowNextClickUntil = Date.now() + 450;
      e.preventDefault();
      e.stopPropagation();
      dismissKeyboardIfOpen();
    },
    true
  );
  document.addEventListener(
    'click',
    (e) => {
      if (Date.now() >= swallowNextClickUntil) return;
      swallowNextClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    },
    true
  );
  if (Capacitor.isNativePlatform()) {
    void Keyboard.addListener('keyboardWillShow', () => {
      setKeyboardVisible(true);
    }).catch(() => {});
    void Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    }).catch(() => {});
    void Keyboard.addListener('keyboardWillHide', () => {
      lastKeyboardDismissAt = Date.now();
      setKeyboardVisible(false);
    }).catch(() => {});
    void Keyboard.addListener('keyboardDidHide', () => {
      lastKeyboardDismissAt = Date.now();
      setKeyboardVisible(false);
    }).catch(() => {});
  }
}

function useKeyboardOpen() {
  const [open, setOpen] = useState(keyboardVisible);
  useEffect(() => {
    ensureKeyboardTracker();
    keyboardListeners.add(setOpen);
    setOpen(keyboardVisible);
    return () => {
      keyboardListeners.delete(setOpen);
    };
  }, []);
  return open;
}

export function SheetModal({ open, onClose, title, align = 'center', hideClose = false, children, maxWidth = 'max-w-[390px]', className }) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const sheetRef = useRef(null);
  const backdropRef = useRef(null);
  const exitTimerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dragStateRef = useRef({ active: false, pointerId: null, startY: 0, lastY: 0, lastTime: 0, velocity: 0 });
  const dismissedByDragRef = useRef(false);
  const isBottom = align === 'bottom';

  useEffect(() => {
    ensureKeyboardTracker();
    return () => clearTimeout(exitTimerRef.current);
  }, []);

  useEffect(() => {
    clearTimeout(exitTimerRef.current);
    if (open) {
      dismissedByDragRef.current = false;
      setMounted(true);
      return undefined;
    }
    setShown(false);
    exitTimerRef.current = setTimeout(() => {
      dismissedByDragRef.current = false;
      setMounted(false);
    }, 300);
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open || !mounted) return undefined;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setShown(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    activeSheetCount += 1;
    const entry = { close: () => onCloseRef.current?.() };
    openSheetClosers.push(entry);
    const onKey = (e) => {
      if (e.key === 'Escape' && openSheetClosers[openSheetClosers.length - 1] === entry) {
        onCloseRef.current?.();
      }
    };
    const onTouchMove = (e) => {
      if (openSheetClosers[openSheetClosers.length - 1] !== entry) return;
      const sheetEl = sheetRef.current;
      if (sheetEl && sheetEl.contains(e.target)) return;
      e.preventDefault();
    };
    const onWheel = (e) => {
      if (openSheetClosers[openSheetClosers.length - 1] !== entry) return;
      const sheetEl = sheetRef.current;
      if (sheetEl && sheetEl.contains(e.target)) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('wheel', onWheel);
      const idx = openSheetClosers.indexOf(entry);
      if (idx !== -1) openSheetClosers.splice(idx, 1);
      activeSheetCount = Math.max(0, activeSheetCount - 1);
    };
  }, [open]);

  const handleDragStart = (e) => {
    if (!isBottom) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (sheetRef.current) sheetRef.current.style.transition = 'none';
    if (backdropRef.current) backdropRef.current.style.transition = 'none';
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocity: 0
    };
  };

  const handleDragMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - st.lastTime);
    st.velocity = (e.clientY - st.lastY) / dt;
    st.lastY = e.clientY;
    st.lastTime = now;
    const dy = Math.max(0, e.clientY - st.startY);
    if (sheetRef.current) sheetRef.current.style.transform = `translate3d(0, ${dy}px, 0)`;
    if (backdropRef.current) {
      backdropRef.current.style.opacity = String(Math.max(0.25, 1 - dy / 420));
    }
  };

  const handleDragEnd = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    dragStateRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const el = sheetRef.current;
    const bd = backdropRef.current;
    const dy = Math.max(0, e.clientY - st.startY);
    const shouldClose = dy > 96 || (dy > 40 && st.velocity > 0.55);
    if (shouldClose) {
      dismissedByDragRef.current = true;
      const targetOffset = (el?.offsetHeight || window.innerHeight) + 24;
      const remaining = Math.max(1, targetOffset - dy);
      const speed = Math.max(0.85, st.velocity);
      const ms = Math.round(Math.min(190, Math.max(110, remaining / (speed * 1.8))));
      if (el) {
        el.style.transition = `transform ${ms}ms cubic-bezier(0.32, 0.72, 0, 1)`;
        el.style.transform = `translate3d(0, ${targetOffset}px, 0)`;
      }
      if (bd) {
        bd.style.transition = `opacity ${ms}ms cubic-bezier(0.4, 0, 1, 1)`;
        bd.style.opacity = '0';
      }
      onClose();
      return;
    }
    if (el) {
      el.style.transition = 'transform 280ms cubic-bezier(0.4, 0, 0.2, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
    }
    if (bd) {
      bd.style.transition = 'opacity 280ms cubic-bezier(0.4, 0, 0.2, 1)';
      bd.style.opacity = '1';
    }
  };

  if (!mounted) return null;

  const modalNode = (
    <div
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        if (dismissKeyboardIfOpen() || Date.now() - lastKeyboardDismissAt < 350) return;
        onClose();
      }}
      className={cn(
        'fixed inset-0 z-[55] flex justify-center overscroll-none',
        isBottom ? 'items-end sm:items-center' : 'items-center px-4'
      )}
    >
      <div
        ref={backdropRef}
        aria-hidden="true"
        style={{
          opacity: shown ? 1 : 0,
          transition: 'opacity 280ms cubic-bezier(0.4, 0, 0.2, 1)'
        }}
        className="pointer-events-none absolute inset-0 bg-[var(--scrim)]"
      />
      <div
        ref={sheetRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={
          isBottom
            ? {
                transform: shown ? 'translate3d(0, 0, 0)' : 'translate3d(0, 100%, 0)',
                transition: 'transform 280ms cubic-bezier(0.4, 0, 0.2, 1)'
              }
            : {
                transform: shown ? 'scale(1)' : 'scale(0.95)',
                opacity: shown ? 1 : 0,
                transition: 'transform 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity 220ms cubic-bezier(0.4, 0, 0.2, 1)'
              }
        }
        className={cn(
          'relative z-10 w-full bg-surface border border-outline-variant shadow-lg flex flex-col gap-3 overscroll-contain will-change-transform transform-gpu',
          isBottom
            ? 'max-w-[430px] rounded-t-[24px] sm:rounded-[24px] px-5 pt-0 pb-safe max-h-[88dvh] overflow-y-auto touch-pan-y no-scrollbar'
            : `${maxWidth} rounded-[24px] p-5`,
          className,
          isBottom && 'pt-0'
        )}
      >
        {isBottom && (
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="shrink-0 w-full pt-3 pb-1 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
            aria-hidden="true"
          >
            <span className="w-10 h-1 rounded-full bg-outline-variant/80" />
          </div>
        )}
        {title && !isBottom && (
          <header className="shrink-0 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-[18px] font-semibold leading-tight">{title}</h2>
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer shrink-0"
              >
                <X size={18} strokeWidth={1.9} />
              </button>
            )}
          </header>
        )}
        {children}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}

export function BottomBar({ view, onNavigate, labels }) {
  const keyboardOpen = useKeyboardOpen();
  const items = [
    { id: 'dashboard', label: labels.home, icon: Home },
    { id: 'analytics', label: labels.analytics, icon: BarChart3 },
    { id: 'profile', label: labels.profile, icon: User }
  ];

  return (
    <nav
      aria-label="Primary navigation"
      aria-hidden={keyboardOpen || undefined}
      className={cn(
        'fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-outline-variant pb-safe transition-all duration-150',
        keyboardOpen ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      )}
    >
      <div className="mx-auto w-full max-w-[430px] h-[56px] grid grid-cols-3 items-center px-2">
        {items.map((item) => {
          const IconComp = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (active) return;
                onNavigate(item.id);
              }}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 h-full px-1 cursor-pointer active:scale-95 transition-colors',
                active ? 'text-primary' : 'text-on-surface-variant'
              )}
            >
              <IconComp size={20} strokeWidth={active ? 2.25 : 1.75} />
              <span className={cn('text-[10px] leading-tight truncate max-w-full', active ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function SelectField({ value, onChange, children, className, ...props }) {
  return (
    <div className="relative w-full">
      <select
        value={value}
        onChange={onChange}
        className={cn(
          INPUT_CLASS,
          'appearance-none pr-10 cursor-pointer',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={2}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
      />
    </div>
  );
}

export function HoldConfirmButton({ label, onConfirm, durationMs = 1300, className }) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);
  const firedRef = useRef(false);

  const stop = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    setHolding(false);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const start = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    firedRef.current = false;
    setHolding(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      firedRef.current = true;
      setHolding(false);
      onConfirm?.();
    }, durationMs);
  };

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.preventDefault()}
      className={cn(
        'relative overflow-hidden w-full min-h-[44px] px-5 py-2 rounded-full bg-error/20 border border-error/40 text-error text-[13px] font-semibold cursor-pointer select-none touch-none active:scale-[0.99] transition-transform',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-error origin-left"
        style={{
          width: '100%',
          transform: holding ? 'scaleX(1)' : 'scaleX(0)',
          transition: holding ? `transform ${durationMs}ms linear` : 'transform 160ms ease-out'
        }}
      />
      <span className="relative z-10">{label}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-surface"
        style={{
          clipPath: holding ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
          transition: holding ? `clip-path ${durationMs}ms linear` : 'clip-path 160ms ease-out'
        }}
      >
        {label}
      </span>
    </button>
  );
}

export function ToastBar({ toast, onDismiss, onAction }) {
  const isError = toast?.tone === 'error';
  const durationSec = Math.max(0.4, (toast?.duration || 4200) / 1000);
  return (
    <div className="fixed inset-x-0 bottom-[calc(68px+max(env(safe-area-inset-bottom),14px))] z-[70] flex justify-center px-3 pointer-events-none">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            drag="y"
            dragConstraints={{ top: 0, bottom: 80 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y > 28 || info.velocity.y > 220) {
                onDismiss?.();
              }
            }}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.72 }}
            role="status"
            aria-live="polite"
            className={cn(
              'relative overflow-hidden pointer-events-auto w-full max-w-[398px] px-3.5 py-3 rounded-[16px] border flex items-center gap-3 text-[13px] font-medium touch-pan-y',
              isError
                ? 'bg-error-container text-on-error-container border-error/40'
                : 'bg-surface text-on-surface border-outline-variant'
            )}
          >
            <span
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                isError ? 'bg-error text-surface' : 'bg-secondary-container text-on-secondary-container'
              )}
            >
              {isError ? <AlertCircle size={14} strokeWidth={2.3} /> : <Check size={14} strokeWidth={2.3} />}
            </span>
            <span className="flex-1 min-w-0 leading-snug line-clamp-2">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                onClick={() => {
                  onAction?.();
                  onDismiss?.();
                }}
                className="h-8 px-3 rounded-full bg-surface-low border border-outline-variant text-[12px] font-semibold text-primary shrink-0 cursor-pointer hover:bg-surface-container active:scale-95"
              >
                {toast.actionLabel}
              </button>
            )}
            {toast.actionLabel && (
              <motion.span
                key={`bar-${toast.id}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationSec, ease: 'linear' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-primary origin-left"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
