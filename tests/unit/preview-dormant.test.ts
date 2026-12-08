import { describe, it, expect, vi, beforeEach } from 'vitest'

const draftModeMock = vi.fn()
vi.mock('next/headers', () => ({ draftMode: () => draftModeMock() }))
vi.mock('next-sanity/draft-mode', () => ({
  defineEnableDraftMode: () => ({ GET: async () => new Response('enabled', { status: 307 }) }),
}))

beforeEach(() => {
  vi.resetModules()
  draftModeMock.mockReset()
  delete process.env.SANITY_API_READ_TOKEN
})

describe('preview code is dormant without a read token', () => {
  it('isDraftMode returns false and never touches draftMode()', async () => {
    const { isDraftMode } = await import('@/lib/sanity/draft')
    await expect(isDraftMode()).resolves.toBe(false)
    expect(draftModeMock).not.toHaveBeenCalled()
  })

  it('the enable route 404s', async () => {
    const { GET } = await import('@/app/api/draft-mode/enable/route')
    const res = await GET(new Request('http://localhost/api/draft-mode/enable'))
    expect(res.status).toBe(404)
  })
})
