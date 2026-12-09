import { sanityFetch } from '@/lib/sanity/client'
import { teacherListQuery, fullScheduleQuery } from '@/lib/sanity/queries'
import type { TeacherSummary, TeacherWithSchedule } from '@/lib/sanity/types'
import { attachEditIds } from '@/lib/sanity/edit-attribute'

export async function fetchAllTeacherData(): Promise<{
  teachers: TeacherSummary[]
  scheduleTeachers: TeacherWithSchedule[]
}> {
  const [teachers, scheduleTeachers] = await Promise.all([
    sanityFetch<Array<TeacherSummary & { _id?: string }>>(teacherListQuery, {}, { tags: ['teachers'] }),
    sanityFetch<Array<TeacherWithSchedule & { _id?: string }>>(fullScheduleQuery, {}, { tags: ['teachers'] }),
  ])
  const [teachersWithIds, scheduleWithIds] = await Promise.all([
    attachEditIds(teachers),
    attachEditIds(scheduleTeachers),
  ])
  return { teachers: teachersWithIds, scheduleTeachers: scheduleWithIds }
}
