import { icon } from '../lib/icons.js';

export function renderLangSwitcher(lang, open, rightClass = 'right-0') {
  const code = (lang || 'vi').toUpperCase();
  const options = [
    { id: 'en', label: 'English', code: 'EN' },
    { id: 'vi', label: 'Tiếng Việt', code: 'VI' },
    { id: 'ja', label: '日本語', code: 'JA' }
  ];
  return `
    <button type="button" data-action="toggle-lang-menu" aria-label="Select language" aria-expanded="${open ? 'true' : 'false'}" class="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-surface text-on-surface border border-outline-variant font-mono text-[12px] font-medium shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 transition-transform">
      ${icon('globe', 16)}
      <span>${code}</span>
    </button>
    <div ${open ? '' : 'hidden'} class="absolute ${rightClass} top-12 z-40 w-40 p-1.5 rounded-[16px] bg-surface border border-outline-variant shadow-lg flex flex-col gap-1">
      ${options
        .map(
          (o) => `<button type="button" data-action="set-lang" data-lang="${o.id}" class="w-full px-3 py-2 rounded-full text-left text-[12px] font-semibold flex items-center justify-between cursor-pointer transition-colors ${lang === o.id ? 'bg-primary-container text-on-primary-container' : 'text-on-surface hover:bg-surface-container'}">
            <span>${o.label}</span>
            <span class="font-mono text-[11px] opacity-80">${o.code}</span>
          </button>`
        )
        .join('')}
    </div>
  `;
}

export function renderThemeButton(theme) {
  return `
    <button type="button" data-action="toggle-theme" aria-label="Toggle theme" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface border border-outline-variant shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 transition-transform">
      ${icon(theme === 'dark' ? 'sun' : 'moon', 18)}
    </button>
  `;
}
