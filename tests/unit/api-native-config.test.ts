import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/sanity/client', () => ({
  sanityFetch: vi.fn(),
}))

import { sanityFetch } from '@/lib/sanity/client'

describe('GET /api/native-config', () => {
  it('returns streamUrl from Sanity when available', async () => {
    vi.mocked(sanityFetch).mockResolvedValueOnce({ radioAudioURL: 'https://example.com/stream' })
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const res = await GET()
    const body = await res.json()
    expect(body.streamUrl).toBe('https://example.com/stream')
    expect(body.protocolVersion).toBe(1)
    expect(res.headers.get('Cache-Control')).toContain('max-age=300')
  })

  it('falls back to radiojar URL when Sanity fails', async () => {
    vi.mocked(sanityFetch).mockRejectedValueOnce(new Error('Sanity down'))
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const res = await GET()
    const body = await res.json()
    expect(body.streamUrl).toBe('https://stream.radiojar.com/g4d600bv6p5tv')
    expect(res.status).toBe(200)
  })

  it('returns minAppVersion and webUrl fields', async () => {
    vi.mocked(sanityFetch).mockResolvedValueOnce({ radioAudioURL: 'https://example.com/stream' })
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const res = await GET()
    const body = await res.json()
    expect(body.minAppVersion).toMatchObject({ ios: expect.any(String), android: expect.any(String) })
    expect(body.webUrl).toMatch(/^https?:\/\//)
  })
})

describe('GET /api/native-config CMS-driven fields', () => {
  const ARTWORK_FALLBACK =
    'https://cdn.sanity.io/images/bk05c6rl/production/5891a2050443dc125c47c8607419caf3afaa21a5-1024x1024.jpg'

  it('empty settings => 1.0.0 for both platforms and fallback artwork', async () => {
    vi.mocked(sanityFetch).mockResolvedValueOnce({})
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const body = await (await GET()).json()
    expect(body.minAppVersion).toEqual({ ios: '1.0.0', android: '1.0.0' })
    expect(body.defaultArtwork).toBe(ARTWORK_FALLBACK)
    expect(body.updateMessage).toBeNull()
  })

  it('reads minAppVersionIos from Sanity, android falls back', async () => {
    vi.mocked(sanityFetch).mockResolvedValueOnce({ minAppVersionIos: '4.2.0' })
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const body = await (await GET()).json()
    expect(body.minAppVersion).toEqual({ ios: '4.2.0', android: '1.0.0' })
  })

  it('passes through updateMessage and defaultArtwork from Sanity', async () => {
    vi.mocked(sanityFetch).mockResolvedValueOnce({
      updateMessage: 'Please update',
      defaultArtwork: 'https://cdn.sanity.io/x.jpg',
    })
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const body = await (await GET()).json()
    expect(body.updateMessage).toBe('Please update')
    expect(body.defaultArtwork).toBe('https://cdn.sanity.io/x.jpg')
  })

  it('Sanity throws => 200 with all fallbacks', async () => {
    vi.mocked(sanityFetch).mockRejectedValueOnce(new Error('down'))
    vi.resetModules()
    const { GET } = await import('@/app/api/native-config/route')
    const res = await GET()
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.minAppVersion).toEqual({ ios: '1.0.0', android: '1.0.0' })
    expect(body.defaultArtwork).toBe(ARTWORK_FALLBACK)
  })
})
