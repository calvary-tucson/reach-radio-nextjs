import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TeacherDetailContent } from '@/components/teachers/TeacherDetailContent'
import type { TeacherDetail, TeacherSummary } from '@/lib/sanity/types'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

vi.mock('@/lib/stores/modal', () => {
  const mockOpenModal = vi.fn()
  const mockPushModal = vi.fn()
  const useModalStore = Object.assign(
    vi.fn((selector: (s: { openModal: typeof mockOpenModal; isOpen: boolean; pushModal: typeof mockPushModal }) => unknown) =>
      selector({ openModal: mockOpenModal, isOpen: false, pushModal: mockPushModal })
    ),
    { getState: vi.fn(() => ({ isOpen: false, openModal: mockOpenModal, pushModal: mockPushModal })) }
  )
  return { useModalStore }
})

const teacher: TeacherDetail = {
  _id: 'abc123',
  name: 'Jo Smith',
  slug: 'jo-smith',
  title: 'Morning Show',
  subtitle: 'Live',
  photo: null,
  links: [],
  schedule: [{ day: 'Monday', times: [{ startTime: '8:00 AM', endTime: '9:00 AM' }] }],
}
const ATTR = 'id=rel1;type=teacher;path=name.first;base=%2F'
const related: TeacherSummary[] = [{ name: 'Al Roe', slug: 'al-roe', title: null, photo: null, editAttribute: ATTR }]

describe('TeacherDetailContent edit markers', () => {
  it('renders title and subtitle as separate spans reading the same text', () => {
    render(<TeacherDetailContent teacher={teacher} />)
    const p = screen.getByText('Morning Show').closest('p')!
    expect(p.querySelectorAll('span')).toHaveLength(2)
    expect(p.textContent).toBe('Morning Show · Live')
  })

  it('renders start and end time as separate spans reading the same text', () => {
    render(<TeacherDetailContent teacher={teacher} />)
    const row = screen.getByText('8:00 AM').parentElement!
    expect(row.querySelectorAll('span')).toHaveLength(2)
    expect(row.textContent).toBe('8:00 AM – 9:00 AM')
  })

  it('has no data-sanity at all for visitors', () => {
    const { container } = render(
      <TeacherDetailContent teacher={teacher} relatedTeachers={[{ ...related[0]!, editAttribute: undefined }]} />
    )
    expect(container.querySelector('[data-sanity]')).toBeNull()
  })

  it('marks stat chips with the schedule attribute when given', () => {
    const attr = 'id=abc123;type=teacher;path=schedule;base=%2F'
    const { container } = render(<TeacherDetailContent teacher={teacher} scheduleEditAttribute={attr} />)
    expect(container.querySelector(`[data-sanity="${attr}"]`)!.textContent).toContain('1 hrs/wk')
  })

  it('marks each related teacher with its own attribute', () => {
    const { container } = render(<TeacherDetailContent teacher={teacher} relatedTeachers={related} />)
    const el = container.querySelector(`[data-sanity="${ATTR}"]`)
    expect(el).not.toBeNull()
    expect(el!.textContent).toContain('Al Roe')
  })
})
