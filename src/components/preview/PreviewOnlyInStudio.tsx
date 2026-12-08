'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'

// Loaded only when this component actually renders in the browser, never in the shared bundle.
const VisualEditing = dynamic(() => import('next-sanity/visual-editing').then((m) => m.VisualEditing), {
  ssr: false,
})

const noop = () => () => {}
const inIframe = () => window.self !== window.top

export function PreviewOnlyInStudio() {
  const router = useRouter()
  const embedded = useSyncExternalStore(noop, inIframe, () => false)
  if (!embedded) return null
  return (
    <VisualEditing
      // next-sanity's default only refreshes on a manual refresh; refresh on draft edits too.
      refresh={() => {
        router.refresh()
        return new Promise<void>((resolve) => setTimeout(resolve, 1000))
      }}
    />
  )
}
