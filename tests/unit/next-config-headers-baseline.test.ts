import { describe, it, expect } from 'vitest'
import nextConfig from '../../next.config'

describe('next.config headers with preview env unset', () => {
  it('matches the pre-preview snapshot exactly', async () => {
    delete process.env.PREVIEW_STUDIO_ORIGIN
    const headers = await nextConfig.headers?.()
    expect(headers).toMatchSnapshot()
  })
})
