// Standalone Studio-preview bundle. Built by `npm run preview:bundle` into
// public/_studio-preview/ (git-ignored). It is loaded only by an inline loader that
// the layout renders in Draft Mode, and only when the page is inside the Studio iframe,
// so it never enters the Next.js client bundles that visitors download.
import { enableVisualEditing } from '../../node_modules/next-sanity/node_modules/@sanity/visual-editing/dist/enable-visual-editing/index.js'

let timer

// Instant on-screen update. A mutation carries the whole edited document. Compare it with the
// previous one, and for each text field that changed swap the old text for the new text inside
// the elements that belong to that document. The router refresh that follows replaces this with
// the server-rendered result, so a wrong guess here lasts about a second at most.
const previousDocs = new Map()
const SKIP = new Set(['_id', '_type', '_rev', '_createdAt', '_updatedAt', '_key', '_ref'])
function textLeaves(value, path, out) {
  if (typeof value === 'string') out[path] = value
  else if (Array.isArray(value)) value.forEach((v, i) => textLeaves(v, path + '[' + i + ']', out))
  else if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) if (!SKIP.has(k)) textLeaves(value[k], path ? path + '.' + k : k, out)
  }
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
function patchText(doc) {
  if (!doc || !doc._id) return
  const baseId = doc._id.replace(/^drafts\./, '')
  const now = {}
  textLeaves(doc, '', now)
  const before = previousDocs.get(baseId)
  previousDocs.set(baseId, now)
  if (!before) return
  const roots = document.querySelectorAll('[data-sanity*="' + baseId + '"]')
  for (const path of Object.keys(now)) {
    const oldText = before[path]
    const newText = now[path]
    if (!oldText || oldText === newText || oldText.length < 2) continue
    const re = new RegExp('(^|\\W)' + escapeRe(oldText) + '(?=$|\\W)', 'g')
    roots.forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (re.test(n.nodeValue)) {
          re.lastIndex = 0
          n.nodeValue = n.nodeValue.replace(re, (m, lead) => lead + newText)
        }
        re.lastIndex = 0
      }
    })
  }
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

// Small "Updating" pill so editors know a change is on its way. Lives only in this Studio-only bundle.
const waiting = []
let pill
function showPill() {
  if (!pill) {
    pill = document.createElement('div')
    pill.textContent = 'Updating…'
    pill.setAttribute('role', 'status')
    pill.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483000;padding:6px 12px;border-radius:9999px;' +
      'background:#111827;color:#fff;font:600 12px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4);' +
      'pointer-events:none'
  }
  if (!pill.isConnected) document.body.appendChild(pill)
}
function hidePill() {
  if (pill && pill.isConnected) pill.remove()
}

enableVisualEditing({
  zIndex: 1000,
  history: historyAdapter,
  // Draft edits arrive as source "mutation". Ask the Next.js router to re-render the page in
  // place (no full reload, scroll and state are kept); fall back to a reload if it is missing.
  refresh: (payload) => {
    if (payload && payload.source === 'mutation') patchText(payload.document)
    showPill()
    clearTimeout(timer)
    // Returned promise settles once the page has had time to re-render, so the Studio's own
    // refresh indicator stays on until then too. Earlier calls settle together with the last.
    const done = new Promise((resolve) => waiting.push(resolve))
    timer = setTimeout(() => {
      const router = window.next && window.next.router
      if (router && typeof router.refresh === 'function') router.refresh()
      else window.location.reload()
      setTimeout(() => {
        hidePill()
        waiting.splice(0).forEach((resolve) => resolve())
      }, 1400)
    }, 150)
    return done
  },
})
