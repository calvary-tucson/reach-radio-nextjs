'use client'

import { useRouter } from 'next/navigation'
import { useModalStore } from '@/lib/stores/modal'
import { cn } from '@/lib/utils'

interface TeacherModalLinkProps {
  slug: string
  name: string
  className?: string
  style?: React.CSSProperties
  'aria-label'?: string
  /** data-sanity value; only set in Draft Mode so visitors get no attribute. */
  editAttribute?: string
  children: React.ReactNode
}

export function TeacherModalLink({
  slug,
  name,
  className,
  style,
  'aria-label': ariaLabel,
  editAttribute,
  children,
}: TeacherModalLinkProps) {
  const router = useRouter()
  const openModal = useModalStore((s) => s.openModal)

  return (
    <button
      type="button"
      onPointerEnter={() => router.prefetch(`/teachers/${slug}`)}
      onPointerDown={() => router.prefetch(`/teachers/${slug}`)}
      onClick={() => {
        // If a modal is already open (e.g. search sheet), stack on top rather than reset
        const store = useModalStore.getState()
        if (store.isOpen) {
          store.pushModal(name)
        } else {
          openModal(name)
        }
        router.push(`/teachers/${slug}`)
      }}
      className={cn('cursor-pointer', className)}
      style={style}
      aria-label={ariaLabel ?? name}
      data-sanity={editAttribute}
    >
      {children}
    </button>
  )
}
