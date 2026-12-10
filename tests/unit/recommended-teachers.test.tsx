import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RecommendedTeachers } from '@/components/teachers/RecommendedTeachers'
import type { TeacherSummary } from '@/lib/sanity/types'

const mockTeachers = vi.hoisted(() => [
  { _id: 'drafts.r1', name: 'Robert Furrow', slug: 'robert-furrow', title: 'Pastor', photo: null },
  { _id: 'd2', name: 'David Guzik', slug: 'david-guzik', title: null, photo: null },
] as TeacherSummary[])

const draft = vi.hoisted(() => ({ on: false }))

vi.mock('@/lib/sanity/draft', () => ({
  isDraftMode: async () => draft.on,
  getPublishedTeacherIds: async () => new Set(['r1', 'd2']),
  isDraftOnlyId: (id: string | undefined, published: Set<string>) =>
    !!id && !published.has(id.replace(/^drafts\./, '')),
}))

vi.mock('@/lib/sanity/client', () => ({
  sanityFetch: vi.fn().mockResolvedValue(mockTeachers),
}))

vi.mock('@/lib/teachers/highlighted', () => ({
  HIGHLIGHTED_TEACHER_SLUGS: ['robert-furrow', 'david-guzik'],
  sortByHighlightedOrder: (teachers: TeacherSummary[], slugs: string[]) =>
    slugs.map((slug) => teachers.find((t) => t.slug === slug)).filter(Boolean),
}))

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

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

describe('RecommendedTeachers', () => {
  it('renders the Recommended label', async () => {
    const Component = await RecommendedTeachers()
    render(Component)
    expect(screen.getByText(/^Recommended$/i)).toBeInTheDocument()
  })

  it('renders the section landmark', async () => {
    const Component = await RecommendedTeachers()
    render(Component)
    expect(screen.getByRole('region', { name: /recommended teachers/i })).toBeInTheDocument()
  })

  it('renders a card for each teacher', async () => {
    const Component = await RecommendedTeachers()
    render(Component)
    expect(screen.getByText('Robert Furrow')).toBeInTheDocument()
    expect(screen.getByText('David Guzik')).toBeInTheDocument()
  })

  it('returns null when no teachers found', async () => {
    const { sanityFetch } = await import('@/lib/sanity/client')
    vi.mocked(sanityFetch).mockResolvedValueOnce([])
    const Component = await RecommendedTeachers()
    expect(Component).toBeNull()
  })

  it('adds no data-sanity and no _id for visitors', async () => {
    draft.on = false
    const Component = await RecommendedTeachers()
    const { container } = render(Component)
    expect(container.querySelector('[data-sanity]')).toBeNull()
    expect(container.innerHTML).not.toContain('_id')
    expect(container.innerHTML).not.toContain('drafts.')
  })

  it('marks each recommended card with its document attribute in Draft Mode', async () => {
    draft.on = true
    const Component = await RecommendedTeachers()
    const { container } = render(Component)
    const robert = container.querySelector('[data-sanity="id=r1;type=teacher;path=name.first;base=%2F"]')
    expect(robert).not.toBeNull()
    expect(robert!.textContent).toContain('Robert Furrow')
    expect(container.querySelector('[data-sanity="id=d2;type=teacher;path=name.first;base=%2F"]')).not.toBeNull()
    draft.on = false
  })
})
