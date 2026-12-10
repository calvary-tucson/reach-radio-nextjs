// Standalone Studio-preview bundle. Built by `npm run preview:bundle` into
// public/_studio-preview/ (git-ignored). It is loaded only by an inline loader that
// the layout renders in Draft Mode, and only when the page is inside the Studio iframe,
// so it never enters the Next.js client bundles that visitors download.
import { enableVisualEditing } from '../../node_modules/next-sanity/node_modules/@sanity/visual-editing/dist/enable-visual-editing/index.js'

let timer

// The Studio tells the preview which field is focused in the form (message type
// presentation/focus, data.path such as name.first). Used to put the skeleton on the text of
// exactly that field. The site marks such text with data-vp-field in Draft Mode only.
let focusPath = ''
window.addEventListener('message', (e) => {
  const d = e && e.data
  if (d && d.type === 'presentation/focus' && d.data && typeof d.data.path === 'string') focusPath = d.data.path
})
function focusedFieldTexts(roots) {
  if (!focusPath) return []
  const out = []
  roots.forEach((root) => {
    const hits = root.matches('[data-vp-field]') ? [root] : []
    root.querySelectorAll('[data-vp-field]').forEach((el) => hits.push(el))
    hits.forEach((el) => {
      const f = el.getAttribute('data-vp-field')
      if (focusPath === f || focusPath.startsWith(f + '.')) out.push(el)
    })
  })
  // The detail-page heading is not inside a data-sanity wrapper; the page shows one teacher,
  // so a marked element with no data-sanity ancestor belongs to the edited document.
  document.querySelectorAll('[data-vp-field]').forEach((el) => {
    if (el.closest('[data-sanity]') || out.includes(el)) return
    const f = el.getAttribute('data-vp-field')
    if (focusPath === f || focusPath.startsWith(f + '.')) out.push(el)
  })
  return out
}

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
// Returns the elements that belong to the edited document, plus the text elements whose text
// was swapped, so the pending skeleton can mark exactly the spot that is changing.
function patchText(doc) {
  const result = { roots: [], texts: [] }
  if (!doc || !doc._id) return result
  const baseId = doc._id.replace(/^drafts\./, '')
  const now = {}
  textLeaves(doc, '', now)
  const before = previousDocs.get(baseId)
  previousDocs.set(baseId, now)
  const roots = document.querySelectorAll('[data-sanity*="' + baseId + '"]')
  result.roots = Array.from(roots)
  if (!before) return result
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
          if (n.parentElement) result.texts.push(n.parentElement)
        }
        re.lastIndex = 0
      }
    })
  }
  return result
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

// "Pending" feedback so editors know a change is on its way: a progress bar across the top, an
// "Updating…" pill, a dashed outline plus dim on the edited card, and a shimmer in place of the
// changed text. Approved mock: owner-visuals/reach-radio-nextjs/preview-skeleton/v1-mock.html.
// Lives only in this Studio-only bundle.
const waiting = []
let pill
let bar
let styleTag
const PENDING_CSS =
  '[data-vp-pending]{opacity:.7;outline:2px dashed #8bd450;outline-offset:3px}' +
  '[data-vp-skel],[data-vp-skel] *{color:transparent!important}' +
  '[data-vp-skel]{background:linear-gradient(90deg,#4a5360 25%,#6b7685 50%,#4a5360 75%);' +
  'background-size:200% 100%;animation:vp-sh 1.2s linear infinite;border-radius:4px}' +
  '@keyframes vp-sh{to{background-position:-200% 0}}' +
  '@keyframes vp-run{0%{width:5%}100%{width:95%}}' +
  '@media (prefers-reduced-motion:reduce){[data-vp-skel]{animation:none!important}.vp-bar{animation:none!important;width:60%!important}}'
function showPending(marks) {
  if (!styleTag) {
    styleTag = document.createElement('style')
    styleTag.textContent = PENDING_CSS
  }
  if (!styleTag.isConnected) document.head.appendChild(styleTag)
  if (!bar) {
    bar = document.createElement('div')
    bar.className = 'vp-bar'
    bar.style.cssText =
      'position:fixed;top:0;left:0;height:3px;width:5%;background:#8bd450;z-index:2147483000;' +
      'pointer-events:none;animation:vp-run 1.4s ease-in-out infinite'
  }
  if (!bar.isConnected) document.body.appendChild(bar)
  if (!pill) {
    pill = document.createElement('div')
    pill.textContent = 'Updating…'
    pill.setAttribute('role', 'status')
    pill.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483000;padding:6px 12px;border-radius:9999px;' +
      'background:#8bd450;color:#10200a;font:600 12px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4);' +
      'pointer-events:none'
  }
  if (!pill.isConnected) document.body.appendChild(pill)
  if (!pendingSince) {
    pendingSince = Date.now()
    pill.textContent = 'Updating…'
    slowTimer = setTimeout(() => {
      if (pill) pill.textContent = 'Taking longer than usual…'
    }, SLOW_MS)
  }
  if (marks) {
    marks.roots.forEach((el) => el.setAttribute('data-vp-pending', ''))
    marks.texts.forEach((el) => el.setAttribute('data-vp-skel', ''))
  }
}
// Pending ends when the re-render request has finished, not after a fixed guess. Next.js
// fetches the new page with an RSC request; count those that are in flight. If the update
// is still pending after SLOW_MS the pill says so; after GIVE_UP_MS the pending state is dropped.
const SLOW_MS = 6000
const GIVE_UP_MS = 30000
const MIN_PENDING_MS = 1400
let inflight = 0
let slowTimer
let pendingSince = 0
const nativeFetch = window.fetch.bind(window)
window.fetch = function (input, init) {
  const url = typeof input === 'string' ? input : input && input.url
  const isRsc = (typeof url === 'string' && url.includes('_rsc=')) || (init && init.headers && JSON.stringify(init.headers).toLowerCase().includes('"rsc"'))
  if (!isRsc) return nativeFetch(input, init)
  inflight++
  const p = nativeFetch(input, init)
  const dec = () => { inflight = Math.max(0, inflight - 1) }
  p.then(dec, dec)
  return p
}
function scheduleRefresh(marks) {
  showPending(marks)
  clearTimeout(timer)
  // Returned promise settles once the page has re-rendered, so the Studio's own refresh
  // indicator stays on until then too. Earlier calls settle together with the last.
  const done = new Promise((resolve) => waiting.push(resolve))
  timer = setTimeout(() => {
    const router = window.next && window.next.router
    const started = Date.now()
    if (router && typeof router.refresh === 'function') router.refresh()
    else window.location.reload()
    const poll = () => {
      const waited = Date.now() - started
      if ((waited >= MIN_PENDING_MS && inflight === 0) || Date.now() - pendingSince >= GIVE_UP_MS) {
        hidePending()
        waiting.splice(0).forEach((resolve) => resolve())
      } else setTimeout(poll, 200)
    }
    setTimeout(poll, MIN_PENDING_MS)
  }, 150)
  return done
}
function hidePending() {
  clearTimeout(slowTimer)
  pendingSince = 0
  if (pill && pill.isConnected) pill.remove()
  if (bar && bar.isConnected) bar.remove()
  document.querySelectorAll('[data-vp-pending]').forEach((el) => el.removeAttribute('data-vp-pending'))
  document.querySelectorAll('[data-vp-skel]').forEach((el) => el.removeAttribute('data-vp-skel'))
}

enableVisualEditing({
  zIndex: 1000,
  history: historyAdapter,
  // Draft edits arrive as source "mutation". Ask the Next.js router to re-render the page in
  // place (no full reload, scroll and state are kept); fall back to a reload if it is missing.
  refresh: (payload) => {
    const marks = payload && payload.source === 'mutation' ? patchText(payload.document) : null
    if (marks) marks.texts.push(...focusedFieldTexts(marks.roots))
    return scheduleRefresh(marks)
  },
})

// Discard changes (and Publish) delete the draft document. The Studio sends no
// presentation/refresh for that, only a presentation/snapshot-event whose event is a mutation
// with transition "disappear" on a "drafts." id. Treat it like an edit: show the pending state
// on the affected document and re-render the page so the preview falls back to the published text.
window.addEventListener('message', (e) => {
  const d = e && e.data
  const ev = d && d.type === 'presentation/snapshot-event' && d.data && d.data.event
  if (!ev || ev.type !== 'mutation' || ev.transition !== 'disappear') return
  if (typeof ev.documentId !== 'string' || !ev.documentId.startsWith('drafts.')) return
  const baseId = ev.documentId.slice('drafts.'.length)
  previousDocs.delete(baseId)
  const roots = Array.from(document.querySelectorAll('[data-sanity*="' + baseId + '"]'))
  const texts = []
  roots.forEach((root) => {
    if (root.matches('[data-vp-field]')) texts.push(root)
    root.querySelectorAll('[data-vp-field]').forEach((el) => texts.push(el))
  })
  document.querySelectorAll('[data-vp-field]').forEach((el) => {
    if (!el.closest('[data-sanity]')) texts.push(el)
  })
  scheduleRefresh({ roots, texts })
})
