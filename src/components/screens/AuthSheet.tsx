import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { BottomSheet, Button, Input, Label } from '@/components/ui/primitives';
import { getText } from '@/lib/i18n';
import {
  registerWithCredentials,
  sendPasswordReset,
  signInWithCredentials,
  signInWithGoogle
} from '@/lib/supabase';
import type { AppSettings, UserProfile } from '@/lib/types';
import { cn } from '@/lib/utils';

type AuthMode = 'login' | 'register' | 'forgot' | 'legal';

interface AuthSheetProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'error') => void;
}

export function AuthSheet({ open, settings, onClose, onAuthenticated, onNotify }: AuthSheetProps) {
  const txt = getText(settings.language);
  const [mode, setMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (mode === 'forgot') {
      if (!identifier.trim()) {
        setError('Email required');
        return;
      }
      setLoading(true);
      try {
        await sendPasswordReset(identifier);
        onNotify('OK', 'success');
        setMode('login');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!identifier.trim() || password.length < 6) {
      setError('Email/Username & password (>= 6 chars)');
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPw) {
        setError('Password mismatch');
        return;
      }
      if (!agreed) {
        setError(txt.agreeTerms);
        return;
      }
    }

    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await signInWithCredentials(identifier, password)
          : await registerWithCredentials(identifier, password);
      if (user) {
        onAuthenticated(user);
        onClose();
      } else {
        onNotify('Check your email to confirm account', 'success');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={mode === 'legal' ? txt.legalTitle : mode === 'forgot' ? txt.forgotPassword : txt.signIn}
      subtitle={txt.guestMode}
      closeLabel={txt.close}
      footer={
        mode === 'legal' ? (
          <Button variant="primary" className="w-full" onClick={() => setMode('register')}>
            <ShieldCheck className="w-4 h-4" />
            <span>{txt.close}</span>
          </Button>
        ) : (
          <div className="flex flex-col gap-2">
            <Button variant="primary" className="w-full" disabled={loading} onClick={handleSubmit}>
              {mode === 'login' ? txt.signIn : mode === 'register' ? txt.register : txt.save}
            </Button>
            {mode !== 'forgot' ? (
              <Button
                variant="outline"
                className="w-full"
                disabled={loading}
                onClick={async () => {
                  try {
                    await signInWithGoogle();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Google sign-in failed');
                  }
                }}
              >
                {txt.continueGoogle}
              </Button>
            ) : (
              <Button variant="ghost" className="w-full" onClick={() => setMode('login')}>
                {txt.signIn}
              </Button>
            )}
          </div>
        )
      }
    >
      {mode === 'legal' ? (
        <div className="flex flex-col gap-3 text-[13px] leading-relaxed text-[var(--on-surface-variant)]">
          <div className="rounded-[14px] bg-[var(--surface-low)] border border-[var(--outline-variant)]/60 p-3.5">
            <p className="font-semibold text-[var(--on-surface)] mb-1">Terms of Service</p>
            <p>Salary Tracker stores your shifts locally on device and syncs securely via Supabase when signed in. You own all entered data and can export or delete it anytime.</p>
          </div>
          <div className="rounded-[14px] bg-[var(--surface-low)] border border-[var(--outline-variant)]/60 p-3.5">
            <p className="font-semibold text-[var(--on-surface)] mb-1">Privacy Policy</p>
            <p>No ads, no data selling. Only account email/username and shift records are stored using HTTPS/TLS and Supabase Row Level Security.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {mode !== 'forgot' ? (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)]/60">
              {([
                ['login', txt.signIn],
                ['register', txt.register]
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMode(id);
                    setError('');
                  }}
                  className={cn(
                    'h-9 rounded-full text-[13px] font-semibold cursor-pointer transition-colors duration-100',
                    mode === id
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--on-surface-variant)]'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="auth-id">Email / Username</Label>
            <Input
              id="auth-id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              placeholder="you@example.com"
            />
          </div>

          {mode !== 'forgot' ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="auth-pw">Password</Label>
              <div className="relative">
                <Input
                  id="auth-pw"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--on-surface-variant)] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="self-end text-[12px] font-medium text-[var(--primary)] cursor-pointer mt-0.5"
                >
                  {txt.forgotPassword}
                </button>
              ) : null}
            </div>
          ) : null}

          {mode === 'register' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="auth-pw2">{txt.confirmPassword}</Label>
                <Input
                  id="auth-pw2"
                  type={showPw ? 'text' : 'password'}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  autoComplete="new-password"
                  placeholder="••••••••"
                />
              </div>

              <label className="flex items-start gap-2.5 text-[12px] text-[var(--on-surface-variant)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--primary)]"
                />
                <span>
                  {txt.agreeTerms}{' '}
                  <button
                    type="button"
                    onClick={() => setMode('legal')}
                    className="text-[var(--primary)] font-semibold underline cursor-pointer"
                  >
                    {txt.legalTitle}
                  </button>
                </span>
              </label>
            </>
          ) : null}

          {error ? <p className="text-[12px] font-medium text-[var(--error)]">{error}</p> : null}
        </div>
      )}
    </BottomSheet>
  );
}
