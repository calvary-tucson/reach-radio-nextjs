import { createClient, type SanityClient } from '@sanity/client'
import { draftMode } from 'next/headers'
import { cache } from 'react'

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

/**
 * Ids of teachers that exist as published documents. Only call when isDraftMode() is true:
 * it is how Draft Mode tells a draft-only teacher from a published one with unpublished edits.
 * Uses the same token-free published perspective as the visitor client, fresh (no CDN).
 */
export const getPublishedTeacherIds = cache(async (): Promise<Set<string>> => {
  const client = createClient({
    projectId: process.env.SANITY_PROJECT_ID,
    dataset: process.env.SANITY_DATASET,
    apiVersion: '2024-02-22',
    perspective: 'published',
    useCdn: false,
  })
  const ids = await client.fetch<string[]>('*[_type == "teacher"]._id')
  return new Set(ids)
})

export function isDraftOnlyId(id: string | undefined, publishedIds: Set<string>): boolean {
  if (!id) return false
  return !publishedIds.has(id.replace(/^drafts\./, ''))
}
