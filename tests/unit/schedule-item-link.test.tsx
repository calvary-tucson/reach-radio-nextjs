import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

vi.mock('next/link', () => ({ default: ({ children, ...p }: Record<string, unknown> & { children: React.ReactNode }) => <a {...(p as object)}>{children}</a> }))
vi.mock('@/lib/stores/modal', () => ({ useModalStore: (sel: (s: { openModal: () => void }) => unknown) => sel({ openModal: () => {} }) }))

import { ScheduleItemLink } from '@/components/home/ScheduleItemLink'

describe('ScheduleItemLink', () => {
  it('sets data-sanity when given an edit attribute', () => {
    const { container } = render(<ScheduleItemLink slug="a" name="A" idx={0} editAttribute="X"><span>x</span></ScheduleItemLink>)
    expect(container.querySelector('a')!.getAttribute('data-sanity')).toBe('X')
  })
  it('omits data-sanity otherwise', () => {
    const { container } = render(<ScheduleItemLink slug="a" name="A" idx={0}><span>x</span></ScheduleItemLink>)
    expect(container.querySelector('[data-sanity]')).toBeNull()
  })
})
