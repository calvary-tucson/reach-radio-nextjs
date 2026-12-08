import { isDraftMode } from '@/lib/sanity/draft'

/**
 * Value for a `data-sanity` attribute that makes the teacher photo click-to-edit in the Studio
 * Presentation tool. Plain string (no next-sanity import) so visitors never load preview code.
 * Undefined unless Draft Mode is on, so visitor HTML carries no data-sanity attributes.
 */
export async function teacherPhotoEditAttribute(teacher: { _id?: string }): Promise<string | undefined> {
  if (!teacher._id || !(await isDraftMode())) return undefined
  return `id=${teacher._id.replace(/^drafts\./, '')};type=teacher;path=photo;base=%2F`
}
