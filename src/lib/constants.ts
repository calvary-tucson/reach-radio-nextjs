function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  if (configured) return configured
  // Production must never advertise the vercel.app host to native apps or JSON-LD.
  if (process.env.VERCEL_ENV === 'production') {
    console.error('NEXT_PUBLIC_SITE_URL is not set in production; using https://reach.radio')
    return 'https://reach.radio'
  }
  return 'https://reach-radio-nextjs.vercel.app'
}

export const SITE_URL = resolveSiteUrl()

export const FALLBACK_STREAM_URL = 'https://stream.radiojar.com/g4d600bv6p5tv'

export const FALLBACK_HOST_URL = SITE_URL

export const FALLBACK_OG_IMAGE =
  'https://cdn.sanity.io/images/bk05c6rl/production/5891a2050443dc125c47c8607419caf3afaa21a5-1024x1024.jpg'

// Fallback for /api/native-config defaultArtwork when Sanity has none.
export const DEFAULT_ARTWORK_URL = FALLBACK_OG_IMAGE

// Default player title (mirrors the media store initial value). The Cloudflare
// SSE endpoint sends 'Reach Radio FM' when radiojar has no title.
export const DEFAULT_TITLE = 'Reach Radio'
export const CLOUDFLARE_FALLBACK_TITLE = 'Reach Radio FM'

export const RADIOJAR_URL =
  'https://proxy.radiojar.com/api/stations/g4d600bv6p5tv/now_playing/?callback='

// Now-playing SSE is served from Cloudflare: Vercel bills provisioned memory
// for every second an SSE request stays open; Cloudflare does not bill
// wall-clock duration for streaming responses.
// Served by the standalone stream Worker (reach-radio-audio-stream-worker), same
// wire format as the legacy Astro endpoint on reach-radio-web.pages.dev.
export const NOW_PLAYING_SSE_URL = 'https://stream.reach.radio/api/stream-info-sse'

// Audio the website's own player plays. Web-only: native apps keep reading the
// Sanity `radioAudioURL` via BridgeInit and /api/native-config until the iOS v4 gate clears.
export const WEB_AUDIO_STREAM_URL = 'https://stream.reach.radio/'
