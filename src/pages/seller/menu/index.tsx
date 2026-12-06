import { TriangleAlertIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useMyOpenCaseCount } from '@/entities/dish-category-case'
import { useSellingFocus } from '@/features/selling-focus'
import { useMenu, useOptionGroups } from '@/entities/menu'
import { problemMessage } from '@/shared/api'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { MenuTabs } from '@/widgets/seller-tabs'
import { MenuTab } from './menu-tab'
import { OptionsTab } from './options-tab'
import { merchantPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'

/** The seller's menu (manage-menu.md, manage-menu-options.md): sections and dishes, and the option groups dishes offer. */
export function SellerMenuPage({ startNewDish = false, tab = 'dishes' }: { startNewDish?: boolean; tab?: 'dishes' | 'options' }) {
  const menu = useMenu()
  const groups = useOptionGroups()
  const openCases = useMyOpenCaseCount()
  // in selling focus the page only marks what is sold out: no editing, no category cases
  const quick = useSellingFocus()

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <MenuTabs quick={quick} />
      <div>
        <h1 className="text-title-1">{quick ? t('Còn/hết món') : t('Thực đơn')}</h1>
        <p className="text-body-sm text-muted-foreground">
          {quick
            ? t('Bấm vào nút của món hoặc lựa chọn để báo hết hoặc bán lại. Khách thấy thay đổi ngay.')
            : t('Mục thực đơn là cách bạn nhóm món cho khách xem. Nhóm lựa chọn như cỡ ly, topping dùng lại được cho nhiều món.')}
        </p>
      </div>
      {openCases > 0 && !quick ? (
        <p className="flex flex-wrap items-center gap-2 rounded-md bg-warning-subtle px-4 py-3 text-body-sm text-warning-fg">
          <TriangleAlertIcon className="size-4 shrink-0" />
          {t('Có ')}{openCases}{t(' món bị đánh dấu sai ngành hàng.')}
          <Link to={merchantPath('/category-cases')} className="text-link font-medium">
            {t('Xem và sửa')}
          </Link>
        </p>
      ) : null}
      {menu.isPending || groups.isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : menu.isError || groups.isError ? (
        <FormError message={problemMessage(menu.error ?? groups.error)} />
      ) : tab === 'dishes' ? (
        <MenuTab menu={menu.data} groups={groups.data} startNewDish={startNewDish && !quick} quick={quick} />
      ) : (
        <OptionsTab menu={menu.data} groups={groups.data} quick={quick} />
      )}
    </div>
  )
}

/** "Thêm món ăn": the menu with the new-dish form already open on the first section. */
export function SellerAddDishPage() {
  return <SellerMenuPage startNewDish />
}

/** "Nhóm lựa chọn": the option groups dishes offer. */
export function SellerOptionGroupsPage() {
  return <SellerMenuPage tab="options" />
}
