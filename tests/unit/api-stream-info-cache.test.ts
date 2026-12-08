import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/teacherCache', () => ({
  resolveArtist: vi.fn().mockResolvedValue({ imageUrl: null, resolvedArtist: null }),
}))

describe('GET /api/stream-info caching', () => {
  it('sets a short CDN cache on a successful response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ text: async () => 'cb({"title":"Song","artist":"Band"});' })
    )
    const { GET } = await import('@/app/api/stream-info/route')
    const res = await GET()
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=5, stale-while-revalidate=10')
    expect((await res.json()).title).toBe('Song')
    vi.unstubAllGlobals()
  })

  it('does not cache the error fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    const { GET } = await import('@/app/api/stream-info/route')
    const res = await GET()
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control') ?? '').not.toContain('s-maxage')
    vi.unstubAllGlobals()
  })
})
