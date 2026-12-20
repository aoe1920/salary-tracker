import { z } from 'zod';

export const DAY_CODES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const SHIFT_TYPES = ['Sáng', 'Trưa', 'Tối', 'Khác'] as const;
export const LANGUAGES = ['vi', 'en', 'ja'] as const;
export const CURRENCIES = ['VND', 'USD', 'JPY'] as const;

export const DayCodeSchema = z.enum(DAY_CODES);
export const ShiftTypeSchema = z.enum(SHIFT_TYPES);
export const LanguageSchema = z.enum(LANGUAGES);
export const CurrencySchema = z.enum(CURRENCIES);

export type DayCode = z.infer<typeof DayCodeSchema>;
export type ShiftType = z.infer<typeof ShiftTypeSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type Currency = z.infer<typeof CurrencySchema>;
export type ThemeMode = 'light' | 'dark';
export type SyncState = 'guest' | 'synced' | 'syncing' | 'pending' | 'offline' | 'error';
export type ScreenId = 'dashboard' | 'analytics' | 'slip' | 'profile' | 'auth';

export const ShiftSchema = z.object({
  id: z.string().min(1),
  day: DayCodeSchema,
  type: ShiftTypeSchema,
  workplace: z.string().trim().min(1).max(80),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  breakMinutes: z.number().finite().min(0).max(720).default(0),
  hours: z.number().finite().min(0).max(24),
  rate: z.number().finite().min(0).max(100_000_000).optional(),
  otRate: z.number().finite().min(0.1).max(10).default(1),
  allowance: z.number().finite().min(0).max(100_000_000).default(0),
  deduction: z.number().finite().min(0).max(100_000_000).default(0),
  note: z.string().max(240).default('')
});

export const WeekSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  rate: z.number().finite().min(0).max(100_000_000).default(0),
  shifts: z.array(ShiftSchema).default([])
});

export const SettingsSchema = z.object({
  workplaces: z.array(z.string().trim().min(1).max(80)).min(1).default(['Mặc định']),
  workplaceRates: z.record(z.string(), z.number().finite().min(0).max(100_000_000)).default({}),
  workplaceColors: z.record(z.string(), z.string()).default({}),
  defaultWorkplace: z.string().trim().min(1).max(80).default('Mặc định'),
  avatar: z.string().max(64).default('avatar-1'),
  monthlyGoal: z.number().finite().min(0).max(1_000_000_000).default(0),
  weeklyGoal: z.number().finite().min(0).max(1_000_000_000).default(0),
  language: LanguageSchema.default('vi'),
  currency: CurrencySchema.default('VND')
});

export const BackupSchema = z.object({
  version: z.string().default('3.0'),
  exportDate: z.string().optional(),
  settings: SettingsSchema.optional(),
  weeks: z.array(WeekSchema)
});

export type Shift = z.infer<typeof ShiftSchema>;
export type Week = z.infer<typeof WeekSchema>;
export type AppSettings = z.infer<typeof SettingsSchema>;
export type BackupPayload = z.infer<typeof BackupSchema>;

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  isGoogleLinked: boolean;
}

export interface DialogState {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  alertOnly?: boolean;
  onConfirm?: () => void;
}

export interface ToastState {
  id: number;
  message: string;
  tone?: 'default' | 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}
