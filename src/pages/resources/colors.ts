
export type SwatchColor = { name: string; hex: string; token: string; use: string }

/** Design v5 (direction A "Cam Bếp"); the values come from bonbon-design/tokens and are checked there for contrast. */
export const BRAND_COLORS: SwatchColor[] = [
  { name: 'Orange 600 · accent', hex: '#CF430D', token: '--bb-accent', use: 'Nút chính, mục đang chọn, viền focus. Chữ trắng trên nền này đạt 4,71:1.' },
  { name: 'Orange 700 · link', hex: '#B33A0C', token: '--bb-link', use: 'Liên kết trong đoạn văn, chữ nhãn khuyến mãi, tương phản 5,95:1.' },
  { name: 'Orange 500 · brand', hex: '#FF8A00', token: '--bb-brand', use: 'Logo, linh vật, mảng thương hiệu lớn. Không dùng cho chữ.' },
  { name: 'Orange 300 · brand light', hex: '#FFB347', token: '--bb-orange-300', use: 'Tông sáng của màu thương hiệu, dùng cho mảng nền và minh hoạ đi cùng logo. Không dùng cho chữ.' },
  { name: 'Orange 50 · accentSubtle', hex: '#FFF4ED', token: '--bb-accent-subtle', use: 'Nền chip và mục menu đang chọn.' },
  { name: 'Stone 900 · text', hex: '#1C1A18', token: '--bb-text', use: 'Tiêu đề và nội dung.' },
  { name: 'Stone 600 · textSecondary', hex: '#5E5952', token: '--bb-text-secondary', use: 'Mô tả, thông tin phụ.' },
  { name: 'Stone 500 · textTertiary', hex: '#736D65', token: '--bb-text-tertiary', use: 'Chú thích, thời gian, placeholder.' },
  { name: 'Stone 50 · surfaceSubtle', hex: '#F7F6F4', token: '--bb-surface-subtle', use: 'Nền ô tìm kiếm, nhóm cài đặt, dòng đang chọn.' },
  { name: 'Stone 200 · border', hex: '#E3E0DB', token: '--bb-border', use: 'Đường kẻ mảnh, chỉ khi thật cần.' },
]

export const STATE_COLORS: SwatchColor[] = [
  { name: 'Success', hex: '#1E7B45', token: '--bb-success', use: 'Đã thanh toán, đã giao, đã duyệt.' },
  { name: 'Warning', hex: '#9A6A00', token: '--bb-warning', use: 'Cần chú ý sớm. Màu hổ phách để không lẫn với cam thương hiệu.' },
  { name: 'Danger', hex: '#C8261B', token: '--bb-danger', use: 'Lỗi, từ chối, hành động không hoàn tác được.' },
  { name: 'Info', hex: '#1F5FD1', token: '--bb-info', use: 'Đang xử lý, tin trung tính.' },
]

export const CHART_COLORS: SwatchColor[] = [
  { name: 'Chart 1', hex: '#CF430D', token: '--bb-chart-1', use: 'Chuỗi đầu tiên, luôn là số liệu chính.' },
  { name: 'Chart 2', hex: '#2A78D6', token: '--bb-chart-2', use: 'Chuỗi thứ hai.' },
  { name: 'Chart 3', hex: '#1B9E6E', token: '--bb-chart-3', use: 'Chuỗi thứ ba.' },
]
