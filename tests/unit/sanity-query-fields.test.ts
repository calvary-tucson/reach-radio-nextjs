import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const queriesSource = readFileSync(join(root, 'src/lib/sanity/queries.ts'), 'utf8')
const fixture = JSON.parse(
  readFileSync(join(root, 'tests/fixtures/sanity-settings-fields.json'), 'utf8')
) as Record<string, string[]>

/** Source field names read by the projection of `export const <exportName> = \`...\``. */
function projectedSourceFields(source: string, exportName: string): string[] {
  const start = source.indexOf(`export const ${exportName} =`)
  if (start === -1) throw new Error(`query ${exportName} not found in queries.ts`)
  const open = source.indexOf('`', start)
  const close = source.indexOf('`', open + 1)
  const query = source.slice(open + 1, close)
  const braceStart = query.indexOf('{', query.indexOf(']'))
  if (braceStart === -1) throw new Error(`no projection in ${exportName}`)

  // Walk to the matching close brace, keeping only depth-1 content.
  let depth = 0
  let top = ''
  for (let i = braceStart; i < query.length; i++) {
    const ch = query[i]
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) break
    } else if (depth === 1) top += ch
  }

  const fields: string[] = []
  for (const part of top.split(',')) {
    const item = part.trim()
    if (!item) continue
    // `"alias": field.asset->url` reads `field`; a bare `field` reads itself.
    const aliased = item.match(/^"[^"]+"\s*:\s*([A-Za-z_]\w*)/)
    const bare = item.match(/^([A-Za-z_]\w*)$/)
    const name = aliased?.[1] ?? bare?.[1]
    if (name) fields.push(name)
  }
  return fields
}

describe('settings queries only read fields the schema has', () => {
  const cases: Array<[string, string]> = [
    ['siteSettingsQuery', 'siteSettings'],
    ['appSettingsQuery', 'appSettings'],
  ]

  it.each(cases)('%s', (exportName, type) => {
    const used = projectedSourceFields(queriesSource, exportName)
    expect(used.length).toBeGreaterThan(0)
    const allowed = fixture[type]
    const missing = used.filter((f) => !allowed.includes(f))
    expect(missing, `${exportName} reads fields missing from the ${type} schema list`).toEqual([])
  })

  it('extractor sees aliased and bare fields', () => {
    const fields = projectedSourceFields(queriesSource, 'appSettingsQuery')
    expect(fields).toEqual(
      expect.arrayContaining(['radioAudioURL', 'minAppVersionIos', 'defaultArtwork'])
    )
  })
})
