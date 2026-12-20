import { escapeHtml } from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderLangSwitcher, renderThemeButton } from './shared.js';

export function renderAuth(ctx) {
  const { state, theme, authTab, authShowPw, langMenuOpen } = ctx;
  const lang = state.settings.language;
  const txt = t(lang);

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe animate-view-enter">
      <header class="px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <button type="button" data-action="nav" data-to="dashboard" class="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-full bg-surface border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95">
          ${icon('arrowLeft', 16)}
          <span>${escapeHtml(txt.continueGuest)}</span>
        </button>
        <div class="flex items-center gap-1.5 relative">
          ${renderLangSwitcher(lang, langMenuOpen, 'right-12')}
          ${renderThemeButton(theme)}
        </div>
      </header>

      <main class="flex-1 px-4 pt-4 pb-6 flex flex-col justify-center gap-5">
        <div class="flex flex-col items-center text-center gap-2">
          <div class="w-12 h-12 rounded-[16px] bg-primary text-on-primary flex items-center justify-center">
            ${icon('clock', 24)}
          </div>
          <div>
            <h1 class="font-display text-[22px] font-semibold">${escapeHtml(txt.appName)}</h1>
            <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.guestMode)}</p>
          </div>
        </div>

        <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <div class="p-1 rounded-full bg-surface-container border border-outline-variant/60 grid grid-cols-2 gap-1" role="tablist">
            <button type="button" role="tab" aria-selected="${authTab === 'login' ? 'true' : 'false'}" data-action="set-auth-tab" data-tab="login" class="min-h-10 px-3 py-1.5 rounded-full text-[13px] font-semibold cursor-pointer ${authTab === 'login' ? 'bg-surface text-on-surface border border-outline-variant/60' : 'text-on-surface-variant'}">
              ${escapeHtml(txt.signIn)}
            </button>
            <button type="button" role="tab" aria-selected="${authTab === 'register' ? 'true' : 'false'}" data-action="set-auth-tab" data-tab="register" class="min-h-10 px-3 py-1.5 rounded-full text-[13px] font-semibold cursor-pointer ${authTab === 'register' ? 'bg-surface text-on-surface border border-outline-variant/60' : 'text-on-surface-variant'}">
              ${escapeHtml(txt.register)}
            </button>
          </div>

          <form id="auth-form" class="flex flex-col gap-3">
            ${authTab === 'register' ? `
              <label class="flex flex-col gap-1.5">
                <span class="text-[12px] font-semibold text-on-surface-variant">Username</span>
                <input name="username" type="text" required placeholder="@minhtuan" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary">
              </label>
            ` : ''}

            <label class="flex flex-col gap-1.5">
              <span class="text-[12px] font-semibold text-on-surface-variant">Email</span>
              <input name="email" type="email" inputmode="email" required placeholder="you@gmail.com" autocomplete="email" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary">
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[12px] font-semibold text-on-surface-variant">Password</span>
              <div class="relative flex items-center">
                <input name="password" type="${authShowPw ? 'text' : 'password'}" minlength="6" required placeholder="••••••••" autocomplete="${authTab === 'login' ? 'current-password' : 'new-password'}" class="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary">
                <button type="button" data-action="toggle-auth-pw" aria-label="Toggle password visibility" class="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer">
                  ${icon(authShowPw ? 'eyeOff' : 'eye', 18)}
                </button>
              </div>
            </label>

            ${authTab === 'login' ? `
              <div class="flex justify-end">
                <button type="button" data-action="forgot-password" class="text-[12px] font-semibold underline underline-offset-2 cursor-pointer">${escapeHtml(txt.forgotPw)}</button>
              </div>
            ` : `
              <div class="flex items-start gap-2.5 pt-1">
                <input id="terms-cb" name="terms" type="checkbox" required class="mt-0.5 w-4 h-4 rounded-[4px] border-outline-variant">
                <label for="terms-cb" class="text-[12px] text-on-surface-variant">
                  <button type="button" data-action="open-legal" class="font-semibold text-on-surface underline underline-offset-2 cursor-pointer">${escapeHtml(txt.agreeTerms)}</button>
                </label>
              </div>
            `}

            <button type="submit" class="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]">
              ${escapeHtml(authTab === 'login' ? txt.signIn : txt.register)}
            </button>
          </form>

          <div class="flex items-center gap-3">
            <div class="flex-1 border-t border-outline-variant/60"></div>
            <span class="text-[12px] font-semibold text-on-surface-variant uppercase">or</span>
            <div class="flex-1 border-t border-outline-variant/60"></div>
          </div>

          <button type="button" data-action="google-auth" class="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 cursor-pointer hover:bg-surface-container active:scale-[0.98]">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
            </svg>
            <span>${escapeHtml(txt.googleBtn)}</span>
          </button>
        </section>

        <footer class="flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <span>© 2026 Salary Tracker</span>
          <span>·</span>
          <a href="https://github.com/aoe1920" target="_blank" rel="noopener noreferrer" class="hover:text-on-surface">aoe1920</a>
        </footer>
      </main>
    </div>
  `;
}
