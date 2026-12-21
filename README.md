<div align="center">

<img src="docs/poster.png" alt="Salary Tracker" width="100%" />

# Salary Tracker

[![Download APK](https://img.shields.io/badge/Download_APK-Latest_Release-1A73E8?style=for-the-badge&logo=android&logoColor=white)](https://github.com/aoe1920/salary-tracker/releases/latest)

[![Release](https://img.shields.io/github/v/release/aoe1920/salary-tracker?label=Release&color=1A73E8)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Android-3DDC84?logo=android&logoColor=white)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-7-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Sync-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F9AB00)](LICENSE)

</div>

## Điểm nổi bật

- **Hoạt động offline, mở tức thì**: Tài nguyên giao diện và font chữ được đóng gói sẵn trong APK.
- **Tài khoản và đồng bộ linh hoạt**: Dùng chế độ khách cục bộ hoặc đồng bộ đám mây qua Supabase và Google Sign-In.
- **Giao diện gọn gàng, chuyển động mượt**: Hỗ trợ sáng/tối đồng bộ từ lúc khởi động, đa ngôn ngữ (VI / EN / JA) và đa tiền tệ.
- **Cập nhật trực tiếp trong app**: Tự kiểm tra và tải phiên bản mới từ GitHub Releases.

## Cài đặt

1. Bấm **Download APK** ở đầu trang để tải bản phát hành mới nhất từ [Releases](https://github.com/aoe1920/salary-tracker/releases/latest).
2. Mở file APK và cấp quyền cài đặt trên Android.
3. Các bản cập nhật dùng chung release keystore nên có thể cài đè trực tiếp mà không mất dữ liệu.

## Công nghệ sử dụng

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, `motion`, `morphicons`, `lucide-react`
- **Mobile**: Capacitor 7 (Android) và native plugins (`UpdaterPlugin`, `GoogleAuthPlugin`, `ClipboardImagePlugin`)
- **Backend / Sync**: Supabase Auth, PostgreSQL với Row Level Security
- **Fonts**: Wix Madefor Display, Instrument Sans, Source Code Pro
- **CI/CD**: GitHub Actions tự động kiểm thử, build, ký APK và phát hành GitHub Releases

## Phát triển cục bộ

Yêu cầu Node.js `20+`.

```bash
git clone https://github.com/aoe1920/salary-tracker.git
cd salary-tracker
npm install
cp .env.example .env
npm run dev
```

Kiểm thử và đồng bộ Android:

```bash
npm test
npm run build
npx cap sync android
```

## Giấy phép

Phân phối theo giấy phép [MIT License](LICENSE).
