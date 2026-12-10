import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ModalLink } from '@/components/modals/ModalLink'
import { TeacherModalLink } from '@/components/teachers/TeacherModalLink'

vi.mock('next/navigation', () => ({
  usePathname: () => '/teachers',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

vi.mock('@/lib/stores/modal', () => ({
  useModalStore: (selector: (s: { openModal: () => void; setTriggerRef: () => void }) => unknown) =>
    selector({ openModal: vi.fn(), setTriggerRef: vi.fn() }),
}))

vi.mock('@/lib/stores/navigation-store', () => ({
  useNavigationStore: (selector: (s: { reset: () => void }) => unknown) =>
    selector({ reset: vi.fn() }),
}))

describe('ModalLink', () => {
  it('renders an anchor element', () => {
    render(
      <ModalLink href="/teachers/search" modalTitle="Search Teachers">
        <span>Search</span>
      </ModalLink>
    )
    expect(screen.getByRole('link')).toBeInTheDocument()
  })

  it('renders children', () => {
    render(
      <ModalLink href="/teachers/search">
        <span>Search teachers</span>
      </ModalLink>
    )
    expect(screen.getByText('Search teachers')).toBeInTheDocument()
  })
})

describe('TeacherModalLink edit marker', () => {
  it('sets data-sanity from editAttribute in Draft Mode', () => {
    const { container } = render(
      <TeacherModalLink slug="a" name="A" editAttribute="X">x</TeacherModalLink>
    )
    expect(container.querySelector('button')!.getAttribute('data-sanity')).toBe('X')
  })

  it('has no data-sanity attribute without editAttribute', () => {
    const { container } = render(<TeacherModalLink slug="a" name="A">x</TeacherModalLink>)
    expect(container.querySelector('button')!.hasAttribute('data-sanity')).toBe(false)
  })
})
