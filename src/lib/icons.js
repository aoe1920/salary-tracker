import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  LogOut,
  Moon,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Shuffle,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  Wallet,
  X
} from 'lucide';

const REGISTRY = {
  arrowLeft: ArrowLeft,
  arrowUpRight: ArrowUpRight,
  barChart3: BarChart3,
  briefcase: Briefcase,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  clock: Clock,
  copy: Copy,
  download: Download,
  eye: Eye,
  eyeOff: EyeOff,
  fileSpreadsheet: FileSpreadsheet,
  logOut: LogOut,
  moon: Moon,
  pencil: Pencil,
  plus: Plus,
  receiptText: ReceiptText,
  shieldCheck: ShieldCheck,
  shuffle: Shuffle,
  star: Star,
  sun: Sun,
  trash2: Trash2,
  upload: Upload,
  user: User,
  wallet: Wallet,
  x: X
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
