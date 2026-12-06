import { useState } from 'react'
import { MinusIcon, PlusIcon } from 'lucide-react'
import { MAX_LINE_QUANTITY, type CartLine } from '@/entities/cart'
import type { ShopDish } from '@/entities/storefront'
import { t } from '@/shared/i18n'
import { formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'

type Group = NonNullable<ShopDish['optionGroups']>[number]

/** The options a customer starts with: the shop's defaults, as far as each group's maximum allows. */
function initialSelection(dish: ShopDish): string[] {
  const picked: string[] = []
  for (const group of dish.optionGroups ?? []) {
    const defaults = (group.options ?? []).filter((o) => o.defaultChoice && o.available).slice(0, group.max ?? 1)
    picked.push(...defaults.map((o) => o.id!))
  }
  return picked
}

function rule(group: Group) {
  const range = group.min === group.max ? `${group.max}` : `${group.min}–${group.max}`
  return group.min === 0 ? t('Tuỳ chọn, chọn {v0}', { v0: range }) : t('Bắt buộc, chọn {v0}', { v0: range })
}

/**
 * A dish with its option groups: the customer picks within each group's min and max, sets a quantity and a note, and adds it to the
 * cart. The server checks everything again when the order is placed.
 */
export function DishDialog({ dish, canOrder, why, onAdd, onClose }: { dish: ShopDish | null; canOrder: boolean; why?: string; onAdd: (line: Omit<CartLine, 'key'>) => void; onClose: () => void }) {
  return (
    <Dialog open={dish !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">{dish ? <DishForm key={dish.id} dish={dish} canOrder={canOrder && !dish.soldOut} why={dish.soldOut ? t('Món này đang hết.') : why} onAdd={onAdd} /> : null}</DialogContent>
    </Dialog>
  )
}

function DishForm({ dish, canOrder, why, onAdd }: { dish: ShopDish; canOrder: boolean; why?: string; onAdd: (line: Omit<CartLine, 'key'>) => void }) {
  const [selected, setSelected] = useState<string[]>(() => initialSelection(dish))
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const groups = dish.optionGroups ?? []
  const chosen = groups.flatMap((g) => (g.options ?? []).filter((o) => selected.includes(o.id!)).map((o) => ({ group: g, option: o })))
  const unit = (dish.price ?? 0) + chosen.reduce((sum, c) => sum + (c.option.priceDelta ?? 0), 0)
  const problem = groups.find((g) => {
    const count = (g.options ?? []).filter((o) => selected.includes(o.id!)).length
    return count < (g.min ?? 0) || count > (g.max ?? 1)
  })

  const toggle = (group: Group, optionId: string) =>
    setSelected((current) => {
      if (current.includes(optionId)) return current.filter((id) => id !== optionId)
      const inGroup = (group.options ?? []).map((o) => o.id!)
      if ((group.max ?? 1) === 1) return [...current.filter((id) => !inGroup.includes(id)), optionId]
      const count = current.filter((id) => inGroup.includes(id)).length
      return count >= (group.max ?? 1) ? current : [...current, optionId]
    })

  return (
    <div className="flex flex-col gap-4">
      {dish.photoUrl ? <img src={dish.photoUrl} alt="" className="-mx-6 -mt-6 aspect-[16/9] w-[calc(100%+3rem)] max-w-none object-cover" /> : null}
      <DialogHeader>
        <DialogTitle>{dish.name}</DialogTitle>
        {dish.description ? <DialogDescription>{dish.description}</DialogDescription> : <DialogDescription className="sr-only">{dish.name}</DialogDescription>}
      </DialogHeader>
      {groups.map((group) => (
        <fieldset key={group.id} className="flex flex-col">
          <legend className="mb-1 text-ui font-semibold">
            {group.name} <span className="font-normal text-text-tertiary">{rule(group)}</span>
          </legend>
          {(group.options ?? []).map((option) => {
            const on = selected.includes(option.id!)
            const single = group.max === 1
            return (
              <label
                key={option.id}
                className={cn('flex min-h-11 items-center gap-3 border-t border-grey-100 text-ui', option.available && canOrder ? 'cursor-pointer' : 'cursor-not-allowed text-text-tertiary')}
              >
                <input
                  type={single ? 'radio' : 'checkbox'}
                  name={group.id}
                  checked={on}
                  disabled={!option.available || !canOrder}
                  onChange={() => toggle(group, option.id!)}
                  className="size-4 accent-(--bb-text-primary)"
                />
                <span className="flex-1">
                  {option.name}
                  {option.available ? '' : t(' · hết')}
                </span>
                <span className="text-text-tertiary tabular-nums">{option.priceDelta ? `+${formatVnd(option.priceDelta)}` : ''}</span>
              </label>
            )
          })}
        </fieldset>
      ))}
      {canOrder ? (
        <>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t('Ghi chú cho quán, ví dụ: ít cay')} aria-label={t('Ghi chú cho quán')} />
          {problem ? <p className="text-body-sm text-destructive">{t('Nhóm “{v0}”: {v1}.', { v0: problem.name, v1: rule(problem).toLowerCase() })}</p> : null}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-md border border-grey-200">
              <Button variant="ghost" size="icon" aria-label={t('Giảm số lượng')} disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
                <MinusIcon />
              </Button>
              <span className="w-8 text-center text-body tabular-nums">{quantity}</span>
              <Button variant="ghost" size="icon" aria-label={t('Tăng số lượng')} disabled={quantity >= MAX_LINE_QUANTITY} onClick={() => setQuantity((q) => q + 1)}>
                <PlusIcon />
              </Button>
            </div>
            <Button
              size="lg"
              className="flex-1"
              disabled={Boolean(problem)}
              onClick={() =>
                onAdd({
                  menuItemId: dish.id!,
                  name: dish.name ?? '',
                  basePrice: dish.price ?? 0,
                  quantity,
                  note: note.trim() || undefined,
                  options: chosen.map((c) => ({ id: c.option.id!, group: c.group.name ?? '', name: c.option.name ?? '', priceDelta: c.option.priceDelta ?? 0 })),
                })
              }
            >
              {t('Thêm vào giỏ · {v0}', { v0: formatVnd(unit * quantity) })}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-body-sm text-muted-foreground">{why ?? t('Chưa đặt được món này lúc này.')}</p>
      )}
    </div>
  )
}
