import { createClient, type SanityClient } from '@sanity/client'
import { draftMode } from 'next/headers'

/**
 * True only inside a request that has Draft Mode enabled. Outside a request it is false.
 * Dormant by default: without SANITY_API_READ_TOKEN it returns false without calling
 * draftMode(), so production (no token) never reads the draft cookie.
 */
export async function isDraftMode(): Promise<boolean> {
  if (!process.env.SANITY_API_READ_TOKEN) return false
  try {
    return (await draftMode()).isEnabled
  } catch {
    return false
  }
}

export function getDraftClient({ stega }: { stega: boolean }): SanityClient {
  const token = process.env.SANITY_API_READ_TOKEN
  if (!token) throw new Error('SANITY_API_READ_TOKEN is required for Draft Mode')
  return createClient({
    projectId: process.env.SANITY_PROJECT_ID,
    dataset: process.env.SANITY_DATASET,
    apiVersion: '2025-02-19',
    perspective: 'drafts',
    useCdn: false,
    token,
    resultSourceMap: stega ? 'withKeyArraySelector' : false,
    stega: {
      enabled: stega,
      studioUrl: process.env.SANITY_STUDIO_URL ?? 'http://localhost:3335',
    },
  })
}
