export interface TeacherSummary {
  name: string
  slug: string
  title: string | null
  photo: string | null
  lqip?: string
  /** Raw query value, always stripped by `attachEditIds` before reaching components. */
  _id?: string
  /** Set only in Draft Mode (see attachEditIds). */
  editAttribute?: string
  /** Set only in Draft Mode: true when the teacher has no published document. */
  draftOnly?: boolean
}

export interface ScheduleTime {
  startTime: string
  endTime: string
}

export interface ScheduleDay {
  day: string
  times: ScheduleTime[]
}

export interface TeacherDetail extends TeacherSummary {
  /** Separate fields so Studio preview can click-to-edit each part; `name` stays the joined value. */
  /** Document id, used only to build the Studio click-to-edit attribute in Draft Mode. */
  _id?: string
  firstName?: string
  lastName?: string
  subtitle: string | null
  links: { title: string; url: string }[]
  schedule: ScheduleDay[]
}


export type TeacherWithSchedule = TeacherSummary & { schedule: ScheduleDay[] }

export interface NowPlaying {
  title: string
  artist: string
}
