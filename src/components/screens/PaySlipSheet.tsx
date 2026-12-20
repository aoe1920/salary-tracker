import { Copy, Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BottomSheet, Button } from '@/components/ui/primitives';
import {
  formatHoursDecimal,
  formatMoney,
  formatShiftShortDate,
  getShiftEarnings,
  getWeekDateRange,
  getWeekTotals
} from '@/lib/calculator';
import { DAY_LABELS, getText } from '@/lib/i18n';
import { exportDataUrlImage } from '@/lib/native';
import type { AppSettings, Week } from '@/lib/types';
import { slugify } from '@/lib/utils';

interface PaySlipSheetProps {
  open: boolean;
  week: Week;
  settings: AppSettings;
  onClose: () => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'error') => void;
}

export function PaySlipSheet({ open, week, settings, onClose, onNotify }: PaySlipSheetProps) {
  const txt = getText(settings.language);
  const [includeMoney, setIncludeMoney] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 760;
    const rowH = 52;
    const headerH = 148;
    const footerH = 104;
    const bodyRows = Math.max(1, week.shifts.length);
    const height = headerH + bodyRows * rowH + footerH;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#1a73e8';
    ctx.fillRect(0, 0, width, 10);

    ctx.fillStyle = '#202124';
    ctx.font = '700 30px "Wix Madefor Display", sans-serif';
    ctx.fillText('Salary Tracker', 40, 62);

    ctx.fillStyle = '#5f6368';
    ctx.font = '500 18px "Instrument Sans", sans-serif';
    ctx.fillText(`${week.name} · ${getWeekDateRange(week)}`, 40, 96);

    ctx.fillStyle = '#dadce0';
    ctx.fillRect(40, 118, width - 80, 1);

    ctx.fillStyle = '#5f6368';
    ctx.font = '600 14px "Source Code Pro", monospace';
    ctx.fillText('DAY', 40, 140);
    ctx.fillText('WORKPLACE', 160, 140);
    ctx.fillText('TIME', 410, 140);
    ctx.fillText('HOURS', 560, 140);
    if (includeMoney) ctx.fillText('PAY', 655, 140);

    if (week.shifts.length === 0) {
      ctx.fillStyle = '#5f6368';
      ctx.font = '400 18px "Instrument Sans", sans-serif';
      ctx.fillText(txt.noData, 40, headerH + 34);
    } else {
      week.shifts.forEach((s, idx) => {
        const y = headerH + idx * rowH;
        if (idx % 2 === 0) {
          ctx.fillStyle = '#f8f9fa';
          ctx.fillRect(32, y + 6, width - 64, rowH - 8);
        }
        const dayStr = `${DAY_LABELS[settings.language][s.day]} ${formatShiftShortDate(week, s.day)}`;
        ctx.fillStyle = '#202124';
        ctx.font = '600 16px "Source Code Pro", monospace';
        ctx.fillText(dayStr, 40, y + 34);

        ctx.font = '500 16px "Instrument Sans", sans-serif';
        ctx.fillText(s.workplace.slice(0, 22), 160, y + 34);

        ctx.font = '500 15px "Source Code Pro", monospace';
        ctx.fillText(`${s.start}-${s.end}`, 410, y + 34);
        ctx.fillText(formatHoursDecimal(s.hours), 560, y + 34);
        if (includeMoney) {
          ctx.fillStyle = '#174ea6';
          ctx.fillText(formatMoney(getShiftEarnings(s, settings, week), settings.currency), 640, y + 34);
        }
      });
    }

    const totals = getWeekTotals(week, settings);
    const fy = headerH + bodyRows * rowH + 14;
    ctx.fillStyle = '#dadce0';
    ctx.fillRect(40, fy, width - 80, 1);

    ctx.fillStyle = '#202124';
    ctx.font = '700 20px "Wix Madefor Display", sans-serif';
    ctx.fillText(`${totals.shiftCount} ${txt.shiftsLabel} · ${formatHoursDecimal(totals.hours)}`, 40, fy + 48);

    if (includeMoney) {
      ctx.fillStyle = '#1a73e8';
      ctx.textAlign = 'right';
      ctx.fillText(formatMoney(totals.salary, settings.currency), width - 40, fy + 48);
      ctx.textAlign = 'left';
    }
  }, [open, week, settings, includeMoney, txt.noData, txt.shiftsLabel]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    await exportDataUrlImage(`PaySlip_${slugify(week.name)}.png`, canvas.toDataURL('image/png'));
    onNotify(txt.downloadPng, 'success');
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
      onNotify('Clipboard unavailable', 'error');
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      onNotify(txt.copyImage, 'success');
    } catch {
      onNotify('Clipboard unavailable', 'error');
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={txt.paySlip}
      subtitle={`${week.name} · ${getWeekDateRange(week)}`}
      closeLabel={txt.close}
      footer={
        <div className="flex items-center gap-2">
          <Button variant="outline" className="flex-1" onClick={handleCopy}>
            <Copy className="w-4 h-4" />
            <span>{txt.copyImage}</span>
          </Button>
          <Button variant="primary" className="flex-1" onClick={handleDownload}>
            <Download className="w-4 h-4" />
            <span>PNG</span>
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="rounded-[14px] overflow-hidden border border-[var(--outline-variant)] bg-white">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <label className="flex items-center gap-2.5 px-3.5 py-3 rounded-[12px] bg-[var(--surface-low)] border border-[var(--outline-variant)]/70 cursor-pointer">
          <input
            type="checkbox"
            checked={includeMoney}
            onChange={(e) => setIncludeMoney(e.target.checked)}
            className="w-4 h-4 accent-[var(--primary)]"
          />
          <span className="text-[13px] font-medium text-[var(--on-surface)]">{txt.showMoney}</span>
        </label>
      </div>
    </BottomSheet>
  );
}
