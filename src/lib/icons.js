import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Flag,
  Globe,
  LogOut,
  Moon,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Shuffle,
  Smile,
  Star,
  Store,
  Sun,
  Timer,
  Trash2,
  Upload,
  User,
  Wallet,
  X,
  Zap
} from 'lucide';

const REGISTRY = {
  arrowLeft: ArrowLeft,
  arrowUpRight: ArrowUpRight,
  barChart3: BarChart3,
  briefcase: Briefcase,
  calendarDays: CalendarDays,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  clock: Clock,
  coffee: Coffee,
  copy: Copy,
  download: Download,
  eye: Eye,
  eyeOff: EyeOff,
  fileSpreadsheet: FileSpreadsheet,
  flag: Flag,
  globe: Globe,
  logOut: LogOut,
  moon: Moon,
  pencil: Pencil,
  plus: Plus,
  receiptText: ReceiptText,
  shieldCheck: ShieldCheck,
  shuffle: Shuffle,
  smile: Smile,
  star: Star,
  store: Store,
  sun: Sun,
  timer: Timer,
  trash2: Trash2,
  upload: Upload,
  user: User,
  wallet: Wallet,
  x: X,
  zap: Zap
};

export function icon(name, size = 18, cls = '') {
  const def = REGISTRY[name];
  if (!def) return '';
  const body = def
    .map(([tag, attrs]) => {
      const pairs = Object.entries(attrs)
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(' ');
      return `<${tag} ${pairs}></${tag}>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${body}</svg>`;
}
