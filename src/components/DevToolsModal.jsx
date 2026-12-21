import React, { useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Trash2 } from 'lucide-react';
import { SheetModal } from '@/components/ui/primitives';
import { getDeviceAbi } from '@/lib/updater';

function getWebGlInfo() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      return {
        version: 'Unavailable',
        vendor: 'Unavailable',
        renderer: 'Unavailable'
      };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const version = gl.getParameter(gl.VERSION);
    return {
      version: version ? String(version) : 'WebGL',
      vendor: vendor ? String(vendor) : 'Unavailable',
      renderer: renderer ? String(renderer) : 'WebGL'
    };
  } catch {
    return {
      version: 'Unavailable',
      vendor: 'Unavailable',
      renderer: 'Unavailable'
    };
  }
}

function formatBuildTime(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

export function DevToolsModal({ open, onClose, appVersion, onClearTempCache }) {
  const [abi, setAbi] = useState('—');

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getDeviceAbi().then((value) => {
      if (active) setAbi(value);
    });
    return () => {
      active = false;
    };
  }, [open]);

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

  const glInfo = useMemo(
    () => (open ? getWebGlInfo() : { version: '—', vendor: '—', renderer: '—' }),
    [open]
  );

  const viewportInfo = typeof window !== 'undefined'
    ? `${window.innerWidth}x${window.innerHeight} @ ${window.devicePixelRatio || 1}x`
    : '—';

  const localeTz = useMemo(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return `${navigator.language || 'en'} · ${tz}`;
    } catch {
      return '—';
    }
  }, []);

  const infoRows = [
    { label: 'Version', value: `v${appVersion}` },
    { label: 'Build ID', value: buildId },
    { label: 'Build time', value: buildTime },
    { label: 'Platform', value: Capacitor.isNativePlatform() ? 'Android' : 'Web' },
    { label: 'ABI', value: abi },
    { label: 'GL Version', value: glInfo.version },
    { label: 'GL Vendor', value: glInfo.vendor },
    { label: 'GL Renderer', value: glInfo.renderer },
    { label: 'Viewport', value: viewportInfo },
    { label: 'Locale / TZ', value: localeTz },
    { label: 'Network', value: typeof navigator !== 'undefined' && navigator.onLine ? 'Online' : 'Offline' },
    { label: 'Supabase', value: 'Synced' },
    { label: 'Local storage', value: `${storageKb} KB` }
  ];

  return (
    <SheetModal open={open} onClose={onClose} align="bottom" title="Technical profile">
      <div className="rounded-[14px] bg-surface-low border border-outline-variant/60 divide-y divide-outline-variant/40 overflow-y-auto max-h-[52dvh] no-scrollbar">
        {infoRows.map((row) => (
          <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]">
            <span className="text-on-surface-variant font-medium shrink-0">{row.label}</span>
            <span className="font-mono font-semibold text-on-surface text-right truncate max-w-[65%]" title={row.value}>
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onClearTempCache?.()}
        className="w-full min-h-[44px] px-4 rounded-full border border-error/40 text-error text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
      >
        <Trash2 size={15} />
        <span>Clear temp cache</span>
      </button>
    </SheetModal>
  );
}
