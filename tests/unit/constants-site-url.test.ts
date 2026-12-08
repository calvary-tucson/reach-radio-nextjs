import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'

async function loadSiteUrl(): Promise<string> {
  vi.resetModules()
  const mod = await import('@/lib/constants')
  return mod.SITE_URL
}

describe('SITE_URL', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('uses NEXT_PUBLIC_SITE_URL when set', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.test')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(await loadSiteUrl()).toBe('https://example.test')
  })

  it('falls back to https://reach.radio in production and logs once', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    vi.stubEnv('VERCEL_ENV', 'production')
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await loadSiteUrl()).toBe('https://reach.radio')
    expect(err).toHaveBeenCalledTimes(1)
  })

  it('keeps the vercel.app fallback outside production', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    vi.stubEnv('VERCEL_ENV', 'preview')
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await loadSiteUrl()).toBe('https://reach-radio-nextjs.vercel.app')
    expect(err).not.toHaveBeenCalled()
  })
})
