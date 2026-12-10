import { createClient } from '@sanity/client'
import { defineEnableDraftMode } from 'next-sanity/draft-mode'

export async function GET(request: Request): Promise<Response> {
  const token = process.env.SANITY_API_READ_TOKEN
  if (!token) return new Response('Not found', { status: 404 })

  const { GET: enable } = defineEnableDraftMode({
    client: createClient({
      projectId: process.env.SANITY_PROJECT_ID,
      dataset: process.env.SANITY_DATASET,
      apiVersion: '2025-02-19',
      useCdn: false,
      token,
    }),
  })
  return enable(request)
}
