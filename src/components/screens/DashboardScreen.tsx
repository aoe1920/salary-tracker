import {
  BarChart3,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Pencil,
  Plus,
  ReceiptText,
  Sun,
  User,
  Wallet
} from 'lucide-react';
import { AvatarGlyph } from '@/components/ui/AvatarGlyph';
import { Badge, Button, Card } from '@/components/ui/primitives';
import {
  formatHoursDecimal,
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShiftShortDate,
  getDailySeries,
  getShiftEarnings,
  getShiftRate,
  getWeekDateRange,
  getWeekTotals
} from '@/lib/calculator';
import { DAY_LABELS, getText, SHIFT_TYPE_LABELS } from '@/lib/i18n';
import type { AppSettings, Shift, SyncState, ThemeMode, UserProfile, Week } from '@/lib/types';
import { cn, getWorkplaceColor } from '@/lib/utils';

interface DashboardScreenProps {
  weeks: Week[];
  currentWeek: Week;
  settings: AppSettings;
  theme: ThemeMode;
  user: UserProfile | null;
  syncState: SyncState;
  onToggleTheme: () => void;
  onOpenAccount: () => void;
  onSelectWeek: (weekId: string) => void;
  onStepWeek: (delta: -1 | 1) => void;
  onCreateWeek: () => void;
  onEditWeek: () => void;
  onAddShift: () => void;
  onEditShift: (shift: Shift) => void;
  onOpenSlip: () => void;
  onOpenAnalytics: () => void;
}

export function DashboardScreen({
  weeks,
  currentWeek,
  settings,
  theme,
  user,
  syncState,
  onToggleTheme,
  onOpenAccount,
  onSelectWeek,
  onStepWeek,
  onCreateWeek,
  onEditWeek,
  onAddShift,
  onEditShift,
  onOpenSlip,
  onOpenAnalytics
}: DashboardScreenProps) {
  const txt = getText(settings.language);
  const totals = getWeekTotals(currentWeek, settings);
  const daily = getDailySeries(currentWeek, settings);
  const maxDailySalary = Math.max(1, ...daily.map((d) => d.salary));
  const currentIdx = weeks.findIndex((w) => w.id === currentWeek.id);
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < weeks.length - 1;
  const weekRange = getWeekDateRange(currentWeek);

  const uniqueWorkplaces = Array.from(new Set(currentWeek.shifts.map((s) => s.workplace)));
  const now = new Date();
  const todayText = now.toLocaleDateString(
    settings.language === 'en' ? 'en-US' : settings.language === 'ja' ? 'ja-JP' : 'vi-VN',
    { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }
  );

  const weeklyGoalPct =
    settings.weeklyGoal > 0 ? Math.min(100, Math.round((totals.salary / settings.weeklyGoal) * 100)) : 0;

  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-[var(--bg)] pb-[104px]">
      <header className="sticky top-0 z-20 px-4 pt-safe pb-3 bg-[var(--bg)]/92 backdrop-blur-md border-b border-[var(--outline-variant)]/50">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[12px] bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-[var(--font-display)] text-[17px] font-bold leading-tight truncate text-[var(--on-surface)]">
                {txt.appName}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-mono text-[11px] text-[var(--on-surface-variant)] tabular-nums truncate">
                  {todayText}
                </span>
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full shrink-0',
                    syncState === 'synced'
                      ? 'bg-[var(--secondary)]'
                      : syncState === 'syncing'
                        ? 'bg-[var(--primary)] animate-pulse'
                        : syncState === 'pending'
                          ? 'bg-[var(--tertiary)]'
                          : syncState === 'error'
                            ? 'bg-[var(--error)]'
                            : 'bg-[var(--outline)]'
                  )}
                  aria-label={syncState}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="icon" onClick={onToggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={txt.profile}
              className="w-10 h-10 rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] inline-flex items-center justify-center overflow-hidden cursor-pointer active:scale-95 transition-transform duration-100"
            >
              {user ? (
                <AvatarGlyph avatarId={settings.avatar} label={user.username} className="w-full h-full" />
              ) : (
                <User className="w-4 h-4 text-[var(--on-surface)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 flex flex-col gap-4">
        <section className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-[var(--font-display)] text-[22px] font-bold leading-tight truncate text-[var(--on-surface)]">
                  {currentWeek.name}
                </h2>
                <Button variant="ghost" size="icon" className="w-8 h-8" onClick={onEditWeek} aria-label={txt.editWeek}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </div>
              <p className="font-mono text-[12px] text-[var(--on-surface-variant)] tabular-nums mt-0.5">
                {weekRange}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onCreateWeek} className="shrink-0">
              <Plus className="w-4 h-4" />
              <span>{settings.language === 'en' ? 'New' : settings.language === 'ja' ? '新規' : 'Tuần mới'}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="w-9 h-9 shrink-0"
              disabled={!canPrev}
              onClick={() => onStepWeek(-1)}
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {weeks.map((w) => {
                const active = w.id === currentWeek.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWeek(w.id)}
                    className={cn(
                      'h-9 px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer border',
                      active
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                        : 'bg-[var(--surface)] text-[var(--on-surface-variant)] border-[var(--outline-variant)] hover:bg-[var(--surface-low)]'
                    )}
                  >
                    {w.name}
                  </button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="icon"
              className="w-9 h-9 shrink-0"
              disabled={!canNext}
              onClick={() => onStepWeek(1)}
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <Card className="p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">{txt.weekIncome}</p>
                <p className="font-[var(--font-display)] text-[30px] font-bold leading-tight tracking-tight text-[var(--on-surface)] tabular-nums mt-0.5">
                  {formatMoney(totals.salary, settings.currency)}
                </p>
              </div>
              <Badge className="bg-[var(--primary-container)] text-[var(--on-primary-container)] font-mono tabular-nums">
                {totals.shiftCount} {settings.language === 'en' ? 'shifts' : settings.language === 'ja' ? '件' : 'ca'}
              </Badge>
            </div>

            {settings.weeklyGoal > 0 ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--on-surface-variant)]">
                  <span>{txt.weeklyGoal}</span>
                  <span>
                    {weeklyGoalPct}% · {formatMoney(settings.weeklyGoal, settings.currency)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--surface-container)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-200"
                    style={{ width: `${weeklyGoalPct}%` }}
                  />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--outline-variant)]/50">
              <div className="flex items-center gap-2 pt-2">
                <div className="w-8 h-8 rounded-[10px] bg-[var(--surface-low)] flex items-center justify-center text-[var(--primary)] shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--on-surface-variant)] truncate">{txt.totalHours}</p>
                  <p className="font-mono text-[13px] font-semibold tabular-nums text-[var(--on-surface)]">
                    {formatHoursLong(totals.hours)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <div className="w-8 h-8 rounded-[10px] bg-[var(--surface-low)] flex items-center justify-center text-[var(--secondary)] shrink-0">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--on-surface-variant)] truncate">{txt.workplaces}</p>
                  <p className="font-mono text-[13px] font-semibold tabular-nums text-[var(--on-surface)]">
                    {uniqueWorkplaces.length} · {formatHoursDecimal(totals.avgHours)}/ca
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-3.5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-semibold text-[var(--on-surface-variant)]">{txt.weeklyTrend}</span>
              <span className="font-mono text-[11px] text-[var(--on-surface-variant)] tabular-nums">
                {DAY_LABELS[settings.language].T2} – {DAY_LABELS[settings.language].CN}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end h-[72px]">
              {daily.map((d) => {
                const heightPct = d.salary > 0 ? Math.max(14, Math.round((d.salary / maxDailySalary) * 100)) : 6;
                return (
                  <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className={cn(
                        'w-full max-w-[26px] rounded-[6px] transition-all duration-200',
                        d.salary > 0 ? 'bg-[var(--primary)]' : 'bg-[var(--surface-container)]'
                      )}
                      style={{ height: `${heightPct}%` }}
                      title={`${DAY_LABELS[settings.language][d.day]}: ${formatMoney(d.salary, settings.currency)}`}
                    />
                    <span className="font-mono text-[10px] font-medium text-[var(--on-surface-variant)]">
                      {DAY_LABELS[settings.language][d.day]}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </section>

        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="font-[var(--font-display)] text-[16px] font-semibold text-[var(--on-surface)]">
              {txt.shiftsTitle}
            </h3>
            <span className="font-mono text-[12px] text-[var(--on-surface-variant)] tabular-nums">
              {totals.shiftCount} {settings.language === 'en' ? 'total' : settings.language === 'ja' ? '件' : 'ca'}
            </span>
          </div>

          {currentWeek.shifts.length === 0 ? (
            <Card className="py-10 px-4 flex flex-col items-center text-center gap-2.5">
              <div className="w-11 h-11 rounded-full bg-[var(--surface-low)] flex items-center justify-center text-[var(--on-surface-variant)]">
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-[var(--on-surface)]">{txt.emptyShiftsTitle}</p>
              <p className="text-[12px] text-[var(--on-surface-variant)] max-w-[240px]">{txt.emptyShiftsDesc}</p>
              <Button size="sm" onClick={onAddShift} className="mt-1">
                <Plus className="w-4 h-4" />
                <span>{txt.addShift}</span>
              </Button>
            </Card>
          ) : (
            <div className="flex flex-col gap-2">
              {currentWeek.shifts.map((shift) => {
                const color = getWorkplaceColor(shift.workplace, settings.workplaceColors);
                const earned = getShiftEarnings(shift, settings, currentWeek);
                const rate = getShiftRate(shift, settings, currentWeek);
                const shortDate = formatShiftShortDate(currentWeek, shift.day);

                return (
                  <button
                    key={shift.id}
                    type="button"
                    onClick={() => onEditShift(shift)}
                    className="w-full text-left rounded-[16px] bg-[var(--surface)] border border-[var(--outline-variant)]/80 p-3.5 hover:bg-[var(--surface-low)] active:scale-[0.99] transition-all duration-100 cursor-pointer flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge className={cn(color.bg, color.text, 'shrink-0')}>
                          <span className={cn('w-1.5 h-1.5 rounded-full', color.dot)} />
                          <span className="truncate max-w-[140px]">{shift.workplace}</span>
                        </Badge>
                        <span className="text-[12px] font-medium text-[var(--on-surface-variant)] shrink-0">
                          {SHIFT_TYPE_LABELS[settings.language][shift.type]}
                        </span>
                      </div>

                      <span className="font-mono text-[14px] font-semibold text-[var(--on-surface)] tabular-nums shrink-0">
                        {formatMoney(earned, settings.currency)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2 font-mono tabular-nums text-[var(--on-surface-variant)] min-w-0">
                        <span className="font-semibold text-[var(--on-surface)]">
                          {DAY_LABELS[settings.language][shift.day]}
                          {shortDate ? ` ${shortDate}` : ''}
                        </span>
                        <span>·</span>
                        <span>
                          {shift.start} – {shift.end}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--on-surface-variant)] tabular-nums shrink-0">
                        {formatHoursDecimal(shift.hours)} · {formatRate(rate, settings.currency)}
                      </span>
                    </div>

                    {(shift.otRate !== 1 || shift.allowance > 0 || shift.deduction > 0 || shift.note) ? (
                      <div className="flex items-center flex-wrap gap-1.5 pt-1 border-t border-[var(--outline-variant)]/45">
                        {shift.otRate !== 1 ? (
                          <Badge className="bg-[var(--tertiary-container)] text-[var(--on-tertiary-container)] font-mono tabular-nums">
                            OT x{shift.otRate}
                          </Badge>
                        ) : null}
                        {shift.allowance > 0 ? (
                          <Badge className="bg-[var(--secondary-container)] text-[var(--on-secondary-container)] font-mono tabular-nums">
                            +{formatMoney(shift.allowance, settings.currency)}
                          </Badge>
                        ) : null}
                        {shift.deduction > 0 ? (
                          <Badge className="bg-[var(--error-container)] text-[var(--on-error-container)] font-mono tabular-nums">
                            -{formatMoney(shift.deduction, settings.currency)}
                          </Badge>
                        ) : null}
                        {shift.note ? (
                          <span className="text-[11px] text-[var(--on-surface-variant)] truncate max-w-full">
                            {shift.note}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none px-4 pb-safe">
        <nav
          aria-label="Primary actions"
          className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-2 rounded-full bg-[var(--surface)]/95 backdrop-blur-md border border-[var(--outline-variant)] shadow-lg"
        >
          <Button
            variant="ghost"
            size="icon"
            className="w-11 h-11"
            disabled={!canPrev}
            onClick={() => onStepWeek(-1)}
            aria-label="Previous week"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="w-11 h-11"
            onClick={onOpenSlip}
            aria-label={txt.paySlip}
          >
            <ReceiptText className="w-5 h-5" />
          </Button>

          <Button
            variant="primary"
            size="icon"
            className="w-13 h-13 mx-1 shadow-sm"
            onClick={onAddShift}
            aria-label={txt.addShift}
          >
            <Plus className="w-6 h-6" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="w-11 h-11"
            onClick={onOpenAnalytics}
            aria-label={txt.analytics}
          >
            <BarChart3 className="w-5 h-5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="w-11 h-11"
            disabled={!canNext}
            onClick={() => onStepWeek(1)}
            aria-label="Next week"
          >
            <ChevronRight className="w-5 h-5" />
          </Button>
        </nav>
      </div>
    </div>
  );
}
