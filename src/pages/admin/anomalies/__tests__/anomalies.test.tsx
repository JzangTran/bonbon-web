import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AdminAnomaliesPage } from '..'

vi.mock('@/entities/session', () => ({ useSession: () => ({ session: { permissions: new Set(['platform-stats:read']) } }) }))
vi.mock('@/entities/platform-stats', () => ({
  useAnomalies: () => ({
    isPending: false,
    isError: false,
    data: {
      since: '2026-12-01',
      until: '2026-12-07',
      findings: [
        { kind: 'PLATFORM_METRIC', subjectType: 'PLATFORM', metric: 'FAILED_SHARE', day: '2026-12-05', value: 0.32, expected: 0.05, count: 0, accounts: [] },
        { kind: 'SHOP_ORDERS_SPIKE', subjectType: 'SHOP', subjectId: 'v1', subjectName: 'Quán A', metric: 'ORDERS', value: 30, expected: 8.5, count: 30, accounts: [] },
        { kind: 'SHARED_PHONE', subjectType: 'PHONE', subjectName: '•••••••678', metric: 'ACCOUNTS', value: 3, count: 2, accounts: ['a1', 'a2', 'a3'] },
        { kind: 'SEARCH_NO_RESULT', subjectType: 'TERM', subjectName: 'bánh tráng trộn', metric: 'SEARCHERS', value: 4, count: 4, accounts: [] },
      ],
    },
  }),
}))

describe('AdminAnomaliesPage', () => {
  it('says what moved and against what, links the shop and accounts, and notes the empty groups', () => {
    render(
      <MemoryRouter>
        <AdminAnomaliesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('32%')).toBeInTheDocument()
    expect(screen.getByText(/5% \(trung vị 4/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quán A' })).toHaveAttribute('href', expect.stringContaining('/merchants/v1'))
    expect(screen.getByText('8,5 đơn/tuần')).toBeInTheDocument()
    expect(screen.getByText(/Số nhận hàng •••••••678/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Tài khoản \d/ })).toHaveLength(3)
    expect(screen.getByText('“bánh tráng trộn” không ra kết quả')).toBeInTheDocument()
    expect(screen.queryByText(/gian lận|vi phạm/i)).toBeNull()
  })
})
