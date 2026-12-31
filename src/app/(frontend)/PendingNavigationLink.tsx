'use client'

import Link from 'next/link'
import { useState, type MouseEvent, type ReactNode } from 'react'

type PendingNavigationLinkProps = {
  children: ReactNode
  className?: string
  href: string
  pendingLabel?: string
}

export function PendingNavigationLink({
  children,
  className,
  href,
  pendingLabel = 'Opening…',
}: PendingNavigationLinkProps) {
  const [pending, setPending] = useState(false)

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (pending) {
      event.preventDefault()
      return
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return

    const destination = new URL(href, window.location.href)
    if (destination.origin !== window.location.origin) return
    if (destination.pathname === window.location.pathname && destination.search === window.location.search) return

    setPending(true)
  }

  return (
    <Link
      aria-busy={pending}
      aria-disabled={pending || undefined}
      className={className}
      href={href}
      onClick={handleClick}
    >
      {pending ? (
        <svg
          aria-hidden="true"
          className="h-4 w-4 animate-spin"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-90" d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
        </svg>
      ) : null}
      <span>{pending ? pendingLabel : children}</span>
    </Link>
  )
}
