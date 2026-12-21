import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, BarChart3, Check, ChevronDown, Eye, EyeOff, Home, Moon, Plus, ReceiptText, Sun, User, X } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { cn } from '@/lib/utils';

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
            onClick={() => onChange(opt.value)}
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
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }}
                className="absolute inset-0 rounded-full -z-10 bg-primary glider-thumb-primary"
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabHeader({ title, subtitle, theme, onToggleTheme, syncColor }) {
  return (
    <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <img src={appLogo} alt="" data-app-logo="header" className="w-9 h-9 rounded-[10px] shrink-0 object-cover" />
        <div className="min-w-0">
          <h1 className="font-display text-[16px] font-semibold leading-tight truncate">{title}</h1>
          <div className="flex items-center gap-1.5">
            <p className="text-[12px] text-on-surface-variant tabular-nums truncate">{subtitle}</p>
            {syncColor && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncColor}`} />}
          </div>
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
      onClick={onToggle}
      aria-label="Toggle theme"
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface border border-outline-variant shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 transition-transform overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -65, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 65, scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 26, mass: 0.6 }}
          className="inline-flex items-center justify-center"
        >
          {theme === 'dark' ? <Sun size={18} strokeWidth={1.9} /> : <Moon size={18} strokeWidth={1.9} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function PasswordToggleIcon({ visible }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={visible ? 'shown' : 'hidden'}
        initial={{ scale: 0.5, opacity: 0, rotate: -18 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        exit={{ scale: 0.5, opacity: 0, rotate: 18 }}
        transition={{ type: 'spring', stiffness: 500, damping: 28, mass: 0.55 }}
        className="inline-flex items-center justify-center"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </motion.span>
    </AnimatePresence>
  );
}

let activeSheetCount = 0;

export function SheetModal({ open, onClose, title, subtitle, align = 'center', children, maxWidth = 'max-w-[390px]' }) {
  useEffect(() => {
    if (!open) return;
    activeSheetCount += 1;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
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
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      }
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
          className={cn(
            'fixed inset-0 z-[55] flex justify-center bg-[var(--scrim)] backdrop-blur-[2px] overscroll-none',
            align === 'bottom' ? 'items-end sm:items-center' : 'items-center px-4'
          )}
        >
          <motion.div
            initial={align === 'bottom' ? { y: 36, opacity: 0.85 } : { scale: 0.95, opacity: 0 }}
            animate={align === 'bottom' ? { y: 0, opacity: 1 } : { scale: 1, opacity: 1 }}
            exit={align === 'bottom' ? { y: 28, opacity: 0 } : { scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 440, damping: 34, mass: 0.75 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className={cn(
              'w-full bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 overscroll-contain',
              align === 'bottom' ? 'max-w-[430px] rounded-t-[24px] sm:rounded-[24px] pb-safe max-h-[85dvh]' : `${maxWidth} rounded-[24px]`
            )}
          >
            {title && (
              <header className="shrink-0 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-[18px] font-semibold leading-tight">{title}</h2>
                  {subtitle && <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">{subtitle}</p>}
                </div>
                {align !== 'bottom' && (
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
}

export function BottomBar({ view, onNavigate, onAddShift, labels }) {
  const items = [
    { id: 'dashboard', label: labels.home, icon: Home },
    { id: 'slip', label: labels.paySlip, icon: ReceiptText },
    { id: 'add', label: labels.addShift, icon: Plus, isCreate: true },
    { id: 'analytics', label: labels.analytics, icon: BarChart3 },
    { id: 'profile', label: labels.profile, icon: User }
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline-variant pb-safe"
    >
      <div className="mx-auto w-full max-w-[430px] h-[56px] grid grid-cols-5 items-center px-1">
        {items.map((item) => {
          const IconComp = item.icon;
          if (item.isCreate) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={onAddShift}
                aria-label={item.label}
                className="flex items-center justify-center h-full cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full bg-primary text-on-primary inline-flex items-center justify-center glider-thumb-primary active:scale-92 transition-transform">
                  <IconComp size={22} strokeWidth={2.2} />
                </span>
              </button>
            );
          }
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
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
          'w-full appearance-none min-h-[44px] pl-3.5 pr-10 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer',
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

export function ToastBar({ toast, onDismiss, onAction }) {
  const isError = toast?.tone === 'error';
  return (
    <div className="fixed inset-x-0 bottom-[calc(68px+max(env(safe-area-inset-bottom),14px))] z-[70] flex justify-center px-4 pointer-events-none">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: 'spring', stiffness: 480, damping: 32, mass: 0.7 }}
            role="status"
            aria-live="polite"
            className={cn(
              'pointer-events-auto max-w-[398px] px-3.5 py-2.5 rounded-full border shadow-lg inline-flex items-center gap-2.5 text-[13px] font-medium backdrop-blur-md',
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
