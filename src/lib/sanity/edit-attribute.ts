import { isDraftMode } from '@/lib/sanity/draft'
import { teacherDocAttribute, teacherFieldAttribute } from '@/lib/sanity/edit-path'

/**
 * Value for a `data-sanity` attribute that makes the teacher photo click-to-edit in the Studio
 * Presentation tool. Plain string (no next-sanity import) so visitors never load preview code.
 * Undefined unless Draft Mode is on, so visitor HTML carries no data-sanity attributes.
 */
export async function teacherPhotoEditAttribute(teacher: { _id?: string }): Promise<string | undefined> {
  if (!(await isDraftMode())) return undefined
  return teacherFieldAttribute(teacher._id, 'photo')
}

/** Same for the schedule array (used by the stat chips). */
export async function teacherScheduleEditAttribute(teacher: { _id?: string }): Promise<string | undefined> {
  if (!(await isDraftMode())) return undefined
  return teacherFieldAttribute(teacher._id, 'schedule')
}

/**
 * Drops `_id` from every item and, only in Draft Mode, adds `editAttribute` (the finished
 * document-level data-sanity string). Visitor data stays identical to before click-to-edit.
 */
export async function attachEditIds<T extends { _id?: string }>(
  items: T[]
): Promise<Array<Omit<T, '_id'> & { editAttribute?: string }>> {
  const draft = await isDraftMode()
  return items.map(({ _id, ...rest }) => {
    const editAttribute = draft ? teacherDocAttribute(_id) : undefined
    return editAttribute ? { ...rest, editAttribute } : rest
  })
}
