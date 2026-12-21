import React, { useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { Copy, Play, Trash2 } from 'lucide-react';
import { SheetModal } from '@/components/ui/primitives';

function getWebGlRenderer() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return 'Unavailable';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const name = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      if (name) return String(name);
    }
    return String(gl.getParameter(gl.RENDERER) || 'WebGL');
  } catch {
    return 'Unavailable';
  }
}

function formatBuildTime(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function DevToolsModal({
  open,
  onClose,
  appVersion,
  syncState,
  supabaseReady,
  onReplaySplash,
  onCopyDebug,
  onClearTempCache
}) {
  const buildId = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'local';
  const buildTime = typeof __BUILD_TIME__ !== 'undefined' ? formatBuildTime(__BUILD_TIME__) : '—';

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

  const glRenderer = useMemo(() => (open ? getWebGlRenderer() : '—'), [open]);
  const viewportInfo = typeof window !== 'undefined'
    ? `${window.innerWidth}×${window.innerHeight} @ ${window.devicePixelRatio || 1}x`
    : '—';
  const localeTz = useMemo(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return `${navigator.language || 'vi'} · ${tz}`;
    } catch {
      return '—';
    }
  }, []);

  const infoRows = [
    { label: 'Phiên bản', value: `v${appVersion}` },
    { label: 'Build ID', value: buildId },
    { label: 'Build time', value: buildTime },
    { label: 'Nền tảng', value: Capacitor.isNativePlatform() ? 'Android (Capacitor)' : 'Web' },
    { label: 'GL Renderer', value: glRenderer },
    { label: 'Viewport', value: viewportInfo },
    { label: 'Locale / TZ', value: localeTz },
    { label: 'Mạng', value: typeof navigator !== 'undefined' && navigator.onLine ? 'Online' : 'Offline' },
    { label: 'Supabase', value: `${supabaseReady ? 'Ready' : 'Off'} · ${syncState}` },
    { label: 'Lưu cục bộ', value: `${storageKb} KB` }
  ];

  const debugPayload = infoRows.map((r) => `${r.label}: ${r.value}`).join('\n');

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
      title="Hồ sơ kỹ thuật"
      subtitle="Thông số build, đồ họa và chẩn đoán"
    >
      <div className="rounded-[14px] bg-surface-low border border-outline-variant/60 divide-y divide-outline-variant/40 overflow-y-auto max-h-[44dvh] no-scrollbar">
        {infoRows.map((row) => (
          <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]">
            <span className="text-on-surface-variant font-medium shrink-0">{row.label}</span>
            <span className="font-mono font-semibold text-on-surface text-right truncate max-w-[65%]" title={row.value}>
              {row.value}
            </span>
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
