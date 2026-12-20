import { ChevronDown, LogOut, Pencil, Plus, Shuffle, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AVATAR_PRESETS, AvatarGlyph, pickRandomAvatarId } from '@/components/ui/AvatarGlyph';
import { Badge, BottomSheet, Button, Card, Input, Label } from '@/components/ui/primitives';
import {
  formatHoursDecimal,
  formatMoney,
  formatNumberInput,
  formatRate,
  getMonthlyBreakdown,
  getWeekTotals,
  parseNumericInput
} from '@/lib/calculator';
import { getText } from '@/lib/i18n';
import { updatePassword } from '@/lib/supabase';
import { CURRENCIES, LANGUAGES, type AppSettings, type UserProfile, type Week } from '@/lib/types';
import { cn, getWorkplaceColor } from '@/lib/utils';

interface ProfileSheetProps {
  open: boolean;
  user: UserProfile | null;
  weeks: Week[];
  currentWeek: Week;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateUsername: (username: string) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'error') => void;
}

export function ProfileSheet({
  open,
  user,
  weeks,
  currentWeek,
  settings,
  onClose,
  onUpdateSettings,
  onUpdateUsername,
  onOpenAuth,
  onSignOut,
  onDeleteAccount,
  onNotify
}: ProfileSheetProps) {
  const txt = getText(settings.language);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.username ?? '');
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [weekGoalDraft, setWeekGoalDraft] = useState(formatNumberInput(settings.weeklyGoal));
  const [monthGoalDraft, setMonthGoalDraft] = useState(formatNumberInput(settings.monthlyGoal));
  const [wpOpen, setWpOpen] = useState(true);
  const [newWpName, setNewWpName] = useState('');
  const [newWpRate, setNewWpRate] = useState('25.000');
  const [pwOpen, setPwOpen] = useState(false);
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');

  const totalShifts = weeks.reduce((sum, w) => sum + w.shifts.length, 0);
  const totalHours = weeks.reduce((sum, w) => sum + getWeekTotals(w, settings).hours, 0);
  const monthlyStats = getMonthlyBreakdown(weeks, settings);
  const currentMonthEarned = monthlyStats[0]?.salary ?? 0;
  const currentWeekEarned = getWeekTotals(currentWeek, settings).salary;
  const monthlyPct =
    settings.monthlyGoal > 0 ? Math.min(100, Math.round((currentMonthEarned / settings.monthlyGoal) * 100)) : 0;

  const handleAddWorkplace = () => {
    const clean = newWpName.trim();
    if (!clean || settings.workplaces.includes(clean)) return;
    const rate = parseNumericInput(newWpRate);
    onUpdateSettings({
      ...settings,
      workplaces: [...settings.workplaces, clean],
      workplaceRates: { ...settings.workplaceRates, [clean]: rate }
    });
    setNewWpName('');
    setNewWpRate('25.000');
  };

  const handleDeleteWorkplace = (wp: string) => {
    if (settings.workplaces.length <= 1) return;
    const nextList = settings.workplaces.filter((item) => item !== wp);
    const nextRates = { ...settings.workplaceRates };
    delete nextRates[wp];
    onUpdateSettings({
      ...settings,
      workplaces: nextList,
      workplaceRates: nextRates,
      defaultWorkplace: settings.defaultWorkplace === wp ? nextList[0] : settings.defaultWorkplace
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={txt.profile}
      closeLabel={txt.close}
      footer={
        user ? (
          <div className="flex items-center justify-between gap-2">
            <Button variant="danger" size="sm" onClick={onDeleteAccount}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>{txt.deleteAccount}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onSignOut}>
              <LogOut className="w-3.5 h-3.5" />
              <span>{txt.signOut}</span>
            </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" onClick={onOpenAuth}>
            {txt.signIn} / {txt.register}
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-3.5">
        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAvatarOpen((v) => !v)}
              className="w-14 h-14 rounded-full border-2 border-[var(--primary)] overflow-hidden cursor-pointer shrink-0"
              aria-label="Choose avatar"
            >
              <AvatarGlyph
                avatarId={settings.avatar}
                label={user?.username ?? 'G'}
                className="w-full h-full"
              />
            </button>

            <div className="min-w-0 flex-1">
              {user && editingName ? (
                <div className="flex items-center gap-1.5">
                  <Input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="h-9 text-[13px] font-mono"
                    maxLength={24}
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      const clean = nameDraft.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
                      if (clean) onUpdateUsername(clean);
                      setEditingName(false);
                    }}
                  >
                    {txt.save}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <p className="font-mono text-[15px] font-bold truncate text-[var(--on-surface)]">
                    {user ? `@${user.username}` : 'Guest'}
                  </p>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(user.username);
                        setEditingName(true);
                      }}
                      className="text-[var(--on-surface-variant)] cursor-pointer p-1"
                      aria-label="Edit username"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              )}
              <p className="text-[12px] text-[var(--on-surface-variant)] truncate mt-0.5">
                {user ? user.email : txt.guestMode}
              </p>
            </div>
          </div>

          {avatarOpen ? (
            <div className="pt-2.5 border-t border-[var(--outline-variant)]/50 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--on-surface-variant)]">Avatar</span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-8 px-2.5 text-[11px]"
                  onClick={() =>
                    onUpdateSettings({ ...settings, avatar: pickRandomAvatarId(settings.avatar) })
                  }
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Random</span>
                </Button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, avatar: p.id })}
                    className={cn(
                      'p-1 rounded-full border-2 cursor-pointer flex items-center justify-center',
                      settings.avatar === p.id ? 'border-[var(--primary)]' : 'border-transparent'
                    )}
                  >
                    <AvatarGlyph avatarId={p.id} label={user?.username ?? 'G'} className="w-10 h-10" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Card className="p-2.5 text-center">
            <p className="text-[10px] text-[var(--on-surface-variant)]">{txt.totalWeeks}</p>
            <p className="font-mono text-[15px] font-bold tabular-nums text-[var(--on-surface)] mt-0.5">
              {weeks.length}
            </p>
          </Card>
          <Card className="p-2.5 text-center">
            <p className="text-[10px] text-[var(--on-surface-variant)]">{txt.totalShifts}</p>
            <p className="font-mono text-[15px] font-bold tabular-nums text-[var(--on-surface)] mt-0.5">
              {totalShifts}
            </p>
          </Card>
          <Card className="p-2.5 text-center">
            <p className="text-[10px] text-[var(--on-surface-variant)]">{txt.totalHours}</p>
            <p className="font-mono text-[15px] font-bold tabular-nums text-[var(--on-surface)] mt-0.5">
              {formatHoursDecimal(totalHours)}
            </p>
          </Card>
        </div>

        <Card className="p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--on-surface)]">{txt.incomeGoals}</span>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 px-3 text-[11px]"
              onClick={() => {
                setWeekGoalDraft(formatNumberInput(settings.weeklyGoal));
                setMonthGoalDraft(formatNumberInput(settings.monthlyGoal));
                setGoalsOpen((v) => !v);
              }}
            >
              {txt.editGoals}
            </Button>
          </div>

          {goalsOpen ? (
            <div className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="goal-week">{txt.weeklyGoal}</Label>
                  <Input
                    id="goal-week"
                    inputMode="numeric"
                    className="h-9 font-mono tabular-nums text-[12px]"
                    value={weekGoalDraft}
                    onChange={(e) => setWeekGoalDraft(formatNumberInput(parseNumericInput(e.target.value)))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="goal-month">{txt.monthlyGoal}</Label>
                  <Input
                    id="goal-month"
                    inputMode="numeric"
                    className="h-9 font-mono tabular-nums text-[12px]"
                    value={monthGoalDraft}
                    onChange={(e) => setMonthGoalDraft(formatNumberInput(parseNumericInput(e.target.value)))}
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  onUpdateSettings({
                    ...settings,
                    weeklyGoal: parseNumericInput(weekGoalDraft),
                    monthlyGoal: parseNumericInput(monthGoalDraft)
                  });
                  setGoalsOpen(false);
                }}
              >
                {txt.save}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--on-surface-variant)]">
                <span>
                  {txt.monthlyGoal}: {formatMoney(currentMonthEarned, settings.currency)}
                </span>
                <span>{settings.monthlyGoal > 0 ? `${monthlyPct}%` : '--'}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-container)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--secondary)] transition-all duration-200"
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
              <p className="text-[11px] font-mono tabular-nums text-[var(--on-surface-variant)]">
                {txt.weeklyGoal}: {formatMoney(currentWeekEarned, settings.currency)}
                {settings.weeklyGoal > 0 ? ` / ${formatMoney(settings.weeklyGoal, settings.currency)}` : ''}
              </p>
            </div>
          )}
        </Card>

        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--on-surface)]">{txt.language}</span>
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)]/60">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, language: lang })}
                  className={cn(
                    'h-7 px-2.5 rounded-full font-mono text-[11px] font-semibold uppercase cursor-pointer',
                    settings.language === lang
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--on-surface-variant)]'
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--on-surface)]">{txt.currency}</span>
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)]/60">
              {CURRENCIES.map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, currency: cur })}
                  className={cn(
                    'h-7 px-2.5 rounded-full font-mono text-[11px] font-semibold cursor-pointer',
                    settings.currency === cur
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--on-surface-variant)]'
                  )}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-3.5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setWpOpen((v) => !v)}
            className="flex items-center justify-between w-full text-[13px] font-semibold text-[var(--on-surface)] cursor-pointer"
          >
            <span>
              {txt.workplaceManager} ({settings.workplaces.length})
            </span>
            <ChevronDown className={cn('w-4 h-4 transition-transform', wpOpen && 'rotate-180')} />
          </button>

          {wpOpen ? (
            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex items-center gap-1.5">
                <Input
                  value={newWpName}
                  onChange={(e) => setNewWpName(e.target.value)}
                  placeholder={txt.addWorkplaceName}
                  className="h-9 text-[13px] flex-1"
                />
                <Input
                  inputMode="numeric"
                  value={newWpRate}
                  onChange={(e) => setNewWpRate(formatNumberInput(parseNumericInput(e.target.value)))}
                  placeholder="25.000"
                  className="h-9 text-[12px] font-mono tabular-nums w-[96px]"
                />
                <Button size="icon" className="w-9 h-9 shrink-0" onClick={handleAddWorkplace} aria-label="Add workplace">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex flex-col gap-1.5">
                {settings.workplaces.map((wp) => {
                  const color = getWorkplaceColor(wp, settings.workplaceColors);
                  const isDefault = wp === settings.defaultWorkplace;
                  return (
                    <div
                      key={wp}
                      className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--outline-variant)]/70 bg-[var(--surface-low)] px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={cn('w-2 h-2 rounded-full shrink-0', color.dot)} />
                        <span className="text-[13px] font-semibold truncate text-[var(--on-surface)]">{wp}</span>
                        {isDefault ? (
                          <Badge className="bg-[var(--primary-container)] text-[var(--on-primary-container)] shrink-0">
                            {txt.defaultLabel}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--on-surface-variant)] mr-1">
                          {formatRate(settings.workplaceRates[wp] ?? 0, settings.currency)}
                        </span>
                        {!isDefault ? (
                          <button
                            type="button"
                            onClick={() => onUpdateSettings({ ...settings, defaultWorkplace: wp })}
                            className="p-1.5 rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer"
                            aria-label={txt.setDefault}
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                        {settings.workplaces.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteWorkplace(wp)}
                            className="p-1.5 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/50 cursor-pointer"
                            aria-label={txt.delete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </Card>

        {user ? (
          <Card className="p-3.5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setPwOpen((v) => !v)}
              className="flex items-center justify-between w-full text-[13px] font-semibold text-[var(--on-surface)] cursor-pointer"
            >
              <span>{txt.changePassword}</span>
              <ChevronDown className={cn('w-4 h-4 transition-transform', pwOpen && 'rotate-180')} />
            </button>
            {pwOpen ? (
              <div className="flex flex-col gap-2 pt-1">
                <Input
                  type="password"
                  value={pw1}
                  onChange={(e) => setPw1(e.target.value)}
                  placeholder={txt.newPassword}
                  className="h-9 text-[13px]"
                />
                <Input
                  type="password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  placeholder={txt.confirmPassword}
                  className="h-9 text-[13px]"
                />
                <Button
                  size="sm"
                  onClick={async () => {
                    if (pw1.length < 6 || pw1 !== pw2) {
                      onNotify('Password invalid', 'error');
                      return;
                    }
                    try {
                      await updatePassword(pw1);
                      setPw1('');
                      setPw2('');
                      setPwOpen(false);
                      onNotify(txt.changePassword, 'success');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Error', 'error');
                    }
                  }}
                >
                  {txt.save}
                </Button>
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>
    </BottomSheet>
  );
}
