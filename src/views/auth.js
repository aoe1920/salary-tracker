import { escapeHtml } from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

export function renderAuth(ctx) {
  const { state, authTab } = ctx;
  const txt = t(state.settings.language);

  return `
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg pb-[32px] animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60 flex items-center gap-3">
        <button type="button" data-action="nav" data-to="profile" aria-label="${escapeHtml(txt.back)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon('arrowLeft', 18)}
        </button>
        <h1 class="font-display text-[18px] font-bold flex-1 truncate">${escapeHtml(authTab === 'legal' ? txt.legalTitle : txt.signIn)}</h1>
      </header>

      <main class="flex-1 px-4 pt-6 flex flex-col gap-4">
        <div class="flex flex-col items-center text-center gap-2 mb-1">
          <div class="w-12 h-12 rounded-[16px] bg-primary text-on-primary flex items-center justify-center">${icon('wallet', 24)}</div>
          <h2 class="font-display text-[22px] font-bold">${escapeHtml(txt.appName)}</h2>
          <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.guestMode)}</p>
        </div>

        ${authTab === 'legal' ? `
          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3 text-[13px] leading-relaxed text-on-surface-variant">
            <div>
              <p class="font-semibold text-on-surface mb-1">Terms of Service</p>
              <p>Salary Tracker stores your shifts locally on device and syncs securely via Supabase when signed in. You own all data and can export or delete it anytime.</p>
            </div>
            <div class="pt-3 border-t border-outline-variant/50">
              <p class="font-semibold text-on-surface mb-1">Privacy Policy</p>
              <p>No ads and no data selling. Cloud records are protected by HTTPS/TLS and strict Supabase Row Level Security.</p>
            </div>
          </div>
          <button type="button" data-action="auth-tab" data-tab="register" class="h-11 rounded-full bg-primary text-on-primary text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
            ${icon('shieldCheck', 17)}<span>${escapeHtml(txt.back)}</span>
          </button>
        ` : `
          ${authTab !== 'forgot' ? `
            <div class="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-low border border-outline-variant/60">
              <button type="button" data-action="auth-tab" data-tab="login" class="h-9 rounded-full text-[13px] font-semibold cursor-pointer ${authTab === 'login' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${escapeHtml(txt.signIn)}</button>
              <button type="button" data-action="auth-tab" data-tab="register" class="h-9 rounded-full text-[13px] font-semibold cursor-pointer ${authTab === 'register' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${escapeHtml(txt.register)}</button>
            </div>
          ` : ''}

          <form id="auth-form" class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
            <div class="flex flex-col gap-1.5">
              <label for="auth-id" class="text-[12px] font-semibold text-on-surface-variant">Email / Username</label>
              <input id="auth-id" type="text" autocomplete="username" placeholder="you@example.com" class="h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:border-primary" required />
            </div>

            ${authTab !== 'forgot' ? `
              <div class="flex flex-col gap-1.5">
                <label for="auth-pw" class="text-[12px] font-semibold text-on-surface-variant">Password</label>
                <input id="auth-pw" type="password" autocomplete="${authTab === 'login' ? 'current-password' : 'new-password'}" placeholder="••••••••" minlength="6" class="h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:border-primary" required />
              </div>
            ` : ''}

            ${authTab === 'register' ? `
              <div class="flex flex-col gap-1.5">
                <label for="auth-pw2" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.confirmPw)}</label>
                <input id="auth-pw2" type="password" autocomplete="new-password" placeholder="••••••••" minlength="6" class="h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:border-primary" required />
              </div>
              <label class="flex items-start gap-2.5 text-[12px] text-on-surface-variant cursor-pointer">
                <input id="auth-terms" type="checkbox" class="mt-0.5 w-4 h-4 accent-primary" />
                <span>${escapeHtml(txt.agreeTerms)} · <button type="button" data-action="auth-tab" data-tab="legal" class="text-primary font-semibold underline cursor-pointer">${escapeHtml(txt.legalTitle)}</button></span>
              </label>
            ` : ''}

            ${authTab === 'login' ? `
              <button type="button" data-action="auth-tab" data-tab="forgot" class="self-end text-[12px] font-semibold text-primary cursor-pointer">${escapeHtml(txt.forgotPw)}</button>
            ` : ''}

            <button type="submit" class="h-11 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer mt-1">
              ${escapeHtml(authTab === 'login' ? txt.signIn : authTab === 'register' ? txt.register : txt.save)}
            </button>
          </form>

          ${authTab !== 'forgot' ? `
            <button type="button" data-action="google-auth" class="h-11 rounded-full bg-surface border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.googleBtn)}</button>
          ` : `
            <button type="button" data-action="auth-tab" data-tab="login" class="h-10 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer">${escapeHtml(txt.signIn)}</button>
          `}
        `}
      </main>
    </div>
  `;
}
