import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function sanitizeCsvCell(raw: unknown): string {
  const str = String(raw ?? '').replace(/"/g, '""');
  return /^[=+\-@\t\r]/.test(str.trimStart()) ? `'${str}` : str;
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'export';
}

export interface WorkplaceColor {
  dot: string;
  text: string;
  bg: string;
  hex: string;
}

const WORKPLACE_COLOR_LIST: WorkplaceColor[] = [
  { dot: 'bg-[#1a73e8] dark:bg-[#8ab4f8]', text: 'text-[#174ea6] dark:text-[#d2e3fc]', bg: 'bg-[#d2e3fc]/70 dark:bg-[#174ea6]/55', hex: '#1a73e8' },
  { dot: 'bg-[#1e8e3e] dark:bg-[#81c995]', text: 'text-[#0d652d] dark:text-[#ceead6]', bg: 'bg-[#ceead6]/70 dark:bg-[#0d652d]/55', hex: '#1e8e3e' },
  { dot: 'bg-[#e37400] dark:bg-[#fdd663]', text: 'text-[#ab5e00] dark:text-[#fef7e0]', bg: 'bg-[#fef7e0] dark:bg-[#5c3400]/70', hex: '#e37400' },
  { dot: 'bg-[#d93025] dark:bg-[#f28b82]', text: 'text-[#a50e0e] dark:text-[#f9dedc]', bg: 'bg-[#fad2cf]/70 dark:bg-[#8c1d18]/55', hex: '#d93025' }
];

export function getWorkplaceColor(name: string, indexOverride?: Record<string, string>): WorkplaceColor {
  const customHex = indexOverride?.[name];
  if (customHex) {
    const matched = WORKPLACE_COLOR_LIST.find((c) => c.hex.toLowerCase() === customHex.toLowerCase());
    if (matched) return matched;
  }
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return WORKPLACE_COLOR_LIST[Math.abs(hash) % WORKPLACE_COLOR_LIST.length];
}
