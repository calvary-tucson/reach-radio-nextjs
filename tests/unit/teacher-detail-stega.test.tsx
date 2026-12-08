import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { vercelStegaCombine } from '@vercel/stega'
import { stegaClean } from '@sanity/client/stega'
import { TeacherDetailContent } from '@/components/teachers/TeacherDetailContent'
import type { TeacherDetail } from '@/lib/sanity/types'

const encode = (s: string) => vercelStegaCombine(s, { origin: 'sanity.io', href: '/x' })

const teacher: TeacherDetail = {
  name: 'Jo Smith',
  slug: 'jo-smith',
  title: 'Morning Show',
  photo: null,
  subtitle: null,
  links: [],
  schedule: [
    { day: encode('Friday'), times: [{ startTime: encode('8:00 AM'), endTime: encode('9:00 AM') }] },
    { day: encode('Monday'), times: [{ startTime: encode('8:00 AM'), endTime: encode('9:00 AM') }] },
  ],
}

describe('TeacherDetailContent with stega-encoded schedule', () => {
  it('fixture really is stega-encoded and stegaClean reverses it', () => {
    expect(encode('Friday')).not.toBe('Friday')
    expect(stegaClean(encode('Friday'))).toBe('Friday')
  })

  it('sorts days Monday before Friday even when day strings are encoded', () => {
    render(<TeacherDetailContent teacher={teacher} />)
    const days = screen.getAllByText(/^(Monday|Friday)/).map((n) => n.textContent?.replace(/[^\x20-\x7E]/g, ''))
    expect(days.indexOf('Monday')).toBeLessThan(days.indexOf('Friday'))
  })
})
