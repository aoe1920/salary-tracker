import { applySavedTheme, toggleTheme } from '../core.js';
import { registerWithEmailOrUser, signInWithEmailOrUser } from '../supabase.js';

function showToast(msg) {
  const banner = document.getElementById('toast-banner');
  const el = document.getElementById('toast-message');
  if (!banner || !el) return;
  el.textContent = msg;
  banner.hidden = false;
  setTimeout(() => { banner.hidden = true; }, 3000);
}

window.handleAuthSubmit = async (e, actionLabel) => {
  e.preventDefault();
  const form = e.target;
  const inputs = form.querySelectorAll('input[type="text"], input[type="email"]');
  const identifier = inputs[0]?.value?.trim() || '';
  const pwInput = form.querySelector('input[type="password"]');
  const password = pwInput?.value || '';

  if (!identifier || password.length < 6) {
    showToast('Nhập tài khoản và mật khẩu (>= 6 ký tự)');
    return;
  }

  try {
    if (form.id === 'panel-register') {
      const agreed = document.getElementById('terms-checkbox')?.checked;
      if (!agreed) {
        showToast('Vui lòng đồng ý Điều khoản & Chính sách');
        return;
      }
      await registerWithEmailOrUser(identifier, password);
    } else {
      await signInWithEmailOrUser(identifier, password);
    }
    showToast(actionLabel || 'Thành công');
    setTimeout(() => {
      window.location.href = '../index.html';
    }, 400);
  } catch (err) {
    showToast(err.message || 'Lỗi xác thực');
  }
};

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

applySavedTheme();
