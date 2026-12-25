import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { AnimatePresence, animate, motion, useAnimate, useMotionValue, useTransform } from 'motion/react';
import { AlertCircle, BarChart3, Check, ChevronDown, Home, User, X } from 'lucide-react';
import { Eye, EyeOff, Moon, Sun } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import appLogo from '@/assets/logo.png';
import { cn } from '@/lib/utils';

export const INPUT_CLASS = 'w-full h-[44px] px-3.5 rounded-[12px] bg-surface-low border border-outline-variant font-sans text-[14px] text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary';

export function FlagIcon({ lang, className = 'w-5 h-3.5 rounded-[3px] shrink-0' }) {
  if (lang === 'vi') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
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
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.5" />
    </svg>
  );
}

export function GliderTabs({ options, value, onChange, layoutId, className, size = 'md' }) {
  const [thumbRef, animateThumb] = useAnimate();

  const playSlime = (isSameTab) => {
    const el = thumbRef.current;
    if (!el) return;
    if (isSameTab) {
      animateThumb(
        el,
        { scaleX: [1, 1.11, 0.94, 1.03, 1], scaleY: [1, 0.84, 1.09, 0.97, 1] },
        { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
      );
      return;
    }
    animateThumb(
      el,
      { scaleX: [1, 1.18, 0.96, 1], scaleY: [1, 0.86, 1.05, 1] },
      { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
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
              requestAnimationFrame(() => playSlime(false));
            }}
            className={cn(
              'relative z-10 rounded-full font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 select-none text-[12px]',
              size === 'sm' ? 'min-h-8 px-2.5' : 'min-h-9 px-3',
              active
                ? 'text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            )}
          >
            {active && (
              <motion.span
                ref={thumbRef}
                layoutId={layoutId}
                layoutDependency={value}
                style={{ borderRadius: 9999 }}
                transition={{
                  layout: { type: 'spring', stiffness: 480, damping: 34, mass: 0.65 }
                }}
                className="absolute inset-0 -z-10 bg-primary glider-thumb-primary transform-gpu will-change-transform"
              />
            )}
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
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ y: `-${digit * 10}%` }}
              transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.65 }}
              className="absolute left-0 top-0 flex flex-col items-center w-full will-change-transform"
            >
              {DIGIT_REEL.map((n) => (
                <span key={n} className="block h-[1.15em] leading-[1.15em]">
                  {n}
                </span>
              ))}
            </motion.span>
            <span className="sr-only">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

const BURST_PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = -Math.PI * 0.9 + (i / 15) * Math.PI * 1.38;
  const speed = 64 + (i % 4) * 24 + ((i * 17) % 20);
  const colors = ['#F59E0B', '#FBBF24', '#38BDF8', '#1A73E8', '#16A34A', '#FB7185'];
  const isCoin = i % 3 === 0;
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * speed),
    ty: Math.round(Math.sin(angle) * speed - 38),
    drop: 98 + (i % 5) * 16,
    rotate: (i % 2 === 0 ? 1 : -1) * (150 + (i % 4) * 65),
    size: isCoin ? 11 : 7 + (i % 3),
    color: colors[i % colors.length],
    isCoin
  };
});

function CreatureEyes({ mood }) {
  if (mood === 'idle') return null;
  if (mood === 'happy') {
    return (
      <span className="pointer-events-none absolute inset-x-0 bottom-[26%] flex items-center justify-center gap-[7px]">
        <span className="w-[6px] h-[4px] border-t-[2px] border-white rounded-t-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
        <span className="w-[6px] h-[4px] border-t-[2px] border-white rounded-t-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
      </span>
    );
  }
  const excited = mood === 'excited';
  return (
    <motion.span
      initial={{ opacity: 0, scaleY: 0.2 }}
      animate={{ opacity: 1, scaleY: excited ? [1, 1, 0.15, 1] : 1 }}
      exit={{ opacity: 0, scaleY: 0.2 }}
      transition={{ duration: excited ? 0.55 : 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute inset-x-0 bottom-[26%] flex items-center justify-center gap-[7px]"
    >
      <span className="w-[4.5px] h-[4.5px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
      <span className="w-[4.5px] h-[4.5px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
    </motion.span>
  );
}

function HeaderLogoButton() {
  const btnRef = useRef(null);
  const [blobRef, animateBlob] = useAnimate();
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);
  const tiltSignRef = useRef(1);
  const calmTimerRef = useRef(null);
  const burstSeqRef = useRef(0);
  const idleAnimRef = useRef(null);
  const [mood, setMood] = useState('idle');
  const [bursts, setBursts] = useState([]);

  const startIdle = () => {
    const el = blobRef.current;
    if (!el) return;
    idleAnimRef.current?.stop();
    idleAnimRef.current = animateBlob(
      el,
      {
        y: [0, -1.2, 0],
        scaleX: [1, 1.035, 1],
        scaleY: [1, 0.965, 1],
        skewX: 0,
        rotate: 0,
        borderRadius: ['10px', '12px 12px 9px 9px', '10px']
      },
      { duration: 3.1, repeat: Infinity, ease: 'easeInOut' }
    );
  };

  useEffect(() => {
    startIdle();
    return () => {
      clearTimeout(calmTimerRef.current);
      idleAnimRef.current?.stop();
    };
  }, []);

  const handleClick = () => {
    const now = Date.now();
    if (now - lastTapRef.current > 2000) tapCountRef.current = 0;
    lastTapRef.current = now;
    tapCountRef.current += 1;
    tiltSignRef.current = -tiltSignRef.current;
    const sign = tiltSignRef.current;

    clearTimeout(calmTimerRef.current);
    idleAnimRef.current?.stop();

    const el = blobRef.current;
    const isHappy = tapCountRef.current >= 5;
    const isExcited = !isHappy && tapCountRef.current >= 3;

    if (el) {
      if (isHappy) {
        animateBlob(
          el,
          {
            y: [0, 3, -14, 2, -6, 1, 0],
            scaleX: [1, 1.32, 0.78, 1.24, 0.88, 1.08, 1],
            scaleY: [1, 0.68, 1.3, 0.78, 1.14, 0.93, 1],
            skewX: [0, 8 * sign, -10 * sign, 7 * sign, -4 * sign, 0],
            rotate: [0, -14 * sign, 14 * sign, -7 * sign, 3 * sign, 0],
            borderRadius: [
              '10px',
              '18px 18px 7px 7px',
              '10px 10px 16px 16px',
              '16px 16px 8px 8px',
              '11px 11px 13px 13px',
              '10px'
            ]
          },
          { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
        );
      } else if (isExcited) {
        animateBlob(
          el,
          {
            y: [0, 2.5, -8, 1.5, -3.5, 0],
            scaleX: [1, 1.26, 0.82, 1.16, 0.94, 1],
            scaleY: [1, 0.74, 1.24, 0.84, 1.08, 1],
            skewX: [0, 7 * sign, -8 * sign, 5 * sign, -2 * sign, 0],
            rotate: [0, -10 * sign, 10 * sign, -4 * sign, 0],
            borderRadius: [
              '10px',
              '16px 16px 7px 7px',
              '9px 9px 15px 15px',
              '14px 14px 9px 9px',
              '10px'
            ]
          },
          { duration: 0.54, ease: [0.22, 1, 0.36, 1] }
        );
      } else {
        animateBlob(
          el,
          {
            y: [0, 2, -5.5, 1, -2, 0],
            scaleX: [1, 1.22, 0.85, 1.12, 0.96, 1],
            scaleY: [1, 0.78, 1.2, 0.88, 1.05, 1],
            skewX: [0, 6 * sign, -6 * sign, 3 * sign, 0],
            rotate: [0, -7 * sign, 6 * sign, -2 * sign, 0],
            borderRadius: [
              '10px',
              '15px 15px 7px 7px',
              '9px 9px 14px 14px',
              '13px 13px 9px 9px',
              '10px'
            ]
          },
          { duration: 0.48, ease: [0.22, 1, 0.36, 1] }
        );
      }
    }

    if (isHappy) {
      tapCountRef.current = 0;
      setMood('happy');
      const rect = btnRef.current?.getBoundingClientRect();
      if (rect) {
        const id = ++burstSeqRef.current;
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        setBursts((prev) => [...prev, { id, x, y }]);
        window.setTimeout(() => {
          setBursts((prev) => prev.filter((item) => item.id !== id));
        }, 1150);
      }
      calmTimerRef.current = setTimeout(() => {
        setMood('idle');
        startIdle();
      }, 1500);
      return;
    }

    setMood(isExcited ? 'excited' : 'awake');
    calmTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
      setMood('idle');
      startIdle();
    }, 2000);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleClick}
        aria-label="Salary Tracker"
        data-app-logo="header"
        className="relative w-9 h-9 shrink-0 cursor-pointer focus:outline-none select-none overflow-visible"
      >
        <motion.span
          ref={blobRef}
          style={{ borderRadius: '10px' }}
          className="relative block w-9 h-9 overflow-hidden origin-bottom will-change-transform transform-gpu"
        >
          <img src={appLogo} alt="" className="w-full h-full object-cover pointer-events-none" />
          <AnimatePresence>
            {mood !== 'idle' && <CreatureEyes mood={mood} />}
          </AnimatePresence>
        </motion.span>
      </button>
      {typeof document !== 'undefined' &&
        bursts.length > 0 &&
        createPortal(
          <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
            {bursts.map((burst) => (
              <div
                key={burst.id}
                className="absolute"
                style={{ left: burst.x, top: burst.y }}
              >
                {BURST_PARTICLES.map((p) => (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                    animate={{
                      x: [0, p.tx * 0.72, p.tx],
                      y: [0, p.ty, p.ty + p.drop],
                      scale: [0.4, 1.08, 0.65],
                      opacity: [1, 1, 0],
                      rotate: p.rotate
                    }}
                    transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                    className={p.isCoin ? 'absolute rounded-full border border-amber-200 shadow-sm' : 'absolute rounded-[3px]'}
                    style={{
                      width: p.size,
                      height: p.isCoin ? p.size : Math.round(p.size * 0.65),
                      background: p.isCoin
                        ? 'radial-gradient(circle at 35% 30%, #FEF08A, #F59E0B 65%, #D97706)'
                        : p.color,
                      marginLeft: -p.size / 2,
                      marginTop: -p.size / 2
                    }}
                  />
                ))}
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

export function TabHeader({ title, subtitle, theme, onToggleTheme, logoHidden = false }) {
  return (
    <header className="sticky top-0 z-20 mx-auto w-full max-w-[430px] bg-bg/90 backdrop-blur-md border-b border-x border-outline-variant/60 border-x-outline-variant/40 px-3 pt-safe pb-3 flex items-center justify-between gap-3">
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
  const sheetRef = useRef(null);
  const dragStateRef = useRef({ active: false, pointerId: null, startY: 0, lastY: 0, lastTime: 0, velocity: 0 });
  const dismissedByDragRef = useRef(false);
  const dragY = useMotionValue(0);
  const dragBackdropFade = useTransform(dragY, [0, 420], [1, 0.35]);

  useEffect(() => {
    ensureKeyboardTracker();
  }, []);

  useEffect(() => {
    if (align !== 'bottom') return;
    if (open) {
      dismissedByDragRef.current = false;
      const startOffset = Math.max(window.innerHeight * 0.72, 480);
      dragY.set(startOffset);
      const anim = animate(dragY, 0, { duration: 0.28, ease: [0.32, 0.72, 0, 1] });
      return () => anim.stop();
    }
    if (!dismissedByDragRef.current) {
      const targetOffset = (sheetRef.current?.offsetHeight || window.innerHeight) + 24;
      const anim = animate(dragY, targetOffset, { duration: 0.2, ease: [0.4, 0, 1, 1] });
      return () => anim.stop();
    }
    return undefined;
  }, [open, align, dragY]);

  useEffect(() => {
    if (!open) return;
    activeSheetCount += 1;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      activeSheetCount = Math.max(0, activeSheetCount - 1);
      if (activeSheetCount === 0) {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
    };
  }, [open, onClose]);

  const handleDragStart = (e) => {
    if (align !== 'bottom') return;
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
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
    dragY.set(dy);
  };

  const handleDragEnd = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    dragStateRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const dy = Math.max(0, e.clientY - st.startY);
    const shouldClose = dy > 96 || (dy > 40 && st.velocity > 0.55);
    if (shouldClose) {
      dismissedByDragRef.current = true;
      const targetOffset = (sheetRef.current?.offsetHeight || window.innerHeight) + 24;
      const remaining = Math.max(1, targetOffset - dy);
      const speed = Math.max(0.85, st.velocity);
      const duration = Math.min(0.2, Math.max(0.11, remaining / (speed * 1800)));
      animate(dragY, targetOffset, { duration, ease: [0.32, 0.72, 0, 1] });
      onClose();
      return;
    }
    animate(dragY, 0, { type: 'spring', stiffness: 460, damping: 36, mass: 0.7 });
  };

  const modalNode = (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.19, ease: [0.4, 0, 1, 1] } }}
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            if (dismissKeyboardIfOpen() || Date.now() - lastKeyboardDismissAt < 350) return;
            onClose();
          }}
          className={cn(
            'fixed inset-0 z-[55] flex justify-center overscroll-none',
            align === 'bottom' ? 'items-end sm:items-center' : 'items-center px-4 bg-[var(--scrim)]'
          )}
        >
          {align === 'bottom' && (
            <motion.div
              aria-hidden="true"
              style={{ opacity: dragBackdropFade }}
              className="pointer-events-none absolute inset-0 bg-[var(--scrim)]"
            />
          )}
          <motion.div
            ref={sheetRef}
            style={align === 'bottom' ? { y: dragY } : undefined}
            initial={align === 'bottom' ? false : { scale: 0.94, opacity: 0 }}
            animate={
              align === 'bottom'
                ? undefined
                : { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 32, mass: 0.72 } }
            }
            exit={
              align === 'bottom'
                ? { transition: { duration: 0.2 } }
                : { scale: 0.95, opacity: 0, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }
            }
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className={cn(
              'relative z-10 w-full bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 overscroll-contain will-change-transform transform-gpu',
              align === 'bottom' ? 'max-w-[430px] rounded-t-[24px] sm:rounded-[24px] pb-safe max-h-[88dvh] overflow-y-auto touch-pan-y no-scrollbar' : `${maxWidth} rounded-[24px]`,
              className
            )}
          >
            {align === 'bottom' && (
              <div
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                className="shrink-0 -mx-3 -mt-2 pt-2 pb-1 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
                aria-hidden="true"
              >
                <span className="w-10 h-1 rounded-full bg-outline-variant/80" />
              </div>
            )}
            {title && align !== 'bottom' && (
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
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
        'fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline-variant pb-safe transition-all duration-150',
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
    <div className="fixed inset-x-0 bottom-[calc(68px+max(env(safe-area-inset-bottom),14px))] z-[70] flex justify-center px-4 pointer-events-none">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.72 }}
            role="status"
            aria-live="polite"
            className={cn(
              'relative overflow-hidden pointer-events-auto max-w-[398px] px-3.5 py-2.5 rounded-full border shadow-lg inline-flex items-center gap-2.5 text-[13px] font-medium backdrop-blur-md',
              isError
                ? 'bg-error-container/95 text-on-error-container border-error/30'
                : 'bg-surface/95 text-on-surface border-outline-variant'
            )}
          >
            <span
              className={cn(
                'w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                isError ? 'bg-error text-on-primary' : 'bg-secondary-container text-on-secondary-container'
              )}
            >
              {isError ? <AlertCircle size={13} strokeWidth={2.4} /> : <Check size={13} strokeWidth={2.4} />}
            </span>
            <span className="truncate">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                onClick={() => {
                  onAction?.();
                  onDismiss?.();
                }}
                className="px-2.5 py-0.5 rounded-full bg-surface-low border border-outline-variant/60 text-[12px] font-semibold text-primary shrink-0 cursor-pointer"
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
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-primary origin-left"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
