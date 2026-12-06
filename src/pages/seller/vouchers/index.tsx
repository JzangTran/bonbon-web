import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { useFeedback } from '@/shared/ui/feedback'
import { api, problemMessage, type components } from '@/shared/api'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { FormError } from '@/widgets/auth-shell'

type Voucher = components['schemas']['ShopVoucher']

const KEY = ['merchant', 'vouchers']

/** The local time of a date field, in the form the browser's datetime-local input uses. */
function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

const whole = (value: string) => {
  const n = Number(value.trim())
  return value.trim() !== '' && Number.isInteger(n) && n >= 0 ? n : undefined
}

function describe(v: Voucher) {
  const amount = v.discountType === 'PERCENT' ? `${v.discountValue}%` : formatVnd(v.discountValue)
  return v.maxDiscount ? t('Giảm {v0}, tối đa {v1}', { v0: amount, v1: formatVnd(v.maxDiscount) }) : t('Giảm {v0}', { v0: amount })
}

/** The shop's vouchers (manage-vouchers.md). The shop funds them; a voucher already used is switched off, never deleted. */
export function SellerVouchersPage() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const [adding, setAdding] = useState(false)
  const [now] = useState(() => Date.now())
  const [view, setView] = useState('all')
  const list = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/vouchers')
      if (error || !data) throw error
      return data
    },
  })
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'ACTIVE' | 'DISABLED' }) => {
      const { error } = await api.PATCH('/api/merchant/vouchers/{id}/status', { params: { path: { id } }, body: { status } })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
    onError: (e) => feedback.error(e),
  })

  const all = list.data ?? []
  const state = (v: Voucher) => (v.status !== 'ACTIVE' ? 'off' : new Date(v.validTo!).getTime() < now ? 'ended' : new Date(v.validFrom!).getTime() > now ? 'scheduled' : 'live')
  const shown = view === 'all' ? all : all.filter((v) => state(v) === view)
  const count = (k: string) => all.filter((v) => state(v) === k).length
  return (
    <ListPage>
      <ListHeader
        title={t('Voucher của quán')}
        count={all.length}
        hint={t('Quán chịu khoản giảm; hoa hồng tính trên tiền món sau giảm.')}
        actions={
          <Button size="sm" onClick={() => setAdding(true)}>
            <PlusIcon />
            {t('Tạo voucher')}
          </Button>
        }
      />
      {adding ? <VoucherForm onDone={() => setAdding(false)} /> : null}
      <ListToolbar
        views={[
          { id: 'all', label: t('Tất cả'), count: all.length },
          { id: 'live', label: t('Đang chạy'), count: count('live') },
          { id: 'scheduled', label: t('Sắp chạy'), count: count('scheduled') },
          { id: 'ended', label: t('Hết hạn'), count: count('ended') },
          { id: 'off', label: t('Đã tắt'), count: count('off') },
        ]}
        view={view}
        onView={setView}
      />
      <FormError message={list.isError ? problemMessage(list.error) : null} />
      <DenseTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Mã')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Mức giảm')}</TableHead>
              <TableHead className="text-right">{t('Đơn tối thiểu')}</TableHead>
              <TableHead className="text-right">{t('Đã dùng')}</TableHead>
              <TableHead className="text-right">{t('Mỗi khách')}</TableHead>
              <TableHead>{t('Thời gian áp dụng')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={list.isPending} empty={!!list.data && shown.length === 0} cols={8} emptyText={all.length ? t('Không có voucher nào ở mục này.') : t('Quán chưa có voucher nào.')} />
            {shown.map((v) => {
              const on = v.status === 'ACTIVE'
              const st = STATE[state(v)]
              return (
                <TableRow key={v.id}>
                  <TableCell className="font-mono font-semibold text-ink">{v.code}</TableCell>
                  <TableCell>
                    <StatusPill className={st.className}>{st.label}</StatusPill>
                  </TableCell>
                  <TableCell>{describe(v)}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{v.minOrderValue ? formatVnd(v.minOrderValue) : '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {v.usedCount}
                    {v.usageLimit ? <span className="text-muted-foreground">/{v.usageLimit}</span> : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{v.maxPerCustomer ?? '—'}</TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {formatDateTime(v.validFrom)} – {formatDateTime(v.validTo)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="xs" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: v.id!, status: on ? 'DISABLED' : 'ACTIVE' })}>
                      {on ? t('Tắt') : t('Bật lại')}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}

const STATE: Record<string, { label: string; className: string }> = {
  live: { label: t('Đang chạy'), className: 'bg-success-subtle text-success-fg' },
  scheduled: { label: t('Sắp chạy'), className: 'bg-info-subtle text-info-fg' },
  ended: { label: t('Hết hạn'), className: 'bg-grey-100 text-muted-foreground' },
  off: { label: t('Đã tắt'), className: 'bg-grey-100 text-muted-foreground' },
}

function VoucherForm({ onDone }: { onDone: () => void }) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const [code, setCode] = useState('')
  const [type, setType] = useState<'PERCENT' | 'FIXED'>('PERCENT')
  const [value, setValue] = useState('')
  const [maxDiscount, setMaxDiscount] = useState('')
  const [minOrder, setMinOrder] = useState('')
  const [from, setFrom] = useState(() => toLocalInput(new Date()))
  const [to, setTo] = useState(() => toLocalInput(new Date(Date.now() + 7 * 24 * 3600_000)))
  const [limit, setLimit] = useState('')
  const [perCustomer, setPerCustomer] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await api.POST('/api/merchant/vouchers', {
        body: {
          code: code.trim(),
          discountType: type,
          discountValue: whole(value) ?? 0,
          validFrom: new Date(from).toISOString(),
          validTo: new Date(to).toISOString(),
          ...(type === 'PERCENT' && whole(maxDiscount) ? { maxDiscount: whole(maxDiscount) } : {}),
          ...(whole(minOrder) ? { minOrderValue: whole(minOrder) } : {}),
          ...(whole(limit) ? { usageLimit: whole(limit) } : {}),
          ...(whole(perCustomer) ? { maxPerCustomer: whole(perCustomer) } : {}),
        },
      })
      if (error) throw error
    },
    onSuccess: async () => {
      feedback.success(t('Đã tạo voucher. Khách thấy voucher trên trang quán trong thời gian áp dụng; theo dõi lượt dùng ở danh sách bên dưới.'))
      await queryClient.invalidateQueries({ queryKey: KEY })
      onDone()
    },
    onError: (e) => setProblem(problemMessage(e)),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setProblem(null)
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(code.trim())) return setProblem(t('Mã gồm 3 đến 20 chữ, số, gạch ngang hoặc gạch dưới.'))
    const amount = whole(value)
    if (!amount) return setProblem(t('Mức giảm phải là số nguyên lớn hơn 0.'))
    if (type === 'PERCENT' && amount > 100) return setProblem(t('Mức giảm phần trăm tối đa là 100%.'))
    if (amount > 10_000_000 || (whole(maxDiscount) ?? 0) > 10_000_000 || (whole(minOrder) ?? 0) > 10_000_000) return setProblem(t('Số tiền tối đa là 10.000.000 ₫.'))
    if ((whole(perCustomer) ?? 0) > 1000) return setProblem(t('Mỗi khách dùng tối đa 1.000 lượt.'))
    if (whole(limit) !== undefined && whole(perCustomer) !== undefined && (whole(perCustomer) ?? 0) > (whole(limit) ?? 0)) return setProblem(t('Lượt mỗi khách không được lớn hơn tổng lượt dùng.'))
    if (new Date(to) <= new Date(from)) return setProblem(t('Ngày kết thúc phải sau ngày bắt đầu.'))
    save.mutate()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Tạo voucher')}</CardTitle>
        <CardDescription>{t('Sau khi tạo, mã không đổi được. Muốn ngừng, hãy tắt voucher.')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field id="voucher-code" label={t('Mã voucher')}>
            <Input id="voucher-code" maxLength={20} autoComplete="off" spellCheck={false} placeholder="SALE20" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} />
          </Field>
          <Field id="voucher-type" label={t('Loại giảm')}>
            <select
              id="voucher-type"
              className="h-9 rounded-md border bg-background px-3 text-body-sm"
              value={type}
              onChange={(e) => setType(e.target.value as 'PERCENT' | 'FIXED')}
            >
              <option value="PERCENT">{t('Phần trăm')}</option>
              <option value="FIXED">{t('Số tiền (₫)')}</option>
            </select>
          </Field>
          <Field id="voucher-value" label={type === 'PERCENT' ? t('Mức giảm theo phần trăm') : t('Mức giảm theo số tiền')}>
            <Input id="voucher-value" inputMode="numeric" maxLength={type === 'PERCENT' ? 3 : 8} value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
          </Field>
          {type === 'PERCENT' ? (
            <Field id="voucher-max" label={t('Giảm tối đa, không bắt buộc')}>
              <Input id="voucher-max" inputMode="numeric" maxLength={8} value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value.replace(/\D/g, ''))} />
            </Field>
          ) : null}
          <Field id="voucher-min" label={t('Đơn tối thiểu, không bắt buộc')}>
            <Input id="voucher-min" inputMode="numeric" maxLength={8} value={minOrder} onChange={(e) => setMinOrder(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field id="voucher-from" label={t('Bắt đầu')}>
            <Input id="voucher-from" type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field id="voucher-to" label={t('Kết thúc')}>
            <Input id="voucher-to" type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field id="voucher-limit" label={t('Tổng lượt dùng, bỏ trống là không giới hạn')}>
            <Input id="voucher-limit" inputMode="numeric" maxLength={8} value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field id="voucher-per-customer" label={t('Lượt mỗi khách, bỏ trống là không giới hạn')}>
            <Input id="voucher-per-customer" inputMode="numeric" maxLength={4} value={perCustomer} onChange={(e) => setPerCustomer(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <div className="flex flex-col gap-3 sm:col-span-2">
            <FormError message={problem} />
            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending}>
                {t('Tạo voucher')}
              </Button>
              <Button type="button" variant="ghost" onClick={onDone}>
                {t('Huỷ')}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}
