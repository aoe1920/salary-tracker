import { cn } from '@/lib/utils';

export interface AvatarPreset {
  id: string;
  bg: string;
  fg: string;
  accent: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'avatar-1', bg: '#d2e3fc', fg: '#174ea6', accent: '#1a73e8' },
  { id: 'avatar-2', bg: '#ceead6', fg: '#0d652d', accent: '#1e8e3e' },
  { id: 'avatar-3', bg: '#fef7e0', fg: '#ab5e00', accent: '#e37400' },
  { id: 'avatar-4', bg: '#fad2cf', fg: '#a50e0e', accent: '#d93025' },
  { id: 'avatar-5', bg: '#e8eaed', fg: '#202124', accent: '#5f6368' },
  { id: 'avatar-6', bg: '#c2e7ff', fg: '#004a77', accent: '#00639b' },
  { id: 'avatar-7', bg: '#e4f7e7', fg: '#145a32', accent: '#27ae60' },
  { id: 'avatar-8', bg: '#fce8e6', fg: '#8c1d18', accent: '#c5221f' }
];

export function pickRandomAvatarId(currentId?: string): string {
  const pool = AVATAR_PRESETS.filter((p) => p.id !== currentId);
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? AVATAR_PRESETS[0];
  return chosen.id;
}

export function AvatarGlyph({
  avatarId,
  label = 'U',
  className
}: {
  avatarId?: string;
  label?: string;
  className?: string;
}) {
  const preset = AVATAR_PRESETS.find((p) => p.id === avatarId) ?? AVATAR_PRESETS[0];
  const initial = (label.trim().charAt(0) || 'U').toUpperCase();

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none',
        className
      )}
      style={{ backgroundColor: preset.bg, color: preset.fg }}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full">
        <circle cx="20" cy="15" r="7" fill={preset.accent} opacity="0.22" />
        <path d="M8 38c1.5-7.5 6.5-11 12-11s10.5 3.5 12 11" fill={preset.accent} opacity="0.18" />
        <text
          x="20"
          y="25"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill={preset.fg}
          fontFamily="Wix Madefor Display, Instrument Sans, sans-serif"
        >
          {initial}
        </text>
      </svg>
    </div>
  );
}
