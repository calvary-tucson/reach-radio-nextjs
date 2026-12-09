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

// Lets the Studio follow the preview's page (address bar, document list) and lets the Studio
// move the preview to another page. Next.js client navigations use history.pushState.
const here = () => location.pathname + location.search + location.hash
const historyAdapter = {
  subscribe(navigate) {
    const send = (type) => setTimeout(() => navigate({ type, url: here(), title: document.title }), 0)
    const { pushState, replaceState } = window.history
    window.history.pushState = function (...args) {
      const r = pushState.apply(this, args)
      send('push')
      return r
    }
    window.history.replaceState = function (...args) {
      const r = replaceState.apply(this, args)
      send('replace')
      return r
    }
    const onPop = () => send('pop')
    window.addEventListener('popstate', onPop)
    send('replace')
    return () => {
      window.history.pushState = pushState
      window.history.replaceState = replaceState
      window.removeEventListener('popstate', onPop)
    }
  },
  update(update) {
    if (update.type === 'pop') return window.history.back()
    const target = new URL(update.url, location.href)
    if (target.pathname + target.search === location.pathname + location.search) return
    if (update.type === 'replace') location.replace(target.href)
    else location.assign(target.href)
  },
}

enableVisualEditing({
  zIndex: 1000,
  history: historyAdapter,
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
