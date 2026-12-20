import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { GliderTabs, SheetModal } from '@/components/ui/primitives';

const TERMS_CARDS = [
  {
    num: '01',
    title: 'Mục đích và Phạm vi phục vụ',
    text: 'Salary Tracker là công cụ hỗ trợ người lao động và cá nhân tự do theo dõi ca làm việc, tính toán tổng số giờ làm và ước lượng thu nhập định kỳ chính xác, minh bạch. Ứng dụng cung cấp tiện ích trực quan để quản lý thời gian và tài chính cá nhân.'
  },
  {
    num: '02',
    title: 'Quyền sở hữu dữ liệu người dùng',
    text: 'Toàn bộ thông tin ca làm, nơi làm việc, đơn giá lương và các ghi chú bạn nhập thuộc quyền sở hữu riêng của bạn. Dữ liệu được lưu trữ cục bộ trên thiết bị của bạn và đồng bộ bảo mật lên đám mây Supabase khi bạn đăng nhập tài khoản.'
  },
  {
    num: '03',
    title: 'Trách nhiệm bảo mật tài khoản',
    text: 'Bạn có trách nhiệm bảo mật thông tin đăng nhập và mật khẩu cá nhân. Chúng tôi khuyến nghị bạn sử dụng mật khẩu mạnh hoặc phương thức đăng nhập an toàn qua tài khoản Google.'
  },
  {
    num: '04',
    title: 'Quy định sử dụng đúng chuẩn',
    text: 'Người dùng cam kết không sử dụng ứng dụng vào các mục đích phá hoại hệ thống máy chủ, can thiệp trái phép vào mã nguồn hoặc thực hiện các hành vi gây cản trở dịch vụ cho người dùng khác.'
  },
  {
    num: '05',
    title: 'Cập nhật và Hiệu lực điều khoản',
    text: 'Chúng tôi có thể cập nhật các điều khoản này theo thời gian để phản ánh các cải tiến tính năng mới hoặc tuân thủ các quy định pháp luật. Phiên bản cập nhật sẽ luôn được công bố công khai trên ứng dụng.'
  }
];

const PRIVACY_CARDS = [
  {
    num: '01',
    title: 'Cam kết không bao giờ bán dữ liệu',
    text: 'Chúng tôi cam kết tuyệt đối không bán, cho thuê, trao đổi hoặc thương mại hóa bất kỳ thông tin cá nhân, ca làm việc hay số liệu thu nhập của bạn cho bên thứ ba hoặc các mạng lưới quảng cáo.'
  },
  {
    num: '02',
    title: 'Thu thập dữ liệu tối thiểu cần thiết',
    text: 'Hệ thống chỉ thu thập email hoặc tên đăng nhập phục vụ định danh tài khoản, và dữ liệu ca làm việc do chính bạn chủ động nhập để phục vụ tính toán và đồng bộ đa thiết bị.'
  },
  {
    num: '03',
    title: 'Mã hóa kết nối và Lưu trữ an toàn',
    text: 'Toàn bộ quá trình truyền tải dữ liệu giữa thiết bị và máy chủ đám mây Supabase được mã hóa theo giao thức chuẩn HTTPS/TLS. Mật khẩu người dùng được băm mã hóa một chiều qua hệ thống Supabase Auth tiêu chuẩn quốc tế.'
  },
  {
    num: '04',
    title: 'Toàn quyền kiểm soát và Xóa dữ liệu',
    text: 'Bạn có toàn quyền sao lưu, xuất tệp JSON hoặc hình ảnh phiếu lương bất kỳ lúc nào. Bạn cũng có thể yêu cầu xóa vĩnh viễn tài khoản và toàn bộ dữ liệu máy chủ ngay trong phần Hồ sơ người dùng.'
  }
];

export function LegalModal({ open, onClose }) {
  const [tab, setTab] = useState('terms');

  useEffect(() => {
    if (!open) setTab('terms');
  }, [open]);

  const cards = tab === 'terms' ? TERMS_CARDS : PRIVACY_CARDS;

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      align="bottom"
      title="Điều khoản và Chính sách"
      subtitle="Quy định dịch vụ và cam kết bảo vệ dữ liệu cá nhân"
    >
      <GliderTabs
        layoutId="legal-tab-glider"
        value={tab}
        onChange={setTab}
        className="w-full shrink-0"
        options={[
          { value: 'terms', label: 'Điều khoản dịch vụ' },
          { value: 'privacy', label: 'Chính sách bảo mật' }
        ]}
      />
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 max-h-[52dvh] pr-0.5 no-scrollbar">
        {cards.map((card) => (
          <article
            key={card.num}
            className="p-3.5 rounded-[14px] bg-surface-low border border-outline-variant/60 flex items-start gap-3"
          >
            <span className="font-mono text-[12px] font-semibold text-primary tabular-nums shrink-0 mt-0.5">
              {card.num}
            </span>
            <div className="flex flex-col gap-1 min-w-0">
              <h4 className="text-[13px] font-semibold leading-snug">{card.title}</h4>
              <p className="text-[12px] text-on-surface-variant leading-relaxed">{card.text}</p>
            </div>
          </article>
        ))}
      </div>
      <footer className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] px-5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-95"
        >
          <Check size={16} strokeWidth={2.2} />
          <span>Đã hiểu và đồng ý</span>
        </button>
      </footer>
    </SheetModal>
  );
}
