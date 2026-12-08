// Standalone Studio-preview bundle. Built by `npm run preview:bundle` into
// public/_studio-preview/ (git-ignored). It is loaded only by an inline loader that
// the layout renders in Draft Mode, and only when the page is inside the Studio iframe,
// so it never enters the Next.js client bundles that visitors download.
import { enableVisualEditing } from '../../node_modules/next-sanity/node_modules/@sanity/visual-editing/dist/enable-visual-editing/index.js'

let timer
enableVisualEditing({
  zIndex: 1000,
  // Draft edits arrive as source "mutation": reload the preview shortly after the last one.
  refresh: () => {
    clearTimeout(timer)
    timer = setTimeout(() => window.location.reload(), 500)
    return Promise.resolve()
  },
})
