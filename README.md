<div align="center">

<img src="docs/poster.jpg" alt="Salary Tracker" width="100%" />

# Salary Tracker

Ứng dụng Android quản lý ca làm và tính thu nhập theo giờ — nhanh, nhẹ, hoạt động offline hoàn toàn và đồng bộ cloud qua Supabase.

<br />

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

- **Offline-first, mở tức thì**: Toàn bộ giao diện, font chữ và icon được đóng gói sẵn bên trong APK, không phụ thuộc mạng khi ghi ca làm.
- **Đồng bộ đám mây thông minh**: Đăng nhập bằng tài khoản, email hoặc **Google Sign-In native** để đồng bộ dữ liệu, ảnh đại diện và tên người dùng qua Supabase.
- **Cập nhật trực tiếp trong app**: Tự động kiểm tra bản phát hành mới từ GitHub Releases, hiển thị *Có gì mới?* và tải cài đè ngay trong ứng dụng mà không mất dữ liệu.
- **Trải nghiệm mượt mà**: Hiệu ứng mở app shared-element, đổi chủ đề sáng/tối lan vòng tròn, **MorphIcon** biến hình mượt mà, viền live cho avatar và thanh tiêu đề cố định khi chuyển tab.

## Tính năng chính

| Nhóm | Chi tiết |
| :--- | :--- |
| **Quản lý ca làm** | Thêm, sửa, xóa tuần và ca làm; nhập giờ thông minh, hỗ trợ ca qua đêm, hệ số OT (`1x`, `1.25x`, `1.5x`, `2x`), phụ cấp, khấu trừ và ghi chú. |
| **Thống kê trực quan** | Tổng hợp thu nhập, tổng giờ, số ca, so sánh tuần trước, biểu đồ 7 ngày, phân bổ theo nơi làm và biểu đồ tháng tương tác (chạm cột để xem chi tiết). |
| **Phiếu lương & Chia sẻ** | Bảng chấm công chi tiết, bật/tắt cột lương nhanh, **copy ảnh bảng ca trực tiếp vào clipboard Android** hoặc lưu/chia sẻ PNG nét cao. |
| **Nơi làm & Mục tiêu** | 12 nhãn màu đa sắc tự đổi chỗ chống trùng, đánh dấu sao vàng mặc định, quản lý đơn giá theo giờ và theo dõi mục tiêu tuần/tháng. |
| **Sao lưu an toàn** | Export / Import toàn bộ dữ liệu dạng JSON và xuất báo cáo CSV có chống formula injection. |
| **Đa ngôn ngữ** | Hỗ trợ Tiếng Việt (mặc định), English và 日本語; đơn vị tiền tệ `đ`, `$`, `¥` và Light / Dark Mode. |

## Cài đặt

1. Bấm **Download APK** ở đầu trang để tải bản phát hành mới nhất từ [Releases](https://github.com/aoe1920/salary-tracker/releases/latest).
2. Mở file APK và cấp quyền cài đặt ứng dụng trên Android.
3. Các phiên bản mới đều được ký bằng cùng release keystore nên có thể **cập nhật đè trực tiếp** ngay trong app mà không mất dữ liệu cục bộ.

## Công nghệ sử dụng

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, `motion`, `morphicons`, `lucide-react`
- **Mobile**: Capacitor 7 (Android) + Native plugins (`UpdaterPlugin`, `GoogleAuthPlugin`, `ClipboardImagePlugin`)
- **Backend / Sync**: Supabase Auth, PostgreSQL với Row Level Security
- **Fonts**: Wix Madefor Display, Instrument Sans, Source Code Pro (đóng gói offline)
- **CI/CD**: GitHub Actions tự động test, build, ký release APK và phát hành GitHub Releases

## Phát triển cục bộ

Yêu cầu Node.js `20+`.

```bash
git clone https://github.com/aoe1920/salary-tracker.git
cd salary-tracker
npm install
cp .env.example .env
npm run dev
```

Kiểm thử và đóng gói Android:

```bash
npm test
npm run build
npx cap sync android
```

## Giấy phép

Phân phối theo giấy phép [MIT License](LICENSE) © 2026 [aoe1920](https://github.com/aoe1920).
