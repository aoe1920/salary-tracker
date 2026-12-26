import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { SheetModal } from '@/components/ui/primitives';
import { formatBytes } from '@/lib/updater';

export function UpdateModal({
  update,
  lang,
  downloading,
  progress,
  downloadedBytes = 0,
  totalBytes = 0,
  error,
  onLater,
  onCancel,
  onUpdate
}) {
  const isEn = lang === 'en';
  const isJa = lang === 'ja';

  const title = isEn ? 'New update' : isJa ? '新しいアップデート' : 'Bản cập nhật mới';
  const fallbackNote = isEn
    ? 'Performance improvements and bug fixes.'
    : isJa
      ? 'パフォーマンス改善と不具合修正。'
      : 'Cải thiện hiệu năng và sửa lỗi.';
  const laterLabel = isEn ? 'Later' : isJa ? '後で' : 'Để sau';
  const cancelLabel = isEn ? 'Cancel' : isJa ? 'キャンセル' : 'Hủy';
  const updateLabel = isEn ? 'Update' : isJa ? '更新' : 'Cập nhật';

  const versionLabel = String(update?.tag || update?.version || '').trim().replace(/^v/i, '');
  const effectiveTotal = totalBytes > 0 ? totalBytes : update?.sizeBytes || 0;
  const downloadedLabel = downloadedBytes > 0 ? formatBytes(downloadedBytes) : '0 KB';
  const progressLabel = effectiveTotal > 0
    ? `${downloadedLabel} / ${formatBytes(effectiveTotal)}`
    : downloadedBytes > 0
      ? downloadedLabel
      : '...';
  const pct = progress >= 0 ? Math.min(100, Math.max(0, progress)) : 45;

  return (
    <SheetModal open={Boolean(update)} onClose={downloading ? () => {} : onLater} align="bottom">
      {update && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <img src={appLogo} alt="Salary Tracker" className="w-11 h-11 rounded-[12px] shrink-0 object-cover" />
            <div className="min-w-0">
              <h2 className="font-display text-[19px] font-bold leading-tight">
                {title}
              </h2>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5">
                Salary Tracker{versionLabel ? ` v${versionLabel}` : ''}
              </p>
            </div>
          </div>

          <ul className="max-h-[34dvh] overflow-y-auto no-scrollbar flex flex-col gap-1.5 pr-1">
            {(update.notes.length > 0 ? update.notes : [fallbackNote]).map((item, idx) => (
              <li key={`${idx}-${item}`} className="flex items-start gap-2 text-[13px] text-on-surface-variant leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {error && (
            <p className="text-[12px] text-error bg-error-container/50 rounded-[10px] px-3 py-2">{error}</p>
          )}

          <footer className="relative h-[44px] w-full mt-1">
            <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
              <defs>
                <filter id="liquid-merge">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
                  <feColorMatrix
                    in="blur"
                    mode="matrix"
                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                    result="goo"
                  />
                  <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                </filter>
              </defs>
            </svg>

            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{ opacity: downloading ? 0 : 1 }}
              transition={{ duration: 0.14, delay: downloading ? 0.14 : 0 }}
              style={{ filter: 'url(#liquid-merge)' }}
              className="pointer-events-none absolute inset-0"
            >
              <motion.span
                initial={false}
                animate={{ x: downloading ? 14 : 0, scaleX: downloading ? 1.06 : 1 }}
                transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                className="absolute inset-y-0 left-0 w-[calc(50%-6px)] rounded-full bg-primary origin-left will-change-transform"
              />
              <motion.span
                initial={false}
                animate={{ x: downloading ? -14 : 0, scaleX: downloading ? 1.06 : 1 }}
                transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                className="absolute inset-y-0 right-0 w-[calc(50%-6px)] rounded-full bg-primary origin-right will-change-transform"
              />
            </motion.div>

            <div
              className={`absolute inset-0 grid grid-cols-2 gap-3 ${
                downloading ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <button
                type="button"
                tabIndex={downloading ? -1 : 0}
                aria-hidden={downloading}
                onClick={onLater}
                className="w-full h-[44px] px-4 rounded-full bg-transparent text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
              >
                <motion.span
                  initial={false}
                  animate={{ opacity: downloading ? 0 : 1, x: downloading ? 12 : 0 }}
                  transition={{ duration: 0.12, delay: downloading ? 0 : 0.1 }}
                  className="inline-block"
                >
                  {laterLabel}
                </motion.span>
              </button>
              <button
                type="button"
                tabIndex={downloading ? -1 : 0}
                aria-hidden={downloading}
                onClick={onUpdate}
                className="w-full h-[44px] px-4 rounded-full bg-transparent text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
              >
                <motion.span
                  initial={false}
                  animate={{ opacity: downloading ? 0 : 1, x: downloading ? -12 : 0 }}
                  transition={{ duration: 0.12, delay: downloading ? 0 : 0.1 }}
                  className="inline-block"
                >
                  {updateLabel}
                </motion.span>
              </button>
            </div>

            <motion.div
              aria-hidden={!downloading}
              initial={false}
              animate={{
                opacity: downloading ? 1 : 0,
                scale: downloading ? 1 : 0.97
              }}
              transition={{
                duration: 0.18,
                delay: downloading ? 0.12 : 0,
                ease: [0.22, 1, 0.36, 1]
              }}
              className={`absolute inset-0 rounded-full bg-primary-container/60 border border-primary/25 overflow-hidden select-none will-change-transform ${
                downloading ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <motion.div
                initial={false}
                animate={{ scaleX: pct / 100 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute inset-0 bg-primary origin-left will-change-transform"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-11">
                <span className="font-mono text-[13px] font-semibold tabular-nums text-on-primary-container truncate">
                  {progressLabel}
                </span>
              </div>
              <motion.div
                initial={false}
                animate={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center px-11"
                aria-hidden="true"
              >
                <span className="font-mono text-[13px] font-semibold tabular-nums text-on-primary truncate">
                  {progressLabel}
                </span>
              </motion.div>
              <motion.button
                type="button"
                tabIndex={downloading ? 0 : -1}
                onClick={onCancel}
                aria-label={cancelLabel}
                initial={false}
                animate={{
                  opacity: downloading ? 1 : 0,
                  scale: downloading ? 1 : 0.65
                }}
                transition={{
                  duration: 0.16,
                  delay: downloading ? 0.16 : 0,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              >
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center ${
                    pct >= 88
                      ? 'bg-on-primary/20 text-on-primary'
                      : 'bg-surface/85 text-on-surface border border-outline-variant/60'
                  }`}
                >
                  <X size={15} strokeWidth={2.4} />
                </span>
              </motion.button>
            </motion.div>
          </footer>
        </div>
      )}
    </SheetModal>
  );
}
