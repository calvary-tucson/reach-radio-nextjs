import { describe, it, expect } from 'vitest'
import { applyPreviewFraming, type HeaderPair } from '@/lib/preview-framing'

const base: HeaderPair[] = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "default-src 'self'; frame-ancestors 'self'; base-uri 'self'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
]

describe('applyPreviewFraming', () => {
  it('returns headers untouched when no origin is set', () => {
    expect(applyPreviewFraming(base, undefined)).toEqual(base)
    expect(applyPreviewFraming(base, '')).toEqual(base)
  })

  it('drops X-Frame-Options and widens frame-ancestors for a valid origin', () => {
    const out = applyPreviewFraming(base, 'http://localhost:3335')
    expect(out.find((h) => h.key === 'X-Frame-Options')).toBeUndefined()
    const csp = out.find((h) => h.key === 'Content-Security-Policy')!.value
    expect(csp).toContain("frame-ancestors 'self' http://localhost:3335;")
    expect(out.find((h) => h.key === 'Referrer-Policy')).toBeDefined()
  })

  it('rejects an origin that could inject CSP directives', () => {
    expect(() => applyPreviewFraming(base, "http://x.com; script-src *")).toThrow(/PREVIEW_STUDIO_ORIGIN/)
    expect(() => applyPreviewFraming(base, 'localhost:3335')).toThrow(/PREVIEW_STUDIO_ORIGIN/)
  })
})
