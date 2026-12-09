// Standalone Studio-preview bundle. Built by `npm run preview:bundle` into
// public/_studio-preview/ (git-ignored). It is loaded only by an inline loader that
// the layout renders in Draft Mode, and only when the page is inside the Studio iframe,
// so it never enters the Next.js client bundles that visitors download.
import { enableVisualEditing } from '../../node_modules/next-sanity/node_modules/@sanity/visual-editing/dist/enable-visual-editing/index.js'

let timer
// If the previous load was an automatic reload, reload once more shortly after.
const firstReloadAt = Number(sessionStorage.getItem('preview-second-reload') || 0)
sessionStorage.removeItem('preview-second-reload')
if (firstReloadAt && Date.now() - firstReloadAt < 10000) {
  setTimeout(() => window.location.reload(), 1500)
}
enableVisualEditing({
  zIndex: 1000,
  // Draft edits arrive as source "mutation": reload the preview shortly after the last one.
  // The first reload can run before the draft write is readable, so reload twice:
  // once quickly, once after the write has had time to land.
  refresh: () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      sessionStorage.setItem('preview-second-reload', String(Date.now()))
      window.location.reload()
    }, 500)
    return Promise.resolve()
  },
})
