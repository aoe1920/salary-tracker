<div align="center">

<img src="docs/poster.jpg" alt="Salary Tracker" width="100%" />

# Salary Tracker

Ứng dụng Android quản lý ca làm và tính thu nhập theo giờ, ưu tiên tốc độ, hoạt động offline hoàn toàn và đồng bộ cloud qua Supabase.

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

## Giới thiệu

**Salary Tracker** dành cho sinh viên, nhân viên làm thêm và người làm việc đa nơi cần ghi chép giờ làm gọn nhẹ trên điện thoại. Toàn bộ giao diện, font chữ và icon đều được đóng gói sẵn bên trong APK để mở nhanh tức thì và dùng ổn định ngay cả khi không có mạng.

## Tính năng chính

| Nhóm | Chi tiết |
| :--- | :--- |
| **Quản lý ca làm** | Tạo, sửa, xoá tuần và ca làm; hỗ trợ nhập giờ nhanh, ca qua đêm, hệ số OT (`1x`, `1.25x`, `1.5x`, `2x`), phụ cấp, khấu trừ và ghi chú. |
| **Thống kê và biểu đồ** | Tổng hợp thu nhập, tổng giờ, số ca, so sánh tuần trước, biểu đồ 7 ngày, phân bổ theo nơi làm và báo cáo theo tháng. |
| **Phiếu lương ảnh PNG** | Xem bảng chi tiết ca, chuyển chế độ Chi tiết hoặc Gọn, ẩn số tiền nhanh và sao chép hoặc chia sẻ ảnh nét cao. |
| **Nơi làm và mục tiêu** | Lưu đơn giá mặc định, gắn nhãn màu cho từng nơi làm và theo dõi tiến độ mục tiêu thu nhập theo tuần hoặc tháng. |
| **Offline First và Cloud Sync** | Dùng ngay không cần đăng nhập (lưu cục bộ), hoặc đăng nhập email / Google qua Supabase để đồng bộ đa thiết bị. |
| **Sao lưu dữ liệu** | Backup và Restore toàn bộ dữ liệu bằng file JSON, xuất báo cáo CSV an toàn. |
| **Trải nghiệm di động** | Giao diện Light / Dark Mode, thanh điều hướng cố định phía dưới, animation mượt với `motion`, hỗ trợ Tiếng Việt (mặc định), English và 日本語. |

## Cài đặt

1. Bấm nút **Download APK** ở đầu trang để tải file `salary-tracker-v*.apk` từ [Releases](https://github.com/aoe1920/salary-tracker/releases/latest).
2. Mở file APK và cấp quyền cài đặt ứng dụng trên thiết bị Android.
3. Mọi bản phát hành từ `v3.2.1` trở đi đều được ký bằng release keystore cố định, nên khi có phiên bản mới có thể **cài đè trực tiếp** mà không mất dữ liệu.

> Nếu nâng cấp từ bản cũ hơn `v3.2.1` và gặp lỗi `conflicting app signatures` (`-7`), hãy sao lưu JSON trước (nếu dùng chế độ khách), gỡ bản cũ rồi cài bản mới.

## Công nghệ sử dụng

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, `motion`, `lucide-react`
- **Mobile**: Capacitor 7 (Android)
- **Backend / Sync**: Supabase Auth, PostgreSQL với Row Level Security
- **Fonts**: Wix Madefor Display, Instrument Sans, Source Code Pro (bundle offline)
- **CI/CD**: GitHub Actions tự động test, build, ký release APK và publish GitHub Releases

## Phát triển cục bộ

Yêu cầu Node.js `20+`.

```bash
git clone https://github.com/aoe1920/salary-tracker.git
cd salary-tracker
npm install
cp .env.example .env
npm run dev
```

Kiểm thử và đóng gói:

```bash
npm test
npm run build
npx cap sync android
```

## Giấy phép

Phân phối theo giấy phép [MIT License](LICENSE) © 2026 [aoe1920](https://github.com/aoe1920).
