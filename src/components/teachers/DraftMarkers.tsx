// Draft Mode only markers. Callers render these only when the teacher has no published document,
// so visitors get no extra markup. No client JS of its own.
export function DraftBanner() {
  return (
    <div role="status" className="rounded-lg bg-amber-400 text-black px-4 py-3 text-sm mb-4">
      <strong>Draft, not published.</strong> Visitors cannot see this page until you publish it.
    </div>
  )
}

const PILL = 'rounded-full bg-amber-400 text-black text-[10px] font-bold uppercase tracking-wide px-2 py-[2px]'

/** Default: absolutely placed top left of a `relative` photo. `inline`: sits in a text row. */
export function DraftBadge({ inline = false }: { inline?: boolean }) {
  return (
    <span className={inline ? `inline-block mr-1.5 align-middle ${PILL}` : `absolute top-2 left-2 z-10 inline-block ${PILL}`}>
      Draft
    </span>
  )
}
