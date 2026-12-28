<div align="center">

<img src="docs/poster.png" alt="Salary Tracker" width="100%" />

# Salary Tracker

[![Download APK](docs/badges/download-apk.svg)](https://github.com/aoe1920/salary-tracker/releases/latest)

[![Release](docs/badges/release.svg)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![Platform](docs/badges/platform-android.svg)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![React](docs/badges/react.svg)](https://react.dev/)
[![Capacitor](docs/badges/capacitor.svg)](https://capacitorjs.com/)
[![Tailwind CSS](docs/badges/tailwind.svg)](https://tailwindcss.com/)
[![Supabase](docs/badges/supabase.svg)](https://supabase.com/)
[![License: MIT](docs/badges/license-mit.svg)](LICENSE)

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
