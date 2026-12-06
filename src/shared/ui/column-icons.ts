import {
  AlignLeftIcon,
  BadgePercentIcon,
  BanknoteIcon,
  CalendarIcon,
  CircleDotIcon,
  ClockIcon,
  FileTextIcon,
  FlagIcon,
  GaugeIcon,
  GitBranchIcon,
  HashIcon,
  KeyRoundIcon,
  LandmarkIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  PackageIcon,
  PercentIcon,
  RulerIcon,
  ShieldIcon,
  StarIcon,
  StoreIcon,
  TagIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  TypeIcon,
  UserIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from 'lucide-react'

/** Lower case without Vietnamese marks, so the rules below match whatever the label's accents. */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

/**
 * The small icon before a column name in a dense table, as in a CRM view, picked from the name itself so every list gets one
 * without each page naming it. First match wins; anything unknown gets the plain text icon. A page can still pass `icon`.
 */
const RULES: [RegExp, LucideIcon][] = [
  [/^#$/, HashIcon],
  [/xu huong|tang truong/, TrendingUpIcon],
  [/trang thai|quyet dinh|hieu luc|cong khai/, CircleDotIcon],
  [/ma (don|giao dich)|^ma$/, HashIcon],
  [/email/, MailIcon],
  [/ty le|phan tram/, PercentIcon],
  [/muc giam|voucher|giam gia/, BadgePercentIcon],
  [/nhan xet|phan hoi|tra loi|tin nhan/, MessageSquareIcon],
  [/tai khoan nhan|ngan hang/, LandmarkIcon],
  [/tien|phi|hoa hong|so du|tong|gia tri|doanh thu|tra|hoan|chiu/, BanknoteIcon],
  [/ (luc|ngay)|^ngay|^luc|cap nhat|sua lan|thoi gian|tao luc|^han|han /, CalendarIcon],
  [/gio|phut/, ClockIcon],
  [/khu vuc|phuong|tinh|dia chi/, MapPinIcon],
  [/ban kinh/, RulerIcon],
  [/danh gia|sao/, StarIcon],
  [/diem|hieu suat/, GaugeIcon],
  [/can chu y|canh bao|loi|he qua|han che/, TriangleAlertIcon],
  [/bao cao|vi pham/, FlagIcon],
  [/cua hang|quan$|^quan|loai hinh/, StoreIcon],
  [/mon|so phan/, UtensilsIcon],
  [/don/, PackageIcon],
  [/thanh vien|nguoi dung|da dong y|da dung/, UsersIcon],
  [/khach|nguoi|^la$|phia|danh cho|ban giao/, UserIcon],
  [/phien ban/, GitBranchIcon],
  [/vai tro|quyen/, ShieldIcon],
  [/truy cap|khoa|token/, KeyRoundIcon],
  [/tieu de|ten/, TypeIcon],
  [/loai|nganh|danh muc|tu khoa|nhan/, TagIcon],
  [/noi dung|ly do|chi tiet|muc dich|luu y|khoan/, FileTextIcon],
]

export function columnIcon(label: string): LucideIcon {
  const f = fold(label.trim())
  return RULES.find(([re]) => re.test(f))?.[1] ?? AlignLeftIcon
}
