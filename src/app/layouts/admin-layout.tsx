import { BanknoteIcon, BookOpenIcon, BookOpenTextIcon, DatabaseIcon, FileCheckIcon, FlagIcon, GaugeIcon, KeyRoundIcon, LayersIcon, LayoutGridIcon, LifeBuoyIcon, MailIcon, MapPinnedIcon, MessageSquareWarningIcon, NetworkIcon, PercentIcon, ScaleIcon, ScrollTextIcon, SearchIcon, SettingsIcon, ShieldCheckIcon, StarIcon, StoreIcon, TagIcon, TruckIcon, Undo2Icon, UsersIcon, WalletIcon, WorkflowIcon } from 'lucide-react'
import { useAdminNavCounts } from './nav-counts'
import { WorkspaceShell, type ExtraPage, type FooterLink, type NavParent, type Space } from './workspace'
import { consolePath, siteUrl } from '@/shared/config/sites'
import { t } from '@/shared/i18n'

/** Operations: the day-to-day work on shops, money, quality and the people who ask for help. */
const OPERATIONS: NavParent[] = [
  {
    key: 'shops',
    label: t('Cửa hàng'),
    icon: StoreIcon,
    children: [
      { to: consolePath('/shop-review'), icon: FileCheckIcon, label: t('Duyệt hồ sơ') },
      { to: consolePath('/merchants'), icon: StoreIcon, label: t('Danh sách và vùng phủ') },
    ],
  },
  {
    key: 'money',
    label: t('Tiền'),
    icon: WalletIcon,
    children: [
      { to: consolePath('/settlement'), icon: ScaleIcon, label: t('Đối soát') },
      { to: consolePath('/payouts'), icon: BanknoteIcon, label: t('Chi trả cho quán') },
      { to: consolePath('/commission'), icon: PercentIcon, label: t('Hoa hồng') },
      { to: consolePath('/refunds'), icon: Undo2Icon, label: t('Hoàn tiền') },
    ],
  },
  {
    key: 'quality',
    label: t('Chất lượng'),
    icon: ShieldCheckIcon,
    children: [
      { to: consolePath('/stuck-deliveries'), icon: TruckIcon, label: t('Đơn giao bị kẹt') },
      { to: consolePath('/order-cases'), icon: MessageSquareWarningIcon, label: t('Khiếu nại đơn hàng') },
      { to: consolePath('/penalties'), icon: GaugeIcon, label: t('Điểm phạt các quán') },
      { to: consolePath('/reviews'), icon: StarIcon, label: t('Kiểm duyệt đánh giá') },
      { to: consolePath('/reports'), icon: FlagIcon, label: t('Báo cáo vi phạm') },
    ],
  },
  {
    key: 'support',
    label: t('Hỗ trợ'),
    icon: LifeBuoyIcon,
    children: [
      { to: consolePath('/support-tickets'), icon: LifeBuoyIcon, label: t('Phiếu hỗ trợ') },
      { to: consolePath('/contact-requests'), icon: MailIcon, label: t('Yêu cầu liên hệ') },
      { to: consolePath('/data-requests'), icon: DatabaseIcon, label: t('Yêu cầu về dữ liệu') },
      { to: consolePath('/lookup'), icon: SearchIcon, label: t('Tra cứu đơn và tài khoản') },
    ],
  },
]

const OPERATIONS_EXTRAS: ExtraPage[] = [
  { to: consolePath('/statistics'), label: t('Thống kê hệ thống') },
  { to: consolePath('/anomalies'), label: t('Điểm bất thường') },
  { to: consolePath('/conversations'), label: t('Hội thoại'), parentKey: 'support' },
]

/** Content: what customers and sellers read and choose from (categories, help articles, legal documents). */
const CONTENT: NavParent[] = [
  {
    key: 'catalog',
    label: t('Ngành hàng'),
    icon: LayersIcon,
    children: [
      { to: consolePath('/categories'), icon: NetworkIcon, label: t('Cây ngành hàng') },
      { to: consolePath('/display-categories'), icon: LayoutGridIcon, label: t('Danh mục trang chủ') },
      { to: consolePath('/category-moderation'), icon: TagIcon, label: t('Món sai ngành') },
    ],
  },
  {
    key: 'documents',
    label: t('Tài liệu'),
    icon: BookOpenIcon,
    children: [
      { to: consolePath('/help-articles'), icon: BookOpenTextIcon, label: t('Bài trợ giúp') },
      { to: consolePath('/legal-documents'), icon: ScrollTextIcon, label: t('Văn bản pháp lý') },
    ],
  },
]

/** Settings: how the platform is set up and who may work in the console. */
const SETTINGS: NavParent[] = [
  {
    key: 'platform',
    label: t('Nền tảng'),
    icon: MapPinnedIcon,
    children: [{ to: consolePath('/delivery-radius'), icon: MapPinnedIcon, label: t('Bán kính giao tối đa') }],
  },
  {
    key: 'access',
    label: t('Truy cập'),
    icon: UsersIcon,
    children: [
      { to: consolePath('/admins'), icon: UsersIcon, label: t('Quản trị viên') },
      { to: consolePath('/developer-access'), icon: KeyRoundIcon, label: t('Truy cập API') },
    ],
  },
]

const SPACES: Space[] = [
  { key: 'operations', label: t('Vận hành'), icon: WorkflowIcon, nav: OPERATIONS, extras: OPERATIONS_EXTRAS },
  { key: 'content', label: t('Nội dung'), icon: BookOpenIcon, nav: CONTENT, extras: [{ to: consolePath('/help-articles/new'), label: t('Bài mới'), under: consolePath('/help-articles') }] },
  { key: 'settings', label: t('Cài đặt'), icon: SettingsIcon, nav: SETTINGS },
]

const FOOTER: FooterLink[] = [{ to: siteUrl('help', '/legal/PRIVACY_POLICY'), label: t('Chính sách riêng tư'), external: true }]

export function AdminLayout() {
  const counts = useAdminNavCounts()
  return <WorkspaceShell area={t('Quản trị')} homePath={consolePath()} spaces={SPACES} footerLinks={FOOTER} loginPath={consolePath('/login')} counts={counts} />
}
