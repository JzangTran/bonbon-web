import { useState } from 'react'
import { TARGET_LABEL, useReasonActions, useReportReasons, type ReportReason } from '@/entities/report'
import { problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { DenseTable, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Switch } from '@/shared/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { FormError } from '@/widgets/auth-shell'

const TARGETS = ['REVIEW', 'REVIEW_RESPONSE', 'MESSAGE', 'SHOP']
const CODE = /^[A-Z][A-Z0-9_]{1,39}$/

/**
 * The reasons people pick when they report a review, reply, message or shop. Switching one off hides it from new reports only; reports
 * already sent keep their reason. "Khác" is not here: it is always offered last and asks for a note.
 */
export function ReasonsPanel({ canEdit }: { canEdit: boolean }) {
  const reasons = useReportReasons(canEdit)
  const { update } = useReasonActions()
  const [editing, setEditing] = useState<ReportReason | 'new' | null>(null)
  if (!canEdit) return <p className="text-muted-foreground">{t('Cần quyền report:decide để quản lý lý do báo cáo.')}</p>
  const items = reasons.data ?? []
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <p className="text-body-sm text-muted-foreground">
          {t('Người dùng chọn một trong các lý do này khi báo cáo, theo thứ tự bên dưới; “Khác” luôn ở cuối và bắt buộc ghi chú. Tắt một lý do chỉ ẩn nó khỏi báo cáo mới, báo cáo cũ giữ nguyên.')}
        </p>
        <Button className="shrink-0" onClick={() => setEditing('new')}>
          {t('Thêm lý do')}
        </Button>
      </div>
      {reasons.isError ? <FormError message={problemMessage(reasons.error)} /> : null}
      <DenseTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-right">{t('Thứ tự')}</TableHead>
              <TableHead className="w-full">{t('Lý do')}</TableHead>
              <TableHead>{t('Dùng cho')}</TableHead>
              <TableHead>{t('Đang dùng')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={reasons.isPending} empty={!!reasons.data && items.length === 0} cols={5} emptyText={t('Chưa có lý do nào. Người dùng chỉ thấy “Khác”.')} />
            {items.map((r) => (
              <TableRow key={r.code}>
                <TableCell className="text-right text-muted-foreground tabular-nums">{r.position}</TableCell>
                <TableCell>
                  <div className={r.active ? 'font-medium' : 'font-medium text-muted-foreground'}>{r.label}</div>
                  <div className="text-caption text-muted-foreground">{r.code}</div>
                </TableCell>
                <TableCell>
                  <span className="flex flex-wrap gap-1">
                    {r.appliesTo.map((x) => (
                      <StatusPill key={x} className="bg-surface-strong text-text-secondary">
                        {TARGET_LABEL[x] ?? x}
                      </StatusPill>
                    ))}
                  </span>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={r.active}
                    disabled={update.isPending}
                    label={r.active ? t('Tắt lý do {label}', { label: r.label }) : t('Bật lý do {label}', { label: r.label })}
                    onCheckedChange={(active) => update.mutate({ code: r.code, active })}
                  />
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => setEditing(r)}>
                    {t('Sửa')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {reasons.data ? (
              <TableRow>
                <TableCell className="text-right text-muted-foreground">—</TableCell>
                <TableCell>
                  <div className="font-medium">{t('Khác')}</div>
                  <div className="text-caption text-muted-foreground">{t('OTHER · luôn ở cuối, bắt buộc ghi chú, không sửa được')}</div>
                </TableCell>
                <TableCell className="text-muted-foreground">{t('Mọi loại')}</TableCell>
                <TableCell />
                <TableCell />
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </DenseTable>
      {editing ? (
        <ReasonDialog
          key={editing === 'new' ? 'new' : editing.code}
          reason={editing === 'new' ? null : editing}
          nextPosition={items.reduce((m, r) => Math.max(m, r.position), 0) + 10}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  )
}

function ReasonDialog({ reason, nextPosition, onClose }: { reason: ReportReason | null; nextPosition: number; onClose: () => void }) {
  const { create, update } = useReasonActions()
  const [label, setLabel] = useState(reason?.label ?? '')
  const [code, setCode] = useState(reason?.code ?? '')
  const [targets, setTargets] = useState<string[]>(reason?.appliesTo ?? ['REVIEW'])
  const [position, setPosition] = useState(String(reason?.position ?? nextPosition))
  const pending = create.isPending || update.isPending
  const codeOk = !!reason || (CODE.test(code) && code !== 'OTHER')
  const pos = Number(position)
  const valid = label.trim().length > 0 && label.trim().length <= 120 && codeOk && targets.length > 0 && Number.isInteger(pos) && pos >= 0 && pos <= 1000

  const save = () => {
    const body = { label: label.trim(), appliesTo: TARGETS.filter((x) => targets.includes(x)), position: pos }
    if (reason) update.mutate({ code: reason.code, ...body }, { onSuccess: onClose })
    else create.mutate({ code, ...body }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{reason ? t('Sửa lý do báo cáo') : t('Thêm lý do báo cáo')}</DialogTitle>
          <DialogDescription>{t('Tên lý do hiện đúng như bạn viết trong màn báo cáo của app.')}</DialogDescription>
        </DialogHeader>
        <form
          id="reason-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) save()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason-label">{t('Tên lý do')}</Label>
            <Input id="reason-label" value={label} maxLength={120} placeholder={t('Ví dụ: Thư rác hoặc quảng cáo')} onChange={(e) => setLabel(e.target.value)} />
          </div>
          {reason ? null : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reason-code">{t('Mã')}</Label>
              <Input
                id="reason-code"
                value={code}
                maxLength={40}
                placeholder="HATE_SPEECH"
                aria-invalid={code.length > 0 && !codeOk}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
              />
              <p className="text-caption text-muted-foreground">{t('Chữ in hoa, số và dấu gạch dưới. Không đổi được sau khi tạo; báo cáo lưu theo mã này.')}</p>
            </div>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-body-sm font-medium">{t('Dùng khi báo cáo')}</legend>
            {TARGETS.map((x) => (
              <Checkbox
                key={x}
                id={`reason-target-${x}`}
                label={TARGET_LABEL[x] ?? x}
                checked={targets.includes(x)}
                onChange={(e) => setTargets((cur) => (e.target.checked ? [...cur, x] : cur.filter((y) => y !== x)))}
              />
            ))}
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason-position">{t('Thứ tự')}</Label>
            <Input id="reason-position" type="number" min={0} max={1000} value={position} className="w-32" onChange={(e) => setPosition(e.target.value)} />
            <p className="text-caption text-muted-foreground">{t('Số nhỏ hiện trước.')}</p>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button type="submit" form="reason-form" disabled={!valid || pending}>
            {reason ? t('Lưu') : t('Thêm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
