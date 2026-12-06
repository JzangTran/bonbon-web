import { Fragment, useState } from 'react'
import { useCommissionHistory, useCommissionRates, useSetCommissionRate, type CategoryCommissionRate } from '@/entities/settlement'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { PageTabs } from '@/shared/ui/workspace-slots'
import { intlLocale, t } from '@/shared/i18n'

const percent = (rate: number | undefined | null) => (rate === undefined || rate === null ? '—' : `${rate.toLocaleString(intlLocale)}%`)

type Target = { categoryId: string | null; name: string; current: number | null }

/** The commission the platform charges: a default, a rate on any category that its children inherit, and the history. */
export function AdminCommissionPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('commission:write')
  const rates = useCommissionRates(allowed)
  const paging = usePaging()
  const history = useCommissionHistory(paging.page, allowed, paging.size)
  const save = useSetCommissionRate()
  const [target, setTarget] = useState<Target | null>(null)
  const [text, setText] = useState('')
  const data = rates.data
  const [tab, setTab] = useState<'rates' | 'history'>('rates')

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền đặt tỷ lệ hoa hồng.')}</p>

  const open = (next: Target) => {
    setTarget(next)
    setText(next.current === null ? '' : String(next.current).replace('.', ','))
  }
  const parsed = Number(text.trim().replace(',', '.'))
  const valid = text.trim() !== '' && Number.isFinite(parsed) && parsed >= 0 && parsed <= (data?.maxRate ?? 30) && /^\d{1,2}([.,]\d{1,2})?$/.test(text.trim())
  const net = data?.vatPercent !== undefined && valid ? parsed / (1 + (data.vatPercent ?? 0) / 100) : null

  /** Editing a rate right where it is shown, instead of in a dialog. */
  const editor = target ? (
    <form
      className="flex flex-col gap-3 bg-grey-50 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) save.mutate({ categoryId: target.categoryId, rate: parsed }, { onSuccess: () => setTarget(null) })
      }}
    >
      <p className="text-body-sm text-muted-foreground">
        {target.categoryId ? t('Các ngành con chưa có tỷ lệ riêng sẽ dùng tỷ lệ này.') : t('Dùng cho mọi ngành không có tỷ lệ riêng và không có ngành cha nào có.')}
      </p>
      <div className="flex max-w-xs flex-col gap-2">
        <Label htmlFor="rate">
          {target.name}{t(': tỷ lệ phần trăm từ 0 đến ')}{data?.maxRate ?? 30}
        </Label>
        <Input id="rate" autoFocus inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} placeholder="10" />
        {net !== null ? <p className="text-caption text-muted-foreground">{t('Phần ròng ')}{percent(Math.round(net * 100) / 100)}{t(', còn lại là VAT.')}</p> : null}
      </div>
      {save.isError ? <FormError message={problemMessage(save.error)} /> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid || save.isPending}>
          {t('Lưu')}
        </Button>
        <Button type="button" variant="outline" onClick={() => setTarget(null)}>
          {t('Huỷ')}
        </Button>
      </div>
    </form>
  ) : null

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <PageTabs
        label={t('Hoa hồng')}
        tabs={[
          { id: 'rates', label: t('Tỷ lệ theo ngành') },
          { id: 'history', label: t('Lịch sử thay đổi') },
        ]}
        value={tab}
        onValueChange={(id) => setTab(id as 'rates' | 'history')}
      />
      <div>
        <h1 className="text-title-1">{t('Hoa hồng')}</h1>
        <p className="text-body-sm text-muted-foreground">
          {t('Tỷ lệ đã gồm VAT ')}{data?.vatPercent ?? 8}{t('%. Tỷ lệ mới chỉ áp dụng cho đơn đặt sau khi lưu; đơn đã đặt giữ tỷ lệ cũ.')}
        </p>
      </div>
      {rates.isError ? <FormError message={problemMessage(rates.error)} /> : null}
      {rates.isPending ? <Skeleton className="h-32" /> : null}

      {data ? (
        <>
          {tab === 'rates' ? (
            <div className="flex flex-col gap-6">
          <Card className="flex-row flex-wrap items-center justify-between gap-4 bg-beige-50 p-5">
            <div>
              <p className="text-body-sm text-muted-foreground">{t('Tỷ lệ mặc định cho ngành không có tỷ lệ riêng')}</p>
              <p className="text-title-1 tabular-nums">{percent(data.defaultRate)}</p>
              <p className="text-caption text-muted-foreground">
                {t('Phần ròng ')}{percent(Math.round(((data.defaultRate ?? 0) / (1 + (data.vatPercent ?? 0) / 100)) * 100) / 100)} + VAT
              </p>
            </div>
            {target?.categoryId === null ? null : (
              <Button onClick={() => open({ categoryId: null, name: t('Tỷ lệ mặc định'), current: data.defaultRate ?? null })}>{t('Đổi tỷ lệ mặc định')}</Button>
            )}
            {target?.categoryId === null ? <div className="-mx-4 -mb-4 basis-full overflow-hidden rounded-b-xl">{editor}</div> : null}
          </Card>

          <Card className="gap-0 overflow-hidden p-0">
            <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_8rem_auto] gap-3 border-b bg-muted px-4 py-2 text-caption font-medium text-muted-foreground">
              <span>{t('Ngành')}</span>
              <span className="text-right">{t('Riêng')}</span>
              <span className="text-right">{t('Đang áp dụng')}</span>
              <span className="w-40" />
            </div>
            <ul>
              {(data.categories ?? []).map((category) => (
                <Fragment key={category.id}>
                  <CategoryRow
                    category={category}
                    busy={save.isPending}
                    onEdit={() => open({ categoryId: category.id ?? null, name: category.name ?? '', current: category.ownRate ?? category.effectiveRate ?? null })}
                    onClear={() => save.mutate({ categoryId: category.id ?? null, rate: null })}
                  />
                  {target && target.categoryId === category.id ? <li className="border-b last:border-b-0">{editor}</li> : null}
                </Fragment>
              ))}
            </ul>
          </Card>

            </div>
          ) : (
          <section className="flex flex-col gap-2">
                        {history.isError ? <FormError message={problemMessage(history.error)} /> : null}
            {history.data && (history.data.items ?? []).length === 0 ? <p className="text-body-sm text-muted-foreground">{t('Chưa có thay đổi nào.')}</p> : null}
            <ul className="flex flex-col divide-y rounded-sm border bg-card">
              {(history.data?.items ?? []).map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-body-sm">
                  <span>
                    <b>{row.scope === 'DEFAULT' ? t('Mặc định') : row.categoryName}</b>:{' '}
                    {row.previousRate === undefined ? t('chưa có') : percent(row.previousRate)} → {row.rate === undefined ? t('kế thừa') : percent(row.rate)}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {formatDateTime(row.effectiveFrom)} · {row.actedByType === 'SYSTEM' ? t('hệ thống') : t('quản trị viên')}
                  </span>
                </li>
              ))}
            </ul>
            <Pagination paging={paging} total={history.data?.total ?? 0} />
          </section>
          )}
        </>
      ) : null}

    </div>
  )
}

function CategoryRow({ category, busy, onEdit, onClear }: { category: CategoryCommissionRate; busy: boolean; onEdit: () => void; onClear: () => void }) {
  const level = category.level ?? 1
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_5.5rem_8rem_auto] items-center gap-3 border-b px-4 py-2 text-body-sm last:border-b-0">
      <span className="min-w-0 truncate" style={{ paddingLeft: `${(level - 1) * 1.25}rem` }}>
        {category.name}
        {category.active === false ? <Badge variant="outline" className="ml-2">{t('Ẩn')}</Badge> : null}
      </span>
      <span className="text-right tabular-nums">{category.ownRate !== undefined ? percent(category.ownRate) : '—'}</span>
      <span className="text-right tabular-nums">
        {percent(category.effectiveRate)}
        <span className="block text-caption text-muted-foreground">
          {category.source === 'OWN' ? t('riêng') : category.source === 'ANCESTOR' ? t('từ {v0}', { v0: category.sourceName }) : t('mặc định')}
        </span>
      </span>
      <span className="flex w-40 justify-end gap-1">
        <Button size="sm" variant="outline" onClick={onEdit}>
          {t('Sửa')}
        </Button>
        {category.ownRate !== undefined ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={onClear}>
            {t('Kế thừa')}
          </Button>
        ) : null}
      </span>
    </li>
  )
}
