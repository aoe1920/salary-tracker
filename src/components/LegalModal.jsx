import React, { useEffect, useState } from 'react';
import { GliderTabs, SheetModal } from '@/components/ui/primitives';

const LEGAL_COPY = {
  vi: {
    termsTab: 'Điều khoản dịch vụ',
    privacyTab: 'Chính sách bảo mật',
    terms: [
      {
        num: '01',
        title: 'Mục đích và phạm vi phục vụ',
        text: 'Salary Tracker là công cụ hỗ trợ theo dõi ca làm việc, tính toán tổng số giờ làm và ước lượng thu nhập định kỳ chính xác, minh bạch.'
      },
      {
        num: '02',
        title: 'Quyền sở hữu dữ liệu người dùng',
        text: 'Toàn bộ thông tin ca làm, nơi làm việc, đơn giá lương và ghi chú thuộc quyền sở hữu riêng của bạn. Dữ liệu được lưu cục bộ trên thiết bị và đồng bộ lên Supabase khi bạn đăng nhập.'
      },
      {
        num: '03',
        title: 'Trách nhiệm bảo mật tài khoản',
        text: 'Bạn có trách nhiệm bảo mật thông tin đăng nhập và mật khẩu cá nhân. Khuyến nghị sử dụng mật khẩu mạnh hoặc đăng nhập qua Google.'
      },
      {
        num: '04',
        title: 'Quy định sử dụng đúng chuẩn',
        text: 'Người dùng cam kết không sử dụng ứng dụng để phá hoại hệ thống máy chủ, can thiệp trái phép vào mã nguồn hoặc gây cản trở dịch vụ.'
      },
      {
        num: '05',
        title: 'Cập nhật và hiệu lực điều khoản',
        text: 'Điều khoản có thể được cập nhật để phản ánh tính năng mới hoặc quy định pháp luật và sẽ luôn được công bố công khai trong ứng dụng.'
      }
    ],
    privacy: [
      {
        num: '01',
        title: 'Cam kết không bán dữ liệu',
        text: 'Chúng tôi tuyệt đối không bán, cho thuê, trao đổi hoặc thương mại hóa thông tin cá nhân hay số liệu thu nhập của bạn cho bên thứ ba.'
      },
      {
        num: '02',
        title: 'Thu thập dữ liệu tối thiểu',
        text: 'Hệ thống chỉ lưu email/tên đăng nhập, ảnh đại diện (tải lên Supabase Storage nếu bạn chọn ảnh khi đăng nhập) và dữ liệu ca làm bạn chủ động nhập để đồng bộ đa thiết bị.'
      },
      {
        num: '03',
        title: 'Mã hóa và kiểm tra cập nhật',
        text: 'Kết nối giữa thiết bị và Supabase được mã hóa HTTPS/TLS; mật khẩu được băm qua Supabase Auth. Ứng dụng chỉ kết nối GitHub Releases để kiểm tra/tải bản cập nhật APK và không gửi kèm dữ liệu cá nhân.'
      },
      {
        num: '04',
        title: 'Toàn quyền kiểm soát và xóa dữ liệu',
        text: 'Bạn có thể sao lưu JSON, xuất phiếu lương hoặc xóa vĩnh viễn tài khoản và toàn bộ dữ liệu máy chủ bất kỳ lúc nào ngay trong trang Hồ sơ.'
      }
    ]
  },
  en: {
    termsTab: 'Terms of Service',
    privacyTab: 'Privacy Policy',
    terms: [
      {
        num: '01',
        title: 'Purpose and scope',
        text: 'Salary Tracker helps you track work shifts, calculate total hours, and estimate recurring earnings clearly and transparently.'
      },
      {
        num: '02',
        title: 'User data ownership',
        text: 'All shifts, workplaces, hourly rates, and notes belong solely to you. Data is stored locally on your device and synced to Supabase when you sign in.'
      },
      {
        num: '03',
        title: 'Account security',
        text: 'You are responsible for keeping your credentials safe. We recommend a strong password or signing in with Google.'
      },
      {
        num: '04',
        title: 'Acceptable use',
        text: 'You agree not to misuse the app to disrupt servers, tamper with the source code, or interfere with service availability.'
      },
      {
        num: '05',
        title: 'Updates to these terms',
        text: 'These terms may be updated to reflect new features or legal requirements and will always be published openly in the app.'
      }
    ],
    privacy: [
      {
        num: '01',
        title: 'We never sell your data',
        text: 'We never sell, rent, trade, or monetize your personal information or earnings data with third parties or ad networks.'
      },
      {
        num: '02',
        title: 'Minimal data collection',
        text: 'We only store your email/username, profile avatar (uploaded to Supabase Storage if you pick one while signed in), and the shift data you enter for syncing across devices.'
      },
      {
        num: '03',
        title: 'Encryption and app updates',
        text: 'Connections to Supabase use HTTPS/TLS encryption and passwords are hashed via Supabase Auth. The app contacts GitHub Releases only to check or download APK updates without sending personal data.'
      },
      {
        num: '04',
        title: 'Full control and deletion',
        text: 'You can back up JSON, export payslips, or permanently delete your account and server data at any time from your Profile.'
      }
    ]
  },
  ja: {
    termsTab: '利用規約',
    privacyTab: 'プライバシーポリシー',
    terms: [
      {
        num: '01',
        title: '目的と適用範囲',
        text: 'Salary Trackerはシフト記録、勤務時間の集計、収入の見積もりをわかりやすく管理するためのアプリです。'
      },
      {
        num: '02',
        title: 'データの所有権',
        text: 'シフト、勤務先、時給、メモはすべてユーザーに帰属します。データは端末内に保存され、ログイン時のみSupabaseと同期されます。'
      },
      {
        num: '03',
        title: 'アカウントのセキュリティ',
        text: 'ログイン情報とパスワードの管理はユーザーの責任です。強力なパスワードまたはGoogleログインの利用をおすすめします。'
      },
      {
        num: '04',
        title: '適正な利用',
        text: 'サーバーへの妨害行為、ソースコードの不正改変、サービス運営を阻害する行為を禁じます。'
      },
      {
        num: '05',
        title: '規約の更新',
        text: '機能追加や法令対応のため本規約を更新する場合があり、最新版は常にアプリ内で公開されます。'
      }
    ],
    privacy: [
      {
        num: '01',
        title: 'データを販売しません',
        text: '個人情報や収入データを第三者や広告ネットワークへ販売・貸与・提供することは一切ありません。'
      },
      {
        num: '02',
        title: '最小限のデータ収集',
        text: '端末間同期のため、メール/ユーザー名、アバター画像（ログイン中に設定した場合Supabase Storageへ保存）、および入力したシフトデータのみを保存します。'
      },
      {
        num: '03',
        title: '暗号化と更新確認',
        text: 'Supabaseとの通信はHTTPS/TLSで暗号化され、パスワードはSupabase Authでハッシュ化されます。更新確認ではGitHub Releasesのみを参照し、個人データは送信しません。'
      },
      {
        num: '04',
        title: 'データの管理と削除',
        text: 'JSONバックアップ、給与明細の出力、アカウントおよびサーバーデータの完全削除は、いつでもプロフィール画面から行えます。'
      }
    ]
  }
};

export function LegalModal({ open, onClose, lang = 'vi' }) {
  const [tab, setTab] = useState('terms');

  useEffect(() => {
    if (!open) setTab('terms');
  }, [open]);

  const copy = LEGAL_COPY[lang] || LEGAL_COPY.vi;
  const cards = tab === 'terms' ? copy.terms : copy.privacy;

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
    >
      <GliderTabs
        value={tab}
        onChange={setTab}
        className="w-full shrink-0"
        options={[
          { value: 'terms', label: copy.termsTab },
          { value: 'privacy', label: copy.privacyTab }
        ]}
      />
      <div className="flex-1 min-h-0 overflow-y-auto touch-pan-y overscroll-contain flex flex-col gap-3 max-h-[58dvh] pr-0.5 no-scrollbar">
        {cards.map((card) => (
          <article
            key={card.num}
            className="p-4 rounded-[14px] bg-surface-low border border-outline-variant/60 flex items-start gap-3"
          >
            <span className="font-mono text-[12px] font-semibold text-primary tabular-nums shrink-0 mt-0.5">
              {card.num}
            </span>
            <div className="flex flex-col gap-1.5 min-w-0">
              <h4 className="text-[13px] font-semibold leading-snug">{card.title}</h4>
              <p className="text-[12px] text-on-surface-variant leading-relaxed text-justify">{card.text}</p>
            </div>
          </article>
        ))}
      </div>
    </SheetModal>
  );
}
