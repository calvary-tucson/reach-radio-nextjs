#!/usr/bin/env node
// Captures what a normal visitor receives (no cookies) and compares two captures.
// Usage: capture <out.json> [--port 3100]   |   compare <baseline.json> <candidate.json>
import { readFileSync, writeFileSync } from 'node:fs'

const ROUTES = ['/', '/teachers', '/about']
const EXTRA_ROUTE_ENV = 'FOOTPRINT_TEACHER_SLUG' // set to a real teacher slug to include /teachers/<slug>
const FORBIDDEN = ['visual-editing', 'sanity-preview-secret', 'next-sanity', 'presentation-tool']
const VOLATILE_HEADERS = new Set(['date', 'etag', 'content-length', 'x-nextjs-prerender', 'x-nextjs-stale-time', 'cache-control', 'vary', 'x-nextjs-cache', 'age', 'last-modified'])
const JS_TOLERANCE = 0.01 // 1% total JS bytes

async function capture(outFile, port) {
  const base = `http://localhost:${port}`
  const routes = [...ROUTES]
  if (process.env[EXTRA_ROUTE_ENV]) routes.push(`/teachers/${process.env[EXTRA_ROUTE_ENV]}`)
  const out = { routes: {} }
  for (const route of routes) {
    const res = await fetch(base + route, { redirect: 'manual' })
    const html = await res.text()
    const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.js[^"]*)"/g)].map((m) => m[1]))]
    let totalJsBytes = 0
    const forbiddenHits = []
    for (const a of assets) {
      const body = await (await fetch(base + a)).text()
      totalJsBytes += Buffer.byteLength(body)
      for (const word of FORBIDDEN) if (body.includes(word) || a.includes(word)) forbiddenHits.push(`${a} contains ${word}`)
    }
    for (const word of FORBIDDEN) if (html.includes(word)) forbiddenHits.push(`html of ${route} contains ${word}`)
    const headers = Object.fromEntries([...res.headers].filter(([k]) => !VOLATILE_HEADERS.has(k)).sort())
    out.routes[route] = { status: res.status, headers, scriptCount: assets.length, totalJsBytes, forbiddenHits }
  }
  writeFileSync(outFile, JSON.stringify(out, null, 2))
  console.log(`captured ${routes.length} routes to ${outFile}`)
}

function compare(basePath, candPath) {
  const base = JSON.parse(readFileSync(basePath, 'utf8'))
  const cand = JSON.parse(readFileSync(candPath, 'utf8'))
  const problems = []
  for (const [route, b] of Object.entries(base.routes)) {
    const c = cand.routes[route]
    if (!c) { problems.push(`${route}: missing from candidate`); continue }
    if (c.status !== b.status) problems.push(`${route}: status ${b.status} -> ${c.status}`)
    if (JSON.stringify(c.headers) !== JSON.stringify(b.headers)) problems.push(`${route}: headers differ\n  base: ${JSON.stringify(b.headers)}\n  cand: ${JSON.stringify(c.headers)}`)
    if (c.scriptCount !== b.scriptCount) problems.push(`${route}: script tag count ${b.scriptCount} -> ${c.scriptCount}`)
    const drift = Math.abs(c.totalJsBytes - b.totalJsBytes) / Math.max(1, b.totalJsBytes)
    if (drift > JS_TOLERANCE) problems.push(`${route}: total JS bytes ${b.totalJsBytes} -> ${c.totalJsBytes} (${(drift * 100).toFixed(2)}% > 1%)`)
    for (const hit of c.forbiddenHits) problems.push(`${route}: ${hit}`)
  }
  if (problems.length) { console.error('FOOTPRINT VIOLATIONS:\n' + problems.join('\n')); process.exit(1) }
  console.log('footprint identical to baseline within tolerance; no preview code referenced')
}

const [, , cmd, a, b, ...rest] = process.argv
if (cmd === 'capture') {
  const portIdx = [a, b, ...rest].indexOf('--port')
  const port = portIdx >= 0 ? [a, b, ...rest][portIdx + 1] : '3100'
  await capture(a, port)
} else if (cmd === 'compare') {
  compare(a, b)
} else {
  console.error('usage: capture <out.json> [--port N] | compare <baseline.json> <candidate.json>')
  process.exit(2)
}
