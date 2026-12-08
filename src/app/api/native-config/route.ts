import { sanityFetch } from '@/lib/sanity/client'
import { appSettingsQuery, APP_SETTINGS_ID } from '@/lib/sanity/queries'
import {
  FALLBACK_STREAM_URL,
  FALLBACK_HOST_URL,
  SITE_URL,
  DEFAULT_ARTWORK_URL,
} from '@/lib/constants'

interface AppSettings {
  radioAudioURL?: string
  hostURL?: string
  minAppVersionIos?: string
  minAppVersionAndroid?: string
  updateMessage?: string
  defaultArtwork?: string
}

export async function GET(): Promise<Response> {
  const settings = await sanityFetch<AppSettings | null>(
    appSettingsQuery,
    { id: APP_SETTINGS_ID },
    { tags: ['appSettings'] }
  ).catch(() => null)

  return Response.json(
    {
      protocolVersion: 1,
      streamUrl: settings?.radioAudioURL ?? FALLBACK_STREAM_URL,
      hostURL: settings?.hostURL || FALLBACK_HOST_URL,
      webUrl: SITE_URL,
      minAppVersion: {
        ios: settings?.minAppVersionIos || '1.0.0',
        android: settings?.minAppVersionAndroid || '1.0.0',
      },
      updateMessage: settings?.updateMessage ?? null,
      defaultArtwork: settings?.defaultArtwork ?? DEFAULT_ARTWORK_URL,
    },
    {
      headers: { 'Cache-Control': 'public, max-age=300' },
    }
  )
}
