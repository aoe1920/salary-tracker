import { X } from 'lucide-react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ className, variant = 'primary', size = 'md', type = 'button', ...props }: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-92 active:scale-[0.98]',
    secondary: 'bg-[var(--surface-container)] text-[var(--on-surface)] hover:bg-[var(--surface-high)] active:scale-[0.98]',
    outline: 'bg-[var(--surface)] border border-[var(--outline-variant)] text-[var(--on-surface)] hover:bg-[var(--surface-low)] active:scale-[0.98]',
    ghost: 'bg-transparent text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)] active:scale-[0.98]',
    danger: 'bg-[var(--error-container)] text-[var(--on-error-container)] hover:opacity-92 active:scale-[0.98]'
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-3 text-[13px] rounded-full',
    md: 'h-11 px-4 text-[14px] rounded-full',
    lg: 'h-12 px-5 text-[15px] rounded-full',
    icon: 'h-10 w-10 rounded-full p-0'
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-100 select-none cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-[16px] bg-[var(--surface)] border border-[var(--outline-variant)]/80 p-4',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-[12px] font-semibold text-[var(--on-surface-variant)] tracking-wide', className)}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-11 rounded-[12px] bg-[var(--surface-low)] border border-[var(--outline-variant)] px-3.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 outline-none transition-colors duration-100 focus:border-[var(--primary)] focus:bg-[var(--surface)]',
        className
      )}
      {...props}
    />
  );
}

export function Badge({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4',
        className
      )}
    >
      {children}
    </span>
  );
}

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  closeLabel = 'Close'
}: BottomSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[430px] max-h-[90dvh] flex flex-col rounded-t-[24px] sm:rounded-[24px] bg-[var(--surface)] border border-[var(--outline-variant)]/70 shadow-lg animate-sheet-up overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-[var(--outline-variant)]/60 shrink-0">
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] text-[18px] font-semibold leading-6 truncate text-[var(--on-surface)]">
              {title}
            </h2>
            {subtitle ? (
              <p className="text-[12px] text-[var(--on-surface-variant)] truncate mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={closeLabel} className="shrink-0">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <div className="px-5 py-3 pb-safe border-t border-[var(--outline-variant)]/60 bg-[var(--surface)] shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
