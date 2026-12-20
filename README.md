<div align="center">

<img src="docs/poster.jpg" alt="Salary Tracker" width="100%" />

# Salary Tracker

Theo dõi ca làm và thu nhập theo giờ trên Android. Hoạt động offline và đồng bộ cloud qua Supabase.

<br />

[![Download APK](https://img.shields.io/badge/Download_APK-Latest_Release-1A73E8?style=for-the-badge&logo=android&logoColor=white)](https://github.com/aoe1920/salary-tracker/releases/latest)

[![Release](https://img.shields.io/github/v/release/aoe1920/salary-tracker?label=Release&color=1A73E8)](https://github.com/aoe1920/salary-tracker/releases/latest)
[![Capacitor](https://img.shields.io/badge/Capacitor-7-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Sync-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)

</div>

## Tính năng

- **Ca làm theo tuần**: Thêm, sửa, xóa, chuyển tuần nhanh và quản lý danh sách tuần.
- **Tính lương linh hoạt**: Hỗ trợ ca qua đêm, hệ số OT (`1x` – `2x`), phụ cấp, khấu trừ và ghi chú.
- **Thống kê và biểu đồ**: Tổng quan tuần, biểu đồ 7 ngày, phân bổ theo nơi làm và báo cáo tháng.
- **Phiếu lương ảnh PNG**: Chế độ Chi tiết hoặc Gọn, ẩn số tiền, sao chép hoặc chia sẻ ảnh nhanh.
- **Nơi làm và mục tiêu**: Lưu đơn giá mặc định, gắn màu từng nơi làm và đặt mục tiêu thu nhập.
- **Offline First và Cloud Sync**: Dùng ngay không cần tài khoản, đăng nhập Supabase để đồng bộ nhiều thiết bị.
- **Sao lưu dữ liệu**: Xuất và nhập JSON, xuất báo cáo CSV.
- **Light / Dark Mode**: Mặc định Tiếng Việt, có thể chuyển sang English hoặc 日本語 trong Hồ sơ.

## Cài đặt

1. Bấm nút **Download APK** ở trên để tải bản mới nhất từ [Releases](https://github.com/aoe1920/salary-tracker/releases/latest).
2. Cài file `salary-tracker-v*.apk` trên điện thoại Android.

## Phát triển

```bash
npm install
cp .env.example .env
npm run dev
```

Build và kiểm thử:

```bash
npm test
npm run build
npx cap sync android
```

---

<div align="center"><sub>© 2026 Salary Tracker · <a href="https://github.com/aoe1920">aoe1920</a></sub></div>
