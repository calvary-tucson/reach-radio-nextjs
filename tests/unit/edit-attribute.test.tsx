import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { TeacherDetailContent } from '@/components/teachers/TeacherDetailContent'
import type { TeacherDetail } from '@/lib/sanity/types'

const draft = vi.hoisted(() => ({ on: false }))
vi.mock('@/lib/sanity/draft', () => ({ isDraftMode: async () => draft.on }))

import { teacherPhotoEditAttribute } from '@/lib/sanity/edit-attribute'

const teacher: TeacherDetail = {
  _id: 'drafts.abc123',
  name: 'Jo Smith',
  slug: 'jo-smith',
  title: null,
  photo: null,
  subtitle: null,
  links: [],
  schedule: [],
}

describe('teacherPhotoEditAttribute', () => {
  beforeEach(() => {
    draft.on = false
  })

  it('is undefined outside Draft Mode', async () => {
    expect(await teacherPhotoEditAttribute(teacher)).toBeUndefined()
  })

  it('points at the published document photo field in Draft Mode', async () => {
    draft.on = true
    // base is required by the overlay's decoder (valibot schema: baseUrl non-empty)
    expect(await teacherPhotoEditAttribute(teacher)).toBe('id=abc123;type=teacher;path=photo;base=%2F')
  })

  it('is undefined in Draft Mode when the document id is missing', async () => {
    draft.on = true
    expect(await teacherPhotoEditAttribute({ ...teacher, _id: undefined })).toBeUndefined()
  })
})

describe('TeacherDetailContent photo edit attribute', () => {
  it('renders no data-sanity attribute by default', () => {
    const { container } = render(<TeacherDetailContent teacher={teacher} />)
    expect(container.querySelector('[data-sanity]')).toBeNull()
  })

  it('wraps the avatar with data-sanity when given, in page and overlay modes', () => {
    for (const isOverlay of [false, true]) {
      const { container, unmount } = render(
        <TeacherDetailContent teacher={teacher} photoEditAttribute="id=abc123;type=teacher;path=photo" isOverlay={isOverlay} />
      )
      const els = container.querySelectorAll('[data-sanity]')
      expect(els).toHaveLength(1)
      expect(els[0].getAttribute('data-sanity')).toBe('id=abc123;type=teacher;path=photo')
      unmount()
    }
  })
})
