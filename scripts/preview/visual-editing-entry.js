// Standalone Studio-preview bundle. Built by `npm run preview:bundle` into
// public/_studio-preview/ (git-ignored). It is loaded only by an inline loader that
// the layout renders in Draft Mode, and only when the page is inside the Studio iframe,
// so it never enters the Next.js client bundles that visitors download.
import { enableVisualEditing } from '../../node_modules/next-sanity/node_modules/@sanity/visual-editing/dist/enable-visual-editing/index.js'

let timer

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
  // Draft edits arrive as source "mutation". Ask the Next.js router to re-render the page in
  // place (no full reload, scroll and state are kept); fall back to a reload if it is missing.
  refresh: () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const router = window.next && window.next.router
      if (router && typeof router.refresh === 'function') router.refresh()
      else window.location.reload()
    }, 150)
    return Promise.resolve()
  },
})
