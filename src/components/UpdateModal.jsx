import React from 'react';
import { motion } from 'motion/react';
import appLogo from '@/assets/logo.png';
import { SheetModal } from '@/components/ui/primitives';

export function UpdateModal({
  update,
  lang,
  downloading,
  progress,
  error,
  onSkip,
  onLater,
  onUpdate
}) {
  const isEn = lang === 'en';
  const isJa = lang === 'ja';

  const title = isEn ? 'Update available' : isJa ? 'アップデートがあります' : 'Có bản cập nhật mới';
  const whatsNewTitle = update
    ? isEn
      ? `What's new in ${update.version}`
      : isJa
        ? `${update.version} の新機能`
        : `Có gì mới trong ${update.version}`
    : '';
  const fallbackNote = isEn
    ? 'Performance improvements and bug fixes.'
    : isJa
      ? 'パフォーマンス改善と不具合修正。'
      : 'Cải thiện hiệu năng và sửa lỗi.';
  const fullNotesLabel = isEn ? 'Full release notes' : isJa ? 'リリースノート全文' : 'Xem ghi chú đầy đủ';
  const skipLabel = isEn ? "Don't ask again" : isJa ? '今後表示しない' : 'Không nhắc lại';
  const laterLabel = isEn ? 'Later' : isJa ? '後で' : 'Để sau';
  const updateLabel = downloading
    ? isEn
      ? 'Downloading...'
      : isJa
        ? 'ダウンロード中...'
        : 'Đang tải...'
    : isEn
      ? 'Update'
      : isJa
        ? '更新'
        : 'Cập nhật';

  return (
    <SheetModal open={Boolean(update)} onClose={downloading ? () => {} : onLater} align="bottom">
      {update && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <img src={appLogo} alt="Salary Tracker" className="w-11 h-11 rounded-[12px] shrink-0 object-cover" />
            <div className="min-w-0">
              <h2 className="font-display text-[19px] font-bold leading-tight">{title}</h2>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5">
                Salary Tracker {update.version}
                {update.sizeLabel ? ` · ${update.sizeLabel}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-[13px] font-semibold">{whatsNewTitle}</p>
            <ul className="max-h-[34dvh] overflow-y-auto no-scrollbar flex flex-col gap-1.5 pr-1">
              {(update.notes.length > 0 ? update.notes : [fallbackNote]).map((item, idx) => (
                <li key={`${idx}-${item}`} className="flex items-start gap-2 text-[13px] text-on-surface-variant leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              href={update.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] font-semibold text-primary hover:underline w-fit mt-1"
            >
              {fullNotesLabel}
            </a>
          </div>

          {downloading && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px] text-on-surface-variant">
                <span>{isEn ? 'Downloading update' : isJa ? 'アップデートをダウンロード中' : 'Đang tải bản cập nhật'}</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {progress >= 0 ? `${progress}%` : '...'}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${progress >= 0 ? progress : 45}%` }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="text-[12px] text-error bg-error-container/50 rounded-[10px] px-3 py-2">{error}</p>
          )}

          <footer className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={downloading}
              onClick={onSkip}
              className="text-[12px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer disabled:opacity-40"
            >
              {skipLabel}
            </button>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={downloading}
                onClick={onLater}
                className="min-h-[40px] px-3.5 rounded-full text-[13px] font-semibold text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-40"
              >
                {laterLabel}
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={onUpdate}
                className="min-h-[40px] px-5 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 disabled:opacity-70"
              >
                {updateLabel}
              </button>
            </div>
          </footer>
        </div>
      )}
    </SheetModal>
  );
}
