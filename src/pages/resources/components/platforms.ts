
/**
 * Where each component lives on each platform. Android and iOS share one React Native component in bonbon-mobile, so they share the
 * source and the example; only the platform notes differ. A component missing on the phone says what the app uses instead.
 */
export type PlatformInfo = {
  web: string
  mobile?: { source: string; code: string; notes: string[]; android: string; ios: string }
  /** when there is no phone version: what the app does instead */
  mobileInstead?: string
}

const press = {
  android: 'Android: TalkBack đọc tên và vai trò "nút"; nút Back của hệ thống không bấm nút này. Nền đổi khi nhấn, không có hiệu ứng gợn sóng.',
  ios: 'iOS: VoiceOver đọc tên, vai trò và trạng thái "bận" khi đang tải. Vùng chạm 48 lớn hơn mức 44 pt tối thiểu của iOS.',
}

export const PLATFORMS: Record<string, PlatformInfo> = {
  button: {
    web: "import { Button } from '@/shared/ui/button'",
    mobile: {
      source: "import { Button } from '@/shared/ui'",
      code: `<Button title="Nhận đơn" onPress={confirm} />
<Button title="Lưu nháp" variant="outline" />
<Button title="Chuyển sang Đang giao" size="lg" loading={saving} fullWidth />`,
      notes: [
        'Chữ nằm trong prop title, không phải children.',
        'Loại: primary, outline, ghost, destructive. Outline tương ứng secondary trên web.',
        'Cỡ md cao 48, lg cao 56 cho nút chuyển trạng thái đơn của người bán.',
        'loading thay chữ bằng vòng quay và khoá nút.',
      ],
      ...press,
    },
  },
  'text-link': {
    web: '<a href="…" className="text-link">…</a>',
    mobileInstead: 'Chưa có trên Android/iOS. Ứng dụng dùng Button variant="ghost" cho việc dẫn sang màn hình khác.',
  },
  input: {
    web: "import { Input } from '@/shared/ui/input'\nimport { Label } from '@/shared/ui/label'",
    mobile: {
      source: "import { Input } from '@/shared/ui'",
      code: `<Input label="Số điện thoại" keyboardType="phone-pad" value={phone} onChangeText={setPhone} error={errors.phone} />`,
      notes: [
        'Nhãn và câu lỗi là prop label và error của Input, không cần Label riêng.',
        'Có giới hạn độ dài mặc định theo loại bàn phím nếu không đặt maxLength.',
        'Chọn keyboardType đúng như phone-pad, email-address, number-pad để bàn phím hợp nội dung.',
      ],
      android: 'Android: đặt biểu mẫu trong vùng cuộn để bàn phím không che ô cuối.',
      ios: 'iOS: dùng textContentType như telephoneNumber, emailAddress để iOS gợi ý tự điền.',
    },
  },
  segmented: {
    web: "import { Segmented } from '@/shared/ui/section'",
    mobileInstead: 'Chưa có trên Android/iOS.',
  },
  'page-tabs': {
    web: "import { PageTabs } from '@/shared/ui/workspace-slots'",
    mobileInstead: 'Chưa có trên Android/iOS. Các phần lớn của ứng dụng nằm trên FloatingTabBar ở đáy màn hình, đó là điều hướng chính chứ không phải tab trong trang.',
  },
  pagination: {
    web: "import { Pagination } from '@/shared/ui/pagination'\nimport { usePaging } from '@/shared/lib/use-paging'",
    mobileInstead: 'Chưa có trên Android/iOS.',
  },
  badge: {
    web: "import { Badge } from '@/shared/ui/badge'",
    mobileInstead: 'Chưa có Badge chung trên Android/iOS. Trạng thái đơn dùng OrderStatusBadge từ entities/order, cùng tên và cùng màu với web.',
  },
  table: {
    web: "import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'",
    mobileInstead: 'Không dùng trên điện thoại: màn hình hẹp hiện danh sách Card thay cho bảng.',
  },
  'stat-tile': {
    web: "import { StatRow, StatsPanel, StatTile } from '@/shared/ui/section'",
    mobileInstead: 'Chưa có trên Android/iOS.',
  },
  'chart-panel': {
    web: "import { ChartPanel } from '@/widgets/chart-panel'",
    mobileInstead: 'Chưa có trên Android/iOS: thống kê của người bán xem trên web.',
  },
  card: {
    web: "import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'",
    mobile: {
      source: "import { Card } from '@/shared/ui'",
      code: `<Card>
  <Text variant="titleSm">Đơn #1042</Text>
  <Text muted>2 món · 129.000 ₫</Text>
</Card>`,
      notes: [
        'Một View bo 12, đệm 16, khoảng cách con 8, nền surface của giao diện đang dùng.',
        'Không có phần đầu/chân riêng: đặt Text và Button bên trong.',
      ],
      android: 'Android: không có elevation; thẻ tách khỏi nền bằng màu surfaceMuted phía sau.',
      ios: 'iOS: không có bóng; giống Android để hai nền tảng nhìn như nhau.',
    },
  },
  sheet: {
    web: "import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/shared/ui/sheet'",
    mobile: {
      source: "import { Sheet } from '@/shared/ui'",
      code: `<Sheet visible={open} onClose={() => setOpen(false)} title="Tuỳ chọn món">
  …
</Sheet>`,
      notes: [
        'Trượt từ dưới lên trên lớp nền tối 40 %; có thanh kéo ở trên và tiêu đề bắt buộc.',
        'Bấm vào nền tối thì đóng. Đáy sheet chừa vùng an toàn của máy.',
      ],
      android: 'Android: nút Back của hệ thống đóng sheet qua onRequestClose.',
      ios: 'iOS: chưa hỗ trợ vuốt xuống để đóng; người dùng bấm vào nền tối.',
    },
  },
  'empty-state': {
    web: "import { EmptyState } from '@/shared/ui/empty-state'",
    mobile: {
      source: "import { EmptyState } from '@/shared/ui'",
      code: `<EmptyState illustration="empty" title="Chưa có đơn nào." hint="Đơn mới hiện ở đây ngay khi khách đặt." />`,
      notes: [
        'Trên điện thoại câu phụ là prop hint; trên web là children nên có thể chứa một nút.',
        'Hình minh hoạ rộng 140, chữ căn giữa.',
      ],
      android: 'Android: TalkBack đọc tiêu đề rồi câu phụ, vì vậy tiêu đề phải tự đủ nghĩa.',
      ios: 'iOS: VoiceOver đọc giống Android.',
    },
  },
}
