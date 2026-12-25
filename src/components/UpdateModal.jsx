import React from 'react';
import { motion } from 'motion/react';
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

  return (
    <SheetModal open={Boolean(update)} onClose={downloading ? () => {} : onLater} align="bottom">
      {update && (
        <div className="flex flex-col gap-4">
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

          {downloading && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px] text-on-surface-variant">
                <span>{isEn ? 'Downloading update' : isJa ? 'アップデートをダウンロード中' : 'Đang tải bản cập nhật'}</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {(() => {
                    const effectiveTotal = totalBytes > 0 ? totalBytes : update.sizeBytes || 0;
                    const downloadedLabel = downloadedBytes > 0 ? formatBytes(downloadedBytes) : '0 KB';
                    if (effectiveTotal > 0) return `${downloadedLabel} / ${formatBytes(effectiveTotal)}`;
                    return downloadedBytes > 0 ? downloadedLabel : '...';
                  })()}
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

          {downloading ? (
            <footer className="pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="w-full min-h-[44px] px-5 rounded-full bg-error text-surface text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                {cancelLabel}
              </button>
            </footer>
          ) : (
            <footer className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onLater}
                className="w-full min-h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                {laterLabel}
              </button>
              <button
                type="button"
                onClick={onUpdate}
                className="w-full min-h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                {updateLabel}
              </button>
            </footer>
          )}
        </div>
      )}
    </SheetModal>
  );
}
