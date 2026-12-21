import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { GliderTabs, PasswordToggleIcon, ThemeToggleButton } from '@/components/ui/primitives';
import { t } from '@/lib/i18n';

export function AuthView({
  state,
  theme,
  onToggleTheme,
  onBack,
  onSubmitAuth,
  onGoogleAuth,
  onOpenReset,
  onOpenLegal
}) {
  const [tab, setTab] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const lang = state.settings.language;
  const txt = t(lang);
  const orLabel = lang === 'en' ? 'or' : lang === 'ja' ? 'または' : 'hoặc';

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setPassword('');
    setShowPw(false);
    setAgreed(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe overflow-x-hidden"
    >
      <header className="px-3 pt-safe pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-full bg-surface border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95"
        >
          <ArrowLeft size={16} />
          <span>{txt.continueGuest}</span>
        </button>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex-1 px-3 pt-4 pb-6 flex flex-col justify-start gap-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="flex flex-col items-center text-center gap-2"
        >
          <img src={appLogo} alt={txt.appName} className="w-14 h-14 rounded-[16px] object-cover shadow-sm" />
          <div>
            <h1 className="font-display text-[22px] font-semibold">{txt.appName}</h1>
            <p className="text-[12px] text-on-surface-variant">{txt.guestMode}</p>
          </div>
        </motion.div>

        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4 overflow-hidden">
          <GliderTabs
            layoutId="auth-tab-glider"
            value={tab}
            onChange={handleTabChange}
            className="w-full"
            options={[
              { value: 'login', label: txt.signIn },
              { value: 'register', label: txt.register }
            ]}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.form
              key={tab}
              initial={{ opacity: 0, x: tab === 'register' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: tab === 'register' ? -12 : 12 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                if (submitting) return;
                setSubmitting(true);
                void Promise.resolve(onSubmitAuth({ mode: tab, username, email, password, agreed })).finally(() => {
                  setSubmitting(false);
                });
              }}
              className="flex flex-col gap-3"
            >
            {tab === 'register' && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface-variant">{txt.usernamePh}</span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={txt.usernamePh}
                  className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-on-surface-variant">
                {tab === 'login' ? txt.loginIdLabel : 'Email'}
              </span>
              <input
                type={tab === 'login' ? 'text' : 'email'}
                inputMode={tab === 'login' ? 'text' : 'email'}
                autoCapitalize="none"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tab === 'login' ? txt.loginIdLabel : 'Email'}
                autoComplete={tab === 'login' ? 'username' : 'email'}
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.passwordLabel}</span>
              <div className="relative flex items-center">
                <input
                  type={showPw ? 'text' : 'password'}
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={txt.passwordLabel}
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  className="password-input w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px] focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer overflow-hidden"
                >
                  <PasswordToggleIcon visible={showPw} />
                </button>
              </div>
            </label>

            {tab === 'login' ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onOpenReset}
                  className="text-[12px] font-semibold underline underline-offset-2 cursor-pointer"
                >
                  {txt.forgotPw}
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 pt-1">
                <input
                  id="terms-cb"
                  type="checkbox"
                  required
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-[4px] border-outline-variant"
                />
                <span className="text-[12px] text-on-surface-variant leading-snug">
                  <label htmlFor="terms-cb" className="cursor-pointer">
                    {lang === 'en' ? 'I agree to the ' : lang === 'ja' ? '' : 'Tôi đồng ý '}
                  </label>
                  <button
                    type="button"
                    onClick={onOpenLegal}
                    className="font-semibold text-on-surface underline underline-offset-2 cursor-pointer"
                  >
                    {lang === 'en'
                      ? 'Terms & Privacy Policy'
                      : lang === 'ja'
                        ? '利用規約・プライバシーポリシー'
                        : 'Điều khoản và chính sách bảo mật'}
                  </button>
                  {lang === 'ja' && <label htmlFor="terms-cb" className="cursor-pointer">に同意します</label>}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-70"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              <span>{tab === 'login' ? txt.signIn : txt.register}</span>
            </button>
            </motion.form>
          </AnimatePresence>

          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-outline-variant/60" />
            <span className="text-[12px] font-semibold text-on-surface-variant uppercase">{orLabel}</span>
            <div className="flex-1 border-t border-outline-variant/60" />
          </div>

          <button
            type="button"
            disabled={submitting || googleLoading}
            onClick={() => {
              setGoogleLoading(true);
              void Promise.resolve(onGoogleAuth()).finally(() => {
                setGoogleLoading(false);
              });
            }}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 cursor-pointer hover:bg-surface-container active:scale-[0.98] disabled:opacity-70"
          >
            {googleLoading ? (
              <Loader2 size={16} className="animate-spin text-primary" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
            )}
            <span>{txt.googleBtn}</span>
          </button>
        </section>

        <footer className="flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <span>© 2026 Salary Tracker</span>
          <span>·</span>
          <a href="https://github.com/aoe1920" target="_blank" rel="noopener noreferrer" className="hover:text-on-surface">
            aoe1920
          </a>
        </footer>
      </main>
    </motion.div>
  );
}
