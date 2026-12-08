import { describe, it, expect, vi, beforeEach } from 'vitest'

const fetchMock = vi.fn()
const createClientMock = vi.fn((config: Record<string, unknown>) => ({ config, fetch: fetchMock }))
const draftModeMock = vi.fn()

vi.mock('@sanity/client', () => ({ createClient: (c: Record<string, unknown>) => createClientMock(c) }))
vi.mock('next/headers', () => ({ draftMode: () => draftModeMock() }))
vi.mock('next/cache', () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }))

beforeEach(() => {
  vi.resetModules()
  fetchMock.mockReset().mockResolvedValue({ ok: true })
  createClientMock.mockClear()
  draftModeMock.mockReset()
  process.env.SANITY_PROJECT_ID = 'bk05c6rl'
  process.env.SANITY_DATASET = 'production'
  delete process.env.SANITY_API_READ_TOKEN
})

describe('sanityFetch draft branch', () => {
  it('uses the published CDN client when Draft Mode is off', async () => {
    draftModeMock.mockResolvedValue({ isEnabled: false })
    const { sanityFetch } = await import('@/lib/sanity/client')
    await sanityFetch('*[_type=="teacher"]')
    const configs = createClientMock.mock.calls.map((c) => c[0])
    expect(configs.every((c) => c.perspective === 'published' && c.useCdn === true)).toBe(true)
  })

  it('never reads Draft Mode (no cookie access) when no read token is configured', async () => {
    draftModeMock.mockResolvedValue({ isEnabled: true })
    const { sanityFetch } = await import('@/lib/sanity/client')
    await sanityFetch('*[_type=="teacher"]')
    expect(draftModeMock).not.toHaveBeenCalled()
    const configs = createClientMock.mock.calls.map((c) => c[0])
    expect(configs.every((c) => c.perspective === 'published')).toBe(true)
  })

  it('uses the published client when draftMode() throws (outside a request)', async () => {
    process.env.SANITY_API_READ_TOKEN = 'tok'
    draftModeMock.mockRejectedValue(new Error('outside request scope'))
    const { sanityFetch } = await import('@/lib/sanity/client')
    await expect(sanityFetch('*[_type=="teacher"]')).resolves.toEqual({ ok: true })
  })

  it('uses a drafts + token client with stega OFF by default when Draft Mode is on', async () => {
    process.env.SANITY_API_READ_TOKEN = 'tok'
    draftModeMock.mockResolvedValue({ isEnabled: true })
    const { sanityFetch } = await import('@/lib/sanity/client')
    await sanityFetch('*[_type=="teacher"]')
    const draftConfig = createClientMock.mock.calls.map((c) => c[0]).find((c) => c.perspective === 'drafts')!
    expect(draftConfig.useCdn).toBe(false)
    expect(draftConfig.token).toBe('tok')
    expect(draftConfig.stega).toMatchObject({ enabled: false })
  })

  it('turns stega ON only when the caller opts in', async () => {
    process.env.SANITY_API_READ_TOKEN = 'tok'
    draftModeMock.mockResolvedValue({ isEnabled: true })
    const { sanityFetch } = await import('@/lib/sanity/client')
    await sanityFetch('*[_type=="teacher"]', {}, { stega: true })
    const draftConfig = createClientMock.mock.calls.map((c) => c[0]).find((c) => c.perspective === 'drafts')!
    expect(draftConfig.stega).toMatchObject({ enabled: true, studioUrl: 'http://localhost:3335' })
  })
})
