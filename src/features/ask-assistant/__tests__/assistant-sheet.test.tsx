import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AssistantSheet } from '../assistant-sheet'

// jsdom has no layout, so no scrolling
Element.prototype.scrollIntoView = vi.fn()

const mutate = vi.fn()
vi.mock('@/entities/assistant', () => ({
  ASSISTANT_MAX_TURNS: 12,
  useAskAssistant: () => ({ mutate, isPending: false }),
}))

function show(point: { lat: number; lng: number } | null) {
  return render(
    <MemoryRouter>
      <AssistantSheet open onOpenChange={() => {}} point={point} place="Toà S2" />
    </MemoryRouter>,
  )
}

describe('AssistantSheet', () => {
  it('sends the question with the delivery point and shows the suggested dishes', async () => {
    mutate.mockImplementation((_body, { onSuccess }) =>
      onSuccess({ reply: 'Thử bún chả nhé.', dishes: [{ dish: { id: 'd1', name: 'Bún chả', price: 45000 }, shop: { id: 's1', name: 'Quán Hà' } }] }),
    )
    show({ lat: 21, lng: 105.7 })
    await userEvent.type(screen.getByLabelText('Câu hỏi cho trợ lý'), 'Trưa nay ăn gì?{Enter}')
    expect(mutate.mock.calls[0][0]).toEqual({ lat: 21, lng: 105.7, messages: [{ role: 'USER', text: 'Trưa nay ăn gì?' }] })
    expect(screen.getByText('Thử bún chả nhé.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Bún chả/ })).toHaveAttribute('href', expect.stringContaining('/shops/s1'))
  })

  it('links to what the answer is about', async () => {
    mutate.mockReset()
    mutate.mockImplementation((_body, { onSuccess }) =>
      onSuccess({ reply: 'Đơn #12 đang giao.', dishes: [], link: { kind: 'ORDER', id: 'o1', label: 'Xem đơn #12' } }),
    )
    show({ lat: 21, lng: 105.7 })
    await userEvent.click(screen.getByRole('button', { name: 'Đơn của tôi đâu rồi?' }))
    expect(screen.getByRole('link', { name: /Xem đơn #12/ })).toHaveAttribute('href', expect.stringContaining('/orders/o1'))
  })

  it('asks for an address first when there is none', () => {
    show(null)
    expect(screen.getByText(/Chọn địa chỉ giao hàng trước/)).toBeInTheDocument()
    expect(screen.getByLabelText('Câu hỏi cho trợ lý')).toBeDisabled()
  })

  it('offers to try again when the assistant fails', async () => {
    mutate.mockReset()
    mutate.mockImplementation((_body, { onError }) => onError(new Error('x')))
    show({ lat: 21, lng: 105.7 })
    await userEvent.click(screen.getByRole('button', { name: 'Một món nước nóng hổi' }))
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
  })
})
