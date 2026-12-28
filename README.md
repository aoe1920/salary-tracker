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

Ứng dụng Android theo dõi ca làm và thu nhập theo giờ, hoạt động offline-first với đồng bộ đám mây tùy chọn qua Supabase.

## Tính năng chính

- **Quản lý ca & tuần làm việc:** Chọn giờ vào/ra bằng bộ cuộn vòng lặp vô hạn, tính tự động hệ số OT (`x1` – `x3`), phụ cấp, khấu trừ, ghi chú và hỗ trợ ca qua đêm.
- **Thống kê & mục tiêu thu nhập:** Biểu đồ theo tuần/tháng/năm, chi tiết từng tháng, phân bổ theo nơi làm việc và theo dõi mục tiêu theo chu kỳ tùy chọn.
- **Phiếu lương & sao lưu:** Xuất ảnh phiếu lương/bảng ca (sao chép, tải về, chia sẻ) và sao lưu/khôi phục JSON cục bộ.
- **Tài khoản & đồng bộ:** Dùng chế độ khách cục bộ hoặc đồng bộ qua Supabase (email, mật khẩu, Google Sign-In) kèm lưu ảnh đại diện trên Supabase Storage.
- **Giao diện & đa ngôn ngữ:** Sáng/tối, đa ngôn ngữ (`VI` / `EN` / `JA`), đa tiền tệ (`VND` / `USD` / `JPY`) và kiểm tra cập nhật trực tiếp từ GitHub Releases.

## Cài đặt

1. Tải APK mới nhất tại [GitHub Releases](https://github.com/aoe1920/salary-tracker/releases/latest).
2. Cấp quyền cài đặt ứng dụng trên Android và mở file APK.
3. Các bản mới ký chung release keystore nên cài đè trực tiếp không mất dữ liệu.

## Công nghệ

- **UI:** React 19, Vite 6, Tailwind CSS v4, `motion`, `morphicons`, `lucide-react`
- **Mobile:** Capacitor 7 (Android) + native plugins (`UpdaterPlugin`, `GoogleAuthPlugin`, `ClipboardImagePlugin`)
- **Cloud:** Supabase Auth, PostgreSQL (RLS), Supabase Storage
- **CI/CD:** GitHub Actions tự động kiểm thử, build, ký APK và phát hành GitHub Release

## Phát triển cục bộ

Yêu cầu Node.js `20+`. APK được build tự động trên GitHub Actions khi push lên `master`.

```bash
git clone https://github.com/aoe1920/salary-tracker.git
cd salary-tracker
npm install
cp .env.example .env
npm run dev
```

```bash
npm test
npm run build
npx cap sync android
```

## Giấy phép

Phân phối theo giấy phép [MIT](LICENSE).
