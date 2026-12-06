import { CodeIcon, PaletteIcon, type LucideIcon } from 'lucide-react'

export const RESOURCES_PATH = '/resources'

export type TabKey = 'design' | 'developers'
export type Section = { key: string; title: string; pages: { slug: string; title: string }[] }

/**
 * The resources site's map, after the GitBook docs: tabs on top (Design, Developers), and in each tab's left menu its sections, which
 * open to their pages. Every name follows the chosen language; only component names stay English (they are the names in the code).
 * The Components section's pages come from the component registry (see frame.tsx), so it is listed here empty.
 */
export const TABS: { key: TabKey; title: string; icon: LucideIcon; sections: Section[] }[] = [
  {
    key: 'design',
    title: 'Thiết kế',
    icon: PaletteIcon,
    sections: [
      {
        key: 'get-started',
        title: 'Bắt đầu',
        pages: [
          { slug: 'whats-new', title: 'Có gì mới' },
          { slug: 'design', title: 'Thiết kế' },
          { slug: 'develop', title: 'Lập trình' },
        ],
      },
      {
        key: 'design-language',
        title: 'Ngôn ngữ thiết kế',
        pages: [
          { slug: 'design-principles', title: 'Nguyên tắc thiết kế' },
          { slug: 'logo', title: 'Logo' },
          { slug: 'color', title: 'Màu sắc' },
          { slug: 'elevation', title: 'Độ nổi' },
          { slug: 'iconography', title: 'Biểu tượng' },
          { slug: 'layout', title: 'Bố cục' },
          { slug: 'material', title: 'Chất liệu' },
          { slug: 'motion', title: 'Chuyển động' },
          { slug: 'shapes', title: 'Hình dạng' },
          { slug: 'typography', title: 'Kiểu chữ' },
        ],
      },
      {
        key: 'ux',
        title: 'Khung và hướng dẫn UX',
        pages: [
          { slug: 'content-design', title: 'Thiết kế nội dung' },
          { slug: 'design-tokens', title: 'Design token' },
          { slug: 'handoffs', title: 'Bàn giao' },
          { slug: 'onboarding', title: 'Làm quen' },
          { slug: 'wait-ux', title: 'Trải nghiệm chờ' },
        ],
      },
      { key: 'web-tokens', title: 'Token cho web', pages: [{ slug: 'color-tokens', title: 'Token màu' }] },
      { key: 'components', title: 'Thành phần', pages: [] },
    ],
  },
  {
    key: 'developers',
    title: 'Nhà phát triển',
    icon: CodeIcon,
    sections: [
      {
        key: 'get-started',
        title: 'Bắt đầu',
        pages: [
          { slug: 'overview', title: 'Tổng quan' },
          { slug: 'authentication', title: 'Xác thực' },
          { slug: 'making-requests', title: 'Gửi yêu cầu' },
        ],
      },
      {
        key: 'api',
        title: 'API',
        pages: [
          { slug: 'errors', title: 'Lỗi' },
          { slug: 'rate-limits', title: 'Giới hạn tần suất' },
          { slug: 'realtime-orders', title: 'Đơn hàng thời gian thực' },
        ],
      },
      { key: 'reference', title: 'Tra cứu', pages: [{ slug: 'api-reference', title: 'Tài liệu API' }] },
    ],
  },
]

export const COMPONENTS_PATH = `${RESOURCES_PATH}/design/components`
export const pagePath = (tab: TabKey, section: string, slug: string) => `${RESOURCES_PATH}/${tab}/${section}/${slug}`
export const componentPath = (slug: string) => `${COMPONENTS_PATH}/${slug}`
export const tabOf = (key: TabKey) => TABS.find((x) => x.key === key)!
export const sectionOf = (tab: TabKey, key: string) => tabOf(tab).sections.find((s) => s.key === key)

/** The first page of a tab, where the tab leads. */
export const tabPath = (key: TabKey) => {
  const first = tabOf(key).sections[0]
  return pagePath(key, first.key, first.pages[0].slug)
}

/** A page's name, as the menu shows it. */
export const pageTitle = (tab: TabKey, section: string, slug: string) => sectionOf(tab, section)?.pages.find((p) => p.slug === slug)?.title ?? slug
