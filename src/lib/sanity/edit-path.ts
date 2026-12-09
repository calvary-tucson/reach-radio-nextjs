// Pure string builders for data-sanity values. No imports. Server code only (edit-attribute.ts).
// The overlay decoder requires a non-empty `path` and `base`, or it silently drops the node.
const cleanId = (id: string) => id.replace(/^drafts\./, '')

export function teacherFieldAttribute(id: string | undefined, path: string): string | undefined {
  if (!id) return undefined
  return `id=${cleanId(id)};type=teacher;path=${path};base=%2F`
}

/** Card-level marker: opens the teacher document with the first-name field focused. */
export function teacherDocAttribute(id?: string): string | undefined {
  return teacherFieldAttribute(id, 'name.first')
}
