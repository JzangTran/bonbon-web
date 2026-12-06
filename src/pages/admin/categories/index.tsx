import { confirmDialog } from '@/shared/ui/confirm'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, ChevronRightIcon, EyeOffIcon, PlusIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useFeedback } from '@/shared/ui/feedback'
import { useSession } from '@/entities/session'
import { api, problemMessage, type components } from '@/shared/api'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { intlLocale, t } from '@/shared/i18n'

type Node = components['schemas']['CategoryNode']

const QUERY_KEY = ['admin', 'categories']

function flatten(nodes: Node[], out: Node[] = []): Node[] {
  for (const n of nodes) {
    out.push(n)
    flatten(n.children ?? [], out)
  }
  return out
}

function formatRate(rate: number | undefined) {
  return rate === undefined || rate === null ? null : `${rate.toLocaleString(intlLocale)}%`
}

/** The platform category tree (manage-categories.md): 3 levels, a fixed root, a commission rate per node. */
export function AdminCategoriesPage() {
  const { session } = useSession()
  const tree = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/categories/all')
      if (error || !data) throw error
      return data
    },
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const all = useMemo(() => flatten(tree.data ?? []), [tree.data])
  const selected = all.find((n) => n.id === selectedId) ?? null

  if (!session?.permissions.has('category:write')) {
    return <p className="text-muted-foreground">{t('Bạn không có quyền quản lý ngành hàng.')}</p>
  }

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (node: Node, inheritedHidden = false) => {
    const hidden = inheritedHidden || node.active === false
    const children = node.children ?? []
    const open = !collapsed.has(node.id!)
    return (
      <li key={node.id}>
        <div
          className={cn(
            'flex items-center gap-1 rounded-md pr-2',
            node.id === selectedId ? 'bg-accent ring-1 ring-primary/40' : 'hover:bg-muted',
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className={cn('size-8', children.length === 0 && 'invisible')}
            aria-label={open ? t('Thu gọn') : t('Mở rộng')}
            onClick={() => toggle(node.id!)}
          >
            {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </Button>
          <button
            type="button"
            onClick={() => setSelectedId(node.id!)}
            className={cn('flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 py-1 text-left text-body-sm', hidden && 'text-muted-foreground')}
          >
            <span className={cn(node.level === 1 && 'font-medium')}>{node.name}</span>
            <Badge variant="outline">{t('Cấp ')}{node.level}</Badge>
            {node.active === false ? (
              <Badge variant="secondary">
                <EyeOffIcon />{t(' Đã ẩn')}
              </Badge>
            ) : null}
            <span className="ml-auto text-caption text-muted-foreground">
              {node.commissionRate !== undefined && node.commissionRate !== null
                ? formatRate(node.commissionRate)
                : node.effectiveCommissionRate !== undefined && node.effectiveCommissionRate !== null
                  ? t('kế thừa {v0}', { v0: formatRate(node.effectiveCommissionRate) })
                  : t('mặc định hệ thống')}
            </span>
          </button>
        </div>
        {open && children.length > 0 ? (
          <ul className="ml-3 border-l pl-1 sm:ml-5 sm:pl-2">{children.map((c) => renderNode(c, hidden))}</ul>
        ) : null}
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-title-1">{t('Ngành hàng')}</h1>
        <p className="text-body-sm text-muted-foreground">
          {t('Cây 3 cấp, cấp 1 cố định. Mỗi món thuộc một ngành cấp 3; hoa hồng lấy theo ngành gần nhất có đặt tỷ lệ.')}
        </p>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Card className="min-w-0 flex-[999_1_32rem]">
          <CardContent>
            {tree.isPending ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 8 }, (_, i) => (
                  <Skeleton key={i} className="h-9" />
                ))}
              </div>
            ) : tree.isError ? (
              <FormError message={problemMessage(tree.error)} />
            ) : (
              <ul className="flex flex-col">{(tree.data ?? []).map((n) => renderNode(n))}</ul>
            )}
          </CardContent>
        </Card>
        <div className="flex flex-[1_1_22rem] flex-col gap-6">
          {selected ? (
            // Keyed by the saved values so the form starts over whenever the node changes.
            <EditCategory
              key={`${selected.id}:${selected.name}:${selected.commissionRate ?? ''}`}
              node={selected}
              all={all}
              onDeleted={() => setSelectedId(null)}
            />
          ) : null}
          <CreateCategory parent={selected} root={tree.data?.[0] ?? null} onCreated={setSelectedId} />
        </div>
      </div>
    </div>
  )
}

function useCategoryMutation<T>(fn: (input: T) => Promise<unknown>, success: string) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      feedback.success(success)
      return queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
    onError: (error) => feedback.error(error),
  })
}

async function patchCategory(id: string, body: components['schemas']['CategoryUpdateRequest']) {
  const { data, error } = await api.PATCH('/api/categories/{id}', { params: { path: { id } }, body })
  if (error) throw error
  return data
}

function EditCategory({ node, all, onDeleted }: { node: Node; all: Node[]; onDeleted: () => void }) {
  const [name, setName] = useState(node.name ?? '')
  const [rate, setRate] = useState(node.commissionRate === undefined || node.commissionRate === null ? '' : String(node.commissionRate))
  const isRoot = node.level === 1
  const parent = all.find((n) => n.id === node.parentId)
  const siblings = (parent?.children ?? []).slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const index = siblings.findIndex((s) => s.id === node.id)
  const moveTargets = all.filter((n) => n.level === (node.level ?? 0) - 1 && n.id !== node.parentId)

  const save = useCategoryMutation(async () => {
    const trimmed = rate.trim()
    await patchCategory(node.id!, {
      ...(isRoot ? {} : { name: name.trim() }),
      ...(trimmed === '' ? { clearCommissionRate: true } : { commissionRate: Number(trimmed.replace(',', '.')) }),
    })
  }, t('Đã lưu ngành hàng. Món thuộc ngành này đổi theo ngay.'))
  const setActive = useCategoryMutation((active: boolean) => patchCategory(node.id!, { active }), node.active === false ? t('Đã hiện lại ngành. Quán chọn được ngành này khi thêm món.') : t('Đã ẩn ngành. Quán không chọn được ngành này cho món mới; món cũ giữ nguyên.'))
  const move = useCategoryMutation((parentId: string) => patchCategory(node.id!, { parentId }), t('Đã chuyển ngành. Ngành con và món của nó đi theo sang nhánh mới.'))
  const reorder = useCategoryMutation(async (direction: -1 | 1) => {
    const other = siblings[index + direction]
    if (!other) return
    await patchCategory(node.id!, { sortOrder: other.sortOrder })
    await patchCategory(other.id!, { sortOrder: node.sortOrder })
  }, t('Đã đổi thứ tự. Thứ tự mới hiện ngay ở danh sách chọn ngành.'))
  const remove = useCategoryMutation(async () => {
    const { error } = await api.DELETE('/api/categories/{id}', { params: { path: { id: node.id! } } })
    if (error) throw error
    onDeleted()
  }, t('Đã xoá ngành. Ngành không còn trong cây ngành hàng.'))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Sửa: ')}{node.name}</CardTitle>
        <CardDescription>
          {isRoot ? t('Ngành gốc cố định, chỉ đặt được tỷ lệ hoa hồng dùng cho mọi ngành không tự đặt.') : t('Ngành cấp {v0}.', { v0: node.level })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate(undefined)
          }}
        >
          {!isRoot ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="cat-name">{t('Tên ngành')}</Label>
              <Input id="cat-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="cat-rate">{t('Tỷ lệ hoa hồng (%)')}</Label>
            <Input
              id="cat-rate"
              inputMode="decimal"
              placeholder={
                node.effectiveCommissionRate !== undefined && node.effectiveCommissionRate !== null && node.commissionRate == null
                  ? t('Để trống = kế thừa {v0}', { v0: formatRate(node.effectiveCommissionRate) })
                  : t('Để trống = kế thừa')
              }
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={save.isPending}>
            {t('Lưu')}
          </Button>
        </form>
        {!isRoot ? (
          <div className="mt-6 flex flex-col gap-3 border-t pt-4">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={index <= 0 || reorder.isPending} onClick={() => reorder.mutate(-1)}>
                <ArrowUpIcon />{t(' Lên')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={index < 0 || index >= siblings.length - 1 || reorder.isPending}
                onClick={() => reorder.mutate(1)}
              >
                <ArrowDownIcon />{t(' Xuống')}
              </Button>
              <Button variant="outline" size="sm" disabled={setActive.isPending} onClick={() => setActive.mutate(node.active === false)}>
                {node.active === false ? t('Hiện lại') : t('Ẩn ngành')}
              </Button>
            </div>
            {moveTargets.length > 0 ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="cat-move">{t('Chuyển sang ngành cha')}</Label>
                <select
                  id="cat-move"
                  className="h-9 rounded-lg bg-grey-100 hover:bg-grey-200/70 px-2.5 text-body-sm"
                  defaultValue=""
                  onChange={(e) => e.target.value && move.mutate(e.target.value)}
                >
                  <option value="" disabled>
                    {t('Chọn ngành cấp ')}{(node.level ?? 0) - 1}…
                  </option>
                  {moveTargets.map((tItem) => (
                    <option key={tItem.id} value={tItem.id}>
                      {tItem.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={async () => {
                if (await confirmDialog(t('Xoá ngành “{v0}”? Ngành đang có món sẽ không xoá được, hãy ẩn thay vì xoá.', { v0: node.name }))) {
                  remove.mutate(undefined)
                }
              }}
            >
              {t('Xoá ngành')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function CreateCategory({ parent, root, onCreated }: { parent: Node | null; root: Node | null; onCreated: (id: string) => void }) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const target = parent && (parent.level ?? 3) < 3 ? parent : root
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: async () => {
      const { data, error: problem } = await api.POST('/api/categories', {
        body: { parentId: target!.id!, name: name.trim() },
      })
      if (problem || !data) throw problem
      return data
    },
    onSuccess: async (data) => {
      feedback.success(t('Đã thêm ngành. Quán chọn được ngành này khi thêm món từ bây giờ.'))
      setName('')
      setError(null)
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      onCreated(data.id!)
    },
    onError: (e) => setError(problemMessage(e)),
  })
  if (!target) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Thêm ngành con')}</CardTitle>
        <CardDescription>
          {t('Thêm vào “')}{target.name}{t('”, cấp ')}{(target.level ?? 0) + 1}{t('. Chọn một ngành bên trái để thêm vào ngành đó.')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="cat-new">{t('Tên ngành')}</Label>
            <Input id="cat-new" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <FormError message={error} />
          <Button type="submit" disabled={create.isPending}>
            <PlusIcon />{t(' Thêm ngành')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
