export type HeaderPair = { key: string; value: string }

const ORIGIN_RE = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i

/**
 * When PREVIEW_STUDIO_ORIGIN is set (local preview only), let that origin frame
 * the site: drop X-Frame-Options and add the origin to CSP frame-ancestors.
 * When unset, headers are returned unchanged.
 */
export function applyPreviewFraming(headers: HeaderPair[], studioOrigin: string | undefined): HeaderPair[] {
  if (!studioOrigin) return headers
  if (!ORIGIN_RE.test(studioOrigin)) {
    throw new Error(`PREVIEW_STUDIO_ORIGIN must look like http://host[:port], got: ${studioOrigin}`)
  }
  return headers
    .filter((h) => h.key !== 'X-Frame-Options')
    .map((h) =>
      h.key === 'Content-Security-Policy'
        ? { ...h, value: h.value.replace("frame-ancestors 'self'", `frame-ancestors 'self' ${studioOrigin}`) }
        : h
    )
}
