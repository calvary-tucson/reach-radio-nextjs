import { createClient } from '@sanity/client'
import { cacheTag, cacheLife } from 'next/cache'
import { isDraftMode, getDraftClient } from './draft'

const projectId = process.env.SANITY_PROJECT_ID
const dataset = process.env.SANITY_DATASET

if (!projectId) throw new Error('Missing env var: SANITY_PROJECT_ID')
if (!dataset) throw new Error('Missing env var: SANITY_DATASET')

const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion: '2024-02-22',
  perspective: 'published',
  useCdn: true,
})

export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
  options: { tags?: string[]; stega?: boolean } = {}
): Promise<T> {
  'use cache'
  const { tags, stega = false } = options
  cacheLife('days')
  if (tags?.length) {
    cacheTag(...tags)
  }
  const client = (await isDraftMode()) ? getDraftClient({ stega }) : sanityClient
  return client.fetch<T>(query, params)
}

export async function sanityFetchHourly<T>(
  query: string,
  params: Record<string, unknown> = {},
  options: { tags?: string[]; stega?: boolean } = {}
): Promise<T> {
  'use cache'
  const { tags, stega = false } = options
  cacheLife('hours')
  if (tags?.length) {
    cacheTag(...tags)
  }
  const client = (await isDraftMode()) ? getDraftClient({ stega }) : sanityClient
  return client.fetch<T>(query, params)
}
