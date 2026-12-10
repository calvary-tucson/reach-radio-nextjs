import { describe, it, expect, vi, beforeEach } from 'vitest'

const disableMock = vi.fn()
vi.mock('next/headers', () => ({ draftMode: async () => ({ disable: disableMock, enable: vi.fn(), isEnabled: true }) }))
vi.mock('next-sanity/draft-mode', () => ({
  defineEnableDraftMode: () => ({ GET: async () => new Response('enabled', { status: 307 }) }),
}))

beforeEach(() => {
  vi.resetModules()
  disableMock.mockReset()
  process.env.SANITY_PROJECT_ID = 'bk05c6rl'
  process.env.SANITY_DATASET = 'production'
  delete process.env.SANITY_API_READ_TOKEN
})

describe('draft-mode enable route', () => {
  it('returns 404 when no read token is configured (production default)', async () => {
    const { GET } = await import('@/app/api/draft-mode/enable/route')
    const res = await GET(new Request('http://localhost/api/draft-mode/enable'))
    expect(res.status).toBe(404)
  })

  it('delegates to the Sanity handler when a token is configured', async () => {
    process.env.SANITY_API_READ_TOKEN = 'tok'
    const { GET } = await import('@/app/api/draft-mode/enable/route')
    const res = await GET(new Request('http://localhost/api/draft-mode/enable'))
    expect(res.status).toBe(307)
  })
})

describe('draft-mode disable route', () => {
  it('disables Draft Mode and redirects home', async () => {
    const { GET } = await import('@/app/api/draft-mode/disable/route')
    const res = await GET(new Request('http://localhost/api/draft-mode/disable'))
    expect(disableMock).toHaveBeenCalled()
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost/')
  })
})
