import React, { useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { Copy, Play, Trash2 } from 'lucide-react';
import { SheetModal } from '@/components/ui/primitives';

export function DevToolsModal({
  open,
  onClose,
  appVersion,
  state,
  user,
  syncState,
  supabaseReady,
  onReplaySplash,
  onCopyDebug,
  onClearTempCache
}) {
  const storageKb = useMemo(() => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        bytes += (k.length + v.length) * 2;
      }
      return (bytes / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }, [open]);

  const totalShifts = useMemo(
    () => (state?.weeks || []).reduce((sum, w) => sum + (w.shifts?.length || 0), 0),
    [state]
  );

  const infoRows = [
    { label: 'Phiên bản', value: `v${appVersion}` },
    { label: 'Nền tảng', value: Capacitor.isNativePlatform() ? 'Android (Capacitor)' : 'Web' },
    { label: 'Mạng', value: typeof navigator !== 'undefined' && navigator.onLine ? 'Trực tuyến' : 'Ngoại tuyến' },
    { label: 'Supabase', value: `${supabaseReady ? 'Sẵn sàng' : 'Tắt'} · ${syncState}` },
    { label: 'Tài khoản', value: user?.username ? `@${user.username}` : 'Khách' },
    { label: 'Dữ liệu', value: `${state?.weeks?.length || 0} tuần · ${totalShifts} ca · ${state?.settings?.workplaces?.length || 0} nơi làm` },
    { label: 'Lưu cục bộ', value: `${storageKb} KB` }
  ];

  const debugPayload = infoRows.map((r) => `${r.label}: ${r.value}`).join('\n');

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
      title="Hồ sơ kỹ thuật"
      subtitle="Thông tin ứng dụng và công cụ chẩn đoán"
    >
      <div className="rounded-[14px] bg-surface-low border border-outline-variant/60 divide-y divide-outline-variant/40 overflow-hidden">
        {infoRows.map((row) => (
          <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]">
            <span className="text-on-surface-variant font-medium shrink-0">{row.label}</span>
            <span className="font-mono font-semibold text-on-surface text-right truncate">{row.value}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            onClose();
            onReplaySplash?.();
          }}
          className="w-full min-h-[44px] px-4 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container active:scale-[0.98]"
        >
          <Play size={15} />
          <span>Phát lại animation mở app</span>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onCopyDebug?.(debugPayload)}
            className="min-h-[44px] px-3 rounded-full bg-surface border border-outline-variant text-on-surface text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-surface-container active:scale-[0.98]"
          >
            <Copy size={14} />
            <span>Copy debug</span>
          </button>
          <button
            type="button"
            onClick={() => onClearTempCache?.()}
            className="min-h-[44px] px-3 rounded-full border border-error/40 text-error text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Trash2 size={14} />
            <span>Xóa cache tạm</span>
          </button>
        </div>
      </div>
    </SheetModal>
  );
}
