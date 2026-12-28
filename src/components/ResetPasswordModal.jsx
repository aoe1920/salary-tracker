import React from 'react';
import { INPUT_CLASS, PasswordField, SheetModal } from '@/components/ui/primitives';

export function ResetPasswordModal({
  open,
  onClose,
  lang,
  txt,
  resetStep,
  resetEmail,
  setResetEmail,
  resetOtp,
  setResetOtp,
  resetPw1,
  setResetPw1,
  resetPw2,
  setResetPw2,
  resetBusy,
  resetCooldown,
  otpRefs,
  onSendOtp,
  onResendOtp,
  onVerifyOtp,
  onSubmitNewPassword
}) {
  return (
    <SheetModal open={open} onClose={onClose} align="bottom">
      {resetStep === 'email' && (
        <form onSubmit={onSendOtp} className="flex flex-col gap-3">
          <input
            type="email"
            inputMode="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="Email"
            className={INPUT_CLASS}
          />
          <footer className="pt-1">
            <button
              type="submit"
              disabled={resetBusy}
              className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
            >
              {lang === 'en' ? 'Send OTP' : lang === 'ja' ? 'OTPを送信' : 'Gửi mã OTP'}
            </button>
          </footer>
        </form>
      )}

      {resetStep === 'otp' && (
        <form onSubmit={onVerifyOtp} className="flex flex-col gap-3">
          <div className="flex items-center justify-center gap-1.5" role="group" aria-label="OTP">
            {Array.from({ length: 8 }, (_, idx) => (
              <React.Fragment key={idx}>
                {idx === 4 && <span className="w-2.5 shrink-0" aria-hidden="true" />}
                <input
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={resetOtp[idx] || ''}
                  onChange={(e) => {
                    const digit = e.target.value.replace(/\D/g, '').slice(-1);
                    const chars = Array.from({ length: 8 }, (_, i) => resetOtp[i] || '');
                    chars[idx] = digit;
                    setResetOtp(chars.join('').slice(0, 8));
                    if (digit && idx < 7) otpRefs.current[idx + 1]?.focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !resetOtp[idx] && idx > 0) {
                      otpRefs.current[idx - 1]?.focus();
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
                    if (!pasted) return;
                    e.preventDefault();
                    setResetOtp(pasted);
                    otpRefs.current[Math.min(7, pasted.length - 1)]?.focus();
                  }}
                  className="w-9 h-[44px] rounded-[10px] bg-surface-low border border-outline-variant text-center font-mono text-[15px] font-semibold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </React.Fragment>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={resetBusy || resetCooldown > 0}
              onClick={onResendOtp}
              className="text-[12px] font-semibold underline underline-offset-2 cursor-pointer disabled:opacity-60 tabular-nums"
            >
              {resetCooldown > 0
                ? `${lang === 'en' ? 'Resend OTP' : lang === 'ja' ? 'OTPを再送信' : 'Gửi lại mã OTP'} (${resetCooldown}s)`
                : (lang === 'en' ? 'Resend OTP' : lang === 'ja' ? 'OTPを再送信' : 'Gửi lại mã OTP')}
            </button>
          </div>
          <footer className="pt-1">
            <button
              type="submit"
              disabled={resetBusy || resetOtp.length < 6}
              className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
            >
              {lang === 'en' ? 'Verify OTP' : lang === 'ja' ? 'コードを確認' : 'Xác nhận mã'}
            </button>
          </footer>
        </form>
      )}

      {resetStep === 'password' && (
        <form onSubmit={onSubmitNewPassword} className="flex flex-col gap-3">
          <PasswordField
            minLength={6}
            required
            value={resetPw1}
            onChange={(e) => setResetPw1(e.target.value)}
            placeholder={txt.newPw}
            autoComplete="new-password"
          />
          <PasswordField
            minLength={6}
            required
            value={resetPw2}
            onChange={(e) => setResetPw2(e.target.value)}
            placeholder={txt.confirmPw}
            autoComplete="new-password"
          />
          <footer className="pt-1">
            <button
              type="submit"
              disabled={resetBusy}
              className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
            >
              {txt.savePassword}
            </button>
          </footer>
        </form>
      )}
    </SheetModal>
  );
}
