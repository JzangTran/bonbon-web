import { confirmDialog } from '@/shared/ui/confirm'
import { intlLocale, t } from '@/shared/i18n'
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { useMenuMutation, type Menu, type MenuItem, type MenuSection, type OptionGroups } from '@/entities/menu'
import { api } from '@/shared/api'
import { formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { useSession } from '@/entities/session'
import { useDishTrends } from '@/entities/statistics'
import { Sparkline, TrendChange } from '@/shared/ui/sparkline'
import { DishSheet } from './dish-sheet'

type Editing = { item: MenuItem | null; sectionId: string }

/** Portions sold of each dish, week by week; null while unknown or when the member may not see the shop's numbers. */
type Trends = { weeks: number; byDish: Map<string, number[]> } | null

/** Moves {@code id} one place in {@code ids}; null when it cannot move that way. */
function moved(ids: string[], id: string, by: -1 | 1): string[] | null {
  const from = ids.indexOf(id)
  const to = from + by
  if (from < 0 || to < 0 || to >= ids.length) return null
  const next = ids.slice()
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** The dishes by section. `quick` (selling focus) leaves only the sold-out switch of each dish: no adding, editing or moving. */
export function MenuTab({ menu, groups, startNewDish = false, quick = false }: { menu: Menu; groups: OptionGroups; startNewDish?: boolean; quick?: boolean }) {
  const sections = menu.sections ?? []
  const firstSection = sections[0]?.id
  const [editing, setEditing] = useState<Editing | null>(() => (startNewDish && firstSection ? { item: null, sectionId: firstSection } : null))
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const { session } = useSession()
  const trends = useDishTrends(!!session?.permissions.has('stats:read')).data ?? null

  const createSection = useMenuMutation(
    (sectionName: string) => api.POST('/api/merchant/menu-sections', { body: { name: sectionName } }),
    t('Đã thêm mục thực đơn. Thêm món vào mục để nó hiện với khách.'),
  )
  const reorderSections = useMenuMutation(
    (ids: string[]) => api.PUT('/api/merchant/menu-sections/order', { body: { ids } }),
  )

  return (
    <div className="flex flex-col gap-6">
      {sections.length === 0 && !adding && !quick ? (
        <Card className="items-start gap-3 p-6">
          <p className="font-medium">{t('Thực đơn đang trống')}</p>
          <p className="text-body-sm text-muted-foreground">{t('Bắt đầu bằng một mục như “Cơm”, “Nước uống”, rồi thêm món vào đó.')}</p>
          <Button onClick={() => setAdding(true)}>
            <PlusIcon />{t(' Thêm mục thực đơn')}
          </Button>
        </Card>
      ) : null}

      {sections.map((section, index) => (
        <SectionCard
          key={section.id}
          section={section}
          quick={quick}
          trends={trends}
          canUp={index > 0}
          canDown={index < sections.length - 1}
          onMove={(by) => {
            const ids = moved(sections.map((s) => s.id!), section.id!, by)
            if (ids) reorderSections.mutate(ids)
          }}
          onAdd={() => setEditing({ item: null, sectionId: section.id! })}
          onEdit={(item) => setEditing({ item, sectionId: section.id! })}
        />
      ))}

      {!quick && (sections.length > 0 || adding) ? (
        adding ? (
          <form
            className="flex max-w-md items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              createSection.mutate(name.trim(), {
                onSuccess: () => {
                  setName('')
                  setAdding(false)
                },
              })
            }}
          >
            <Input autoFocus required maxLength={60} placeholder={t('Tên mục, ví dụ Cơm')} value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" disabled={createSection.isPending}>
              {t('Thêm')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              {t('Huỷ')}
            </Button>
          </form>
        ) : (
          <div>
            <Button variant="outline" onClick={() => setAdding(true)}>
              <PlusIcon />{t(' Thêm mục thực đơn')}
            </Button>
          </div>
        )
      ) : null}

      {editing ? (
        <DishSheet
          key={editing.item?.id ?? `new:${editing.sectionId}`}
          menu={menu}
          groups={groups}
          item={editing.item}
          sectionId={editing.sectionId}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  )
}

function SectionCard({
  section,
  quick,
  trends,
  canUp,
  canDown,
  onMove,
  onAdd,
  onEdit,
}: {
  section: MenuSection
  quick: boolean
  trends: Trends
  canUp: boolean
  canDown: boolean
  onMove: (by: -1 | 1) => void
  onAdd: () => void
  onEdit: (item: MenuItem) => void
}) {
  const items = section.items ?? []
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(section.name ?? '')
  const rename = useMenuMutation(
    (value: string) => api.PATCH('/api/merchant/menu-sections/{id}', { params: { path: { id: section.id! } }, body: { name: value } }),
    t('Đã đổi tên mục. Khách thấy tên mới trên thực đơn ngay.'),
  )
  const remove = useMenuMutation(
    () => api.DELETE('/api/merchant/menu-sections/{id}', { params: { path: { id: section.id! } } }),
    t('Đã xoá mục thực đơn. Mục không còn hiện với khách.'),
  )
  const reorderItems = useMenuMutation((ids: string[]) =>
    api.PUT('/api/merchant/menu-sections/{id}/items/order', { params: { path: { id: section.id! } }, body: { ids } }),
  )

  return (
    <Card className="gap-0 p-0">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        {renaming ? (
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              rename.mutate(name.trim(), { onSuccess: () => setRenaming(false) })
            }}
          >
            <Input autoFocus required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
            <Button type="submit" size="icon-sm" aria-label={t('Lưu tên mục')} disabled={rename.isPending}>
              <CheckIcon />
            </Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={t('Huỷ')} onClick={() => setRenaming(false)}>
              <XIcon />
            </Button>
          </form>
        ) : (
          <>
            <h2 className="text-title-3">{section.name}</h2>
            <span className="text-body-sm text-muted-foreground">{items.length}{t(' món')}</span>
            {!quick ? (
              <Button variant="ghost" size="icon-sm" aria-label={t('Đổi tên mục')} onClick={() => setRenaming(true)}>
                <PencilIcon />
              </Button>
            ) : null}
          </>
        )}
        <div className={cn('ml-auto flex items-center gap-1', quick && 'hidden')}>
          <Button variant="ghost" size="icon-sm" aria-label={t('Chuyển mục lên')} disabled={!canUp} onClick={() => onMove(-1)}>
            <ArrowUpIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={t('Chuyển mục xuống')} disabled={!canDown} onClick={() => onMove(1)}>
            <ArrowDownIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('Xoá mục')}
            disabled={remove.isPending}
            onClick={async () => {
              if (await confirmDialog(t('Xoá mục “{v0}”? Mục còn món thì không xoá được.', { v0: section.name }))) remove.mutate(undefined)
            }}
          >
            <Trash2Icon />
          </Button>
          <Button size="sm" onClick={onAdd}>
            <PlusIcon />{t(' Thêm món')}
          </Button>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-body-sm text-muted-foreground">{t('Chưa có món nào trong mục này.')}</p>
      ) : (
        <ul className="divide-y">
          {items.map((item, index) => (
            <DishRow
              key={item.id}
              item={item}
              quick={quick}
              trends={trends}
              canUp={index > 0}
              canDown={index < items.length - 1}
              onMove={(by) => {
                const ids = moved(items.map((i) => i.id!), item.id!, by)
                if (ids) reorderItems.mutate(ids)
              }}
              onEdit={() => onEdit(item)}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(intlLocale, { hour: '2-digit', minute: '2-digit' })

function DishRow({
  item,
  quick,
  trends,
  canUp,
  canDown,
  onMove,
  onEdit,
}: {
  item: MenuItem
  quick: boolean
  trends: Trends
  canUp: boolean
  canDown: boolean
  onMove: (by: -1 | 1) => void
  onEdit: () => void
}) {
  const toggle = useMenuMutation(({ status, until }: { status: 'AVAILABLE' | 'SOLD_OUT'; until?: 'TODAY' }) =>
    api.PATCH('/api/merchant/menu-items/{id}/status', { params: { path: { id: item.id! } }, body: { status, until } }),
  )
  const remove = useMenuMutation(
    () => api.DELETE('/api/merchant/menu-items/{id}', { params: { path: { id: item.id! } } }),
    t('Đã xoá món. Món không còn trên thực đơn; đơn cũ có món này vẫn giữ nguyên.'),
  )
  const switchedOff = item.status === 'SOLD_OUT'
  const outOfStock = item.stockQuantity === 0
  // soldOut also covers a required option group that has no available option left.
  const blockedByOptions = Boolean(item.soldOut) && !switchedOff && !outOfStock

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      {item.photoUrl ? (
        <img src={item.photoUrl} alt="" className="size-14 shrink-0 object-cover" />
      ) : (
        <div className="size-14 shrink-0 bg-muted" aria-hidden />
      )}
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('font-medium', item.soldOut && 'text-muted-foreground')}>{item.name}</span>
          {outOfStock ? <Badge variant="secondary">{t('Hết tồn kho')}</Badge> : null}
          {blockedByOptions ? <Badge className="bg-warning-subtle text-warning-fg">{t('Thiếu lựa chọn bắt buộc')}</Badge> : null}
        </div>
        {item.description ? <p className="line-clamp-1 text-body-sm text-muted-foreground">{item.description}</p> : null}
        {item.stockQuantity !== undefined && item.stockQuantity !== null && !outOfStock ? (
          <p className="text-caption text-muted-foreground">{t('Còn ')}{item.stockQuantity}{t(' phần')}</p>
        ) : null}
      </div>
      {trends ? <DishTrend weeks={trends.weeks} values={trends.byDish.get(item.id!)} /> : null}
      <span className="w-28 text-right font-medium tabular-nums">{formatVnd(item.price)}</span>
      {switchedOff ? (
        <Button variant="secondary" size="sm" aria-pressed={false} disabled={toggle.isPending} onClick={() => toggle.mutate({ status: 'AVAILABLE' })}
          title={t('Bấm để bán lại')}>
          {item.soldOutUntil ? t('Hết đến {v0}', { v0: formatTime(item.soldOutUntil) }) : t('Đang hết món')}
        </Button>
      ) : (
        // "hết hôm nay" comes back by itself the next morning (Uber Eats, GrabMerchant); "hết hẳn" waits for the seller
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" aria-pressed disabled={toggle.isPending}>
              {t('Đang bán')}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => toggle.mutate({ status: 'SOLD_OUT', until: 'TODAY' })}>
              <span className="flex flex-col">
                <span>{t('Hết hôm nay')}</span>
                <span className="text-caption text-muted-foreground">{t('Tự bán lại lúc 4 giờ sáng mai')}</span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => toggle.mutate({ status: 'SOLD_OUT' })}>
              <span className="flex flex-col">
                <span>{t('Hết đến khi bật lại')}</span>
                <span className="text-caption text-muted-foreground">{t('Món nghỉ dài, ví dụ hết mùa')}</span>
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <div className={cn('flex items-center gap-1', quick && 'hidden')}>
        <Button variant="ghost" size="icon-sm" aria-label={t('Chuyển món lên')} disabled={!canUp} onClick={() => onMove(-1)}>
          <ArrowUpIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t('Chuyển món xuống')} disabled={!canDown} onClick={() => onMove(1)}>
          <ArrowDownIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t('Sửa {v0}', { v0: item.name })} onClick={onEdit}>
          <PencilIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t('Xoá {v0}', { v0: item.name })}
          disabled={remove.isPending}
          onClick={async () => {
            if (await confirmDialog(t('Xoá món “{v0}”? Đơn cũ vẫn giữ nguyên thông tin món.', { v0: item.name }))) remove.mutate(undefined)
          }}
        >
          <Trash2Icon />
        </Button>
      </div>
    </li>
  )
}

/** The dish's portions sold week by week as a small line, with the last four weeks against the four before; a dash if none sold. */
function DishTrend({ weeks, values }: { weeks: number; values: number[] | undefined }) {
  const series = values ?? Array<number>(weeks).fill(0)
  const total = series.reduce((a, b) => a + b, 0)
  return (
    <div className="flex w-40 shrink-0 items-center justify-end gap-2 text-caption" title={t('Số phần bán mỗi tuần, {v0} tuần gần nhất', { v0: weeks })}>
      {total > 0 ? (
        <>
          <Sparkline values={series} label={t('{v0} phần trong {v1} tuần: {v2}', { v0: total, v1: weeks, v2: series.join(', ') })} />
          <span className="w-12 text-right"><TrendChange values={series} /></span>
        </>
      ) : (
        <span className="text-text-tertiary">{t('Chưa bán')}</span>
      )}
    </div>
  )
}
