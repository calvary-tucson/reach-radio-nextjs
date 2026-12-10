import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { TeacherDetailContent } from '@/components/teachers/TeacherDetailContent'
import type { TeacherDetail } from '@/lib/sanity/types'
import { teacherDocAttribute, teacherFieldAttribute } from '@/lib/sanity/edit-path'

const draft = vi.hoisted(() => ({ on: false }))
vi.mock('@/lib/sanity/draft', () => ({
  isDraftMode: async () => draft.on,
  getPublishedTeacherIds: async () => new Set(['a1', 'b2', 'abc123']),
  isDraftOnlyId: (id: string | undefined, published: Set<string>) =>
    !!id && !published.has(id.replace(/^drafts\./, '')),
}))

import { teacherPhotoEditAttribute, attachEditIds, teacherScheduleEditAttribute } from '@/lib/sanity/edit-attribute'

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

describe('edit-path builders', () => {
  it('builds a document attribute with path and base', () => {
    expect(teacherDocAttribute('abc123')).toBe('id=abc123;type=teacher;path=name.first;base=%2F')
  })
  it('strips a drafts. prefix', () => {
    expect(teacherDocAttribute('drafts.abc123')).toBe('id=abc123;type=teacher;path=name.first;base=%2F')
  })
  it('builds a field attribute', () => {
    expect(teacherFieldAttribute('abc123', 'schedule')).toBe('id=abc123;type=teacher;path=schedule;base=%2F')
  })
  it('returns undefined without an id', () => {
    expect(teacherDocAttribute(undefined)).toBeUndefined()
    expect(teacherFieldAttribute(undefined, 'schedule')).toBeUndefined()
  })
})

describe('attachEditIds', () => {
  const items = [{ _id: 'drafts.a1', slug: 'a' }, { _id: 'b2', slug: 'b' }, { slug: 'c' }]
  beforeEach(() => { draft.on = false })

  it('drops _id and adds nothing outside Draft Mode', async () => {
    const out = await attachEditIds(items)
    expect(out).toEqual([{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }])
    expect(JSON.stringify(out)).not.toMatch(/_id|editAttribute/)
  })

  it('adds the document attribute in Draft Mode and skips items without an id', async () => {
    draft.on = true
    const out = await attachEditIds(items)
    expect(out).toEqual([
      { slug: 'a', editAttribute: 'id=a1;type=teacher;path=name.first;base=%2F' },
      { slug: 'b', editAttribute: 'id=b2;type=teacher;path=name.first;base=%2F' },
      { slug: 'c' },
    ])
  })
})

describe('teacherScheduleEditAttribute', () => {
  beforeEach(() => { draft.on = false })
  it('is undefined outside Draft Mode', async () => {
    expect(await teacherScheduleEditAttribute({ _id: 'drafts.abc123' })).toBeUndefined()
  })
  it('points at the schedule field in Draft Mode', async () => {
    draft.on = true
    expect(await teacherScheduleEditAttribute({ _id: 'drafts.abc123' })).toBe('id=abc123;type=teacher;path=schedule;base=%2F')
  })
})
