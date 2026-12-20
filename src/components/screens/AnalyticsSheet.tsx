import { ArrowUpRight, Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { BottomSheet, Button, Card } from '@/components/ui/primitives';
import {
  formatHoursDecimal,
  formatMoney,
  getDailySeries,
  getMonthlyBreakdown,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceBreakdown
} from '@/lib/calculator';
import { DAY_LABELS, getText } from '@/lib/i18n';
import type { AppSettings, Week } from '@/lib/types';
import { cn, getWorkplaceColor } from '@/lib/utils';

type AnalyticsTab = 'overview' | 'history' | 'monthly';
type TimeFilter = 'week' | 'recent' | 'all';

interface AnalyticsSheetProps {
  open: boolean;
  weeks: Week[];
  currentWeek: Week;
  settings: AppSettings;
  onClose: () => void;
  onJumpToWeek: (weekId: string) => void;
  onDeleteWeek: (weekId: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
}

export function AnalyticsSheet({
  open,
  weeks,
  currentWeek,
  settings,
  onClose,
  onJumpToWeek,
  onDeleteWeek,
  onExportJson,
  onImportJson,
  onExportCsv
}: AnalyticsSheetProps) {
  const txt = getText(settings.language);
  const [tab, setTab] = useState<AnalyticsTab>('overview');
  const [filter, setFilter] = useState<TimeFilter>('week');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const filteredWeeks =
    filter === 'week' ? [currentWeek] : filter === 'recent' ? weeks.slice(-4) : weeks;

  const totalSalary = filteredWeeks.reduce((acc, w) => acc + getWeekTotals(w, settings).salary, 0);
  const totalHours =
    Math.round(filteredWeeks.reduce((acc, w) => acc + getWeekTotals(w, settings).hours, 0) * 100) / 100;
  const totalShifts = filteredWeeks.reduce((acc, w) => acc + w.shifts.length, 0);
  const avgHours = totalShifts > 0 ? totalHours / totalShifts : 0;

  const workplaces = getWorkplaceBreakdown(filteredWeeks, settings);
  const monthly = getMonthlyBreakdown(weeks, settings);

  const chartItems =
    filter === 'week'
      ? getDailySeries(currentWeek, settings).map((d) => ({
          label: DAY_LABELS[settings.language][d.day],
          value: d.salary
        }))
      : filteredWeeks.map((w) => ({
          label: w.name,
          value: getWeekTotals(w, settings).salary
        }));
  const maxChartVal = Math.max(1, ...chartItems.map((c) => c.value));

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={txt.analytics}
      closeLabel={txt.close}
      footer={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={onExportJson}>
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" />
              <span>{settings.language === 'en' ? 'Restore' : settings.language === 'ja' ? '復元' : 'Nhập'}</span>
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = '';
              }}
            />
          </div>
          <Button variant="primary" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>CSV</span>
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)]/60">
          {([
            ['overview', txt.tabOverview],
            ['history', txt.tabHistory],
            ['monthly', txt.tabMonthly]
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'h-9 rounded-full text-[12px] font-semibold transition-colors duration-100 cursor-pointer truncate px-2',
                tab === id
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--on-surface-variant)]'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' ? (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-1.5">
              {([
                ['week', txt.filterWeek],
                ['recent', txt.filter4Weeks],
                ['all', txt.filterAll]
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={cn(
                    'h-8 px-3 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors duration-100',
                    filter === id
                      ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)] border-[var(--primary)]/30'
                      : 'bg-[var(--surface)] text-[var(--on-surface-variant)] border-[var(--outline-variant)]'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Card className="p-3">
                <p className="text-[11px] text-[var(--on-surface-variant)] truncate">{txt.weekIncome}</p>
                <p className="font-mono text-[13px] font-bold tabular-nums text-[var(--on-surface)] mt-1 truncate">
                  {formatMoney(totalSalary, settings.currency)}
                </p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-[var(--on-surface-variant)] truncate">{txt.totalHours}</p>
                <p className="font-mono text-[13px] font-bold tabular-nums text-[var(--on-surface)] mt-1">
                  {formatHoursDecimal(totalHours)}
                </p>
                <p className="font-mono text-[10px] text-[var(--on-surface-variant)] tabular-nums">
                  {formatHoursDecimal(avgHours)}/ca
                </p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-[var(--on-surface-variant)] truncate">{txt.shiftsLabel}</p>
                <p className="font-mono text-[13px] font-bold tabular-nums text-[var(--on-surface)] mt-1">
                  {totalShifts}
                </p>
                <p className="text-[10px] text-[var(--on-surface-variant)] truncate">
                  {workplaces[0]?.workplace ?? '--'}
                </p>
              </Card>
            </div>

            <Card className="p-3.5">
              <div className="flex items-end gap-2 h-[120px] overflow-x-auto no-scrollbar pt-2">
                {chartItems.map((item) => {
                  const pct = item.value > 0 ? Math.max(12, Math.round((item.value / maxChartVal) * 100)) : 5;
                  return (
                    <div key={item.label} className="flex-1 min-w-[34px] flex flex-col items-center gap-1.5 h-full justify-end">
                      <div
                        className={cn(
                          'w-full max-w-[28px] rounded-[6px] transition-all duration-200',
                          item.value > 0 ? 'bg-[var(--primary)]' : 'bg-[var(--surface-container)]'
                        )}
                        style={{ height: `${pct}%` }}
                        title={`${item.label}: ${formatMoney(item.value, settings.currency)}`}
                      />
                      <span className="font-mono text-[10px] text-[var(--on-surface-variant)] truncate max-w-[44px]">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-3.5 flex flex-col gap-2.5">
              <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">{txt.workplaces}</p>
              {workplaces.length === 0 ? (
                <p className="text-[12px] text-[var(--on-surface-variant)] py-2">{txt.noData}</p>
              ) : (
                workplaces.map((wp) => {
                  const color = getWorkplaceColor(wp.workplace, settings.workplaceColors);
                  return (
                    <div key={wp.workplace} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cn('w-2 h-2 rounded-full shrink-0', color.dot)} />
                          <span className="font-medium truncate text-[var(--on-surface)]">{wp.workplace}</span>
                        </div>
                        <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--on-surface)] shrink-0">
                          {formatMoney(wp.salary, settings.currency)} ({wp.share}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-container)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(4, wp.share)}%`, backgroundColor: color.hex }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </Card>
          </div>
        ) : null}

        {tab === 'history' ? (
          <div className="flex flex-col gap-2">
            {[...weeks].reverse().map((w) => {
              const t = getWeekTotals(w, settings);
              return (
                <Card key={w.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[var(--on-surface)] truncate">{w.name}</p>
                    <p className="font-mono text-[11px] text-[var(--on-surface-variant)] tabular-nums mt-0.5">
                      {getWeekDateRange(w)} · {t.shiftCount} ca · {formatHoursDecimal(t.hours)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[13px] font-bold tabular-nums text-[var(--on-surface)] mr-1">
                      {formatMoney(t.salary, settings.currency)}
                    </span>
                    <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => onJumpToWeek(w.id)} aria-label={w.name}>
                      <ArrowUpRight className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="w-8 h-8 text-[var(--error)]" onClick={() => onDeleteWeek(w.id)} aria-label={txt.delete}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : null}

        {tab === 'monthly' ? (
          <div className="flex flex-col gap-2">
            {monthly.length === 0 ? (
              <Card className="p-6 text-center text-[13px] text-[var(--on-surface-variant)]">{txt.noData}</Card>
            ) : (
              monthly.map((m) => (
                <Card key={m.monthKey} className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[14px] font-bold text-[var(--on-surface)] tabular-nums">{m.label}</p>
                    <p className="font-mono text-[11px] text-[var(--on-surface-variant)] tabular-nums mt-0.5">
                      {m.shifts} ca · {formatHoursDecimal(m.hours)}
                    </p>
                  </div>
                  <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--primary)]">
                    {formatMoney(m.salary, settings.currency)}
                  </span>
                </Card>
              ))
            )}
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
