'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

type PendingSubmitButtonProps = {
  children: ReactNode
  className?: string
  disabled?: boolean
  pendingLabel?: string
}

export function PendingSubmitButton({
  children,
  className,
  disabled = false,
  pendingLabel = 'Submitting…',
}: PendingSubmitButtonProps) {
  const { pending } = useFormStatus()

  return (
    <button
      aria-live="polite"
      className={className}
      disabled={disabled || pending}
      type="submit"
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
    </button>
  )
}
