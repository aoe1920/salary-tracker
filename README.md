<div align="center">

<img src="docs/poster.jpg" alt="Salary Tracker Poster" width="100%" />

# Salary Tracker

Ứng dụng Android quản lý ca làm và tính thu nhập theo giờ, hoạt động mượt cả khi ngoại tuyến và đồng bộ dữ liệu lên cloud.

[![Latest Release](https://img.shields.io/github/v/release/aoe1920/salary-tracker?label=Release&color=1A73E8)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Android-3DDC84?logo=android&logoColor=white)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![Capacitor](https://img.shields.io/badge/Capacitor-7-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_and_Sync-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)

[Tải APK mới nhất](https://github.com/aoe1920/salary-tracker/releases/latest) · [Báo lỗi](https://github.com/aoe1920/salary-tracker/issues)

</div>

## Tính năng chính

- **Quản lý ca làm theo tuần**: Tạo, đổi tên, chuyển nhanh giữa các tuần, xem danh sách tất cả tuần qua modal gọn gàng.
- **Nhập ca thông minh**: Tự nhận diện giờ rút gọn, hỗ trợ ca qua đêm, hệ số OT (`1x`, `1.25x`, `1.5x`, `2x`), phụ cấp, khấu trừ và ghi chú.
- **Tổng quan và biểu đồ**: Thống kê thu nhập tuần, tổng giờ, số ca, biểu đồ xu hướng 7 ngày, phân bổ theo nơi làm và báo cáo theo tháng.
- **Ảnh phiếu lương**: Xem bảng chi tiết ca, chuyển chế độ Chi tiết hoặc Gọn, ẩn số tiền nhanh và lưu hoặc chia sẻ ảnh PNG độ nét cao.
- **Quản lý nơi làm và mục tiêu**: Lưu đơn giá mặc định, gắn màu từng nơi làm, đặt mục tiêu thu nhập theo tuần hoặc tháng.
- **Offline First và Cloud Sync**: Dùng ngay ở chế độ khách (lưu cục bộ trên thiết bị), hoặc đăng nhập Supabase để đồng bộ dữ liệu nhiều máy.
- **Sao lưu và xuất dữ liệu**: Backup và Restore bằng JSON, xuất báo cáo CSV an toàn.
- **Giao diện sáng và tối**: Hỗ trợ Light/Dark Mode, Tiếng Việt mặc định (có thêm English và 日本語 trong phần Hồ sơ).

## Tải và cài đặt

1. Mở trang [Releases mới nhất](https://github.com/aoe1920/salary-tracker/releases/latest) và tải file `salary-tracker-v*.apk`.
2. Cài đặt file APK trên điện thoại Android.
3. Các bản cập nhật mới đều được ký bằng release keystore cố định, nên từ phiên bản `v3.2.1` trở đi có thể cài đè trực tiếp mà không mất dữ liệu.

> **Lưu ý khi nâng cấp từ bản cũ hơn `v3.2.1`:** Nếu gặp lỗi `conflicting app signatures` (`-7`), hãy sao lưu JSON trước (nếu đang dùng chế độ khách), gỡ bản cũ rồi cài bản mới.

## Kiến trúc dự án

```text
salary-tracker/
├── src/
│   ├── assets/logo.png
│   ├── lib/
│   │   ├── core.js
│   │   ├── i18n.js
│   │   ├── icons.js
│   │   ├── native.js
│   │   ├── storage.js
│   │   └── supabase.js
│   ├── views/
│   │   ├── analytics.js
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   ├── pay-slip.js
│   │   ├── profile.js
│   │   ├── shared.js
│   │   └── shift-form.js
│   ├── main.js
│   └── styles.css
├── android/
├── tests/core.test.mjs
├── docs/poster.jpg
└── .github/workflows/android-apk.yml
```

## Phát triển cục bộ

Yêu cầu: Node.js `20+`.

```bash
npm install
cp .env.example .env
npm run dev
```

Chạy kiểm thử và build bản offline:

```bash
npm test
npm run build
npx cap sync android
```

## Đóng gói tự động (CI/CD)

Mỗi lần push lên `master` hoặc gắn tag `v*`, GitHub Actions tự động:

1. Chạy unit test (`npm test`).
2. Build Vite bundle và đồng bộ vào Capacitor Android.
3. Ký release APK bằng keystore cố định từ GitHub Secrets.
4. Xuất bản tự động lên **GitHub Releases** kèm file APK và Release Notes.

Các secrets cần cấu hình trong GitHub Repository Secrets:
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

## Giấy phép

Phát triển bởi [aoe1920](https://github.com/aoe1920).
