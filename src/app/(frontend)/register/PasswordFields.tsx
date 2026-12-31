'use client'

import { useState } from 'react'

const labelClass = 'grid gap-[7px] text-[0.82rem] font-extrabold text-[#17221f]'
const inputClass = 'min-h-11 w-full min-w-0 rounded-md border border-[#e5ddd0] bg-[#f6f3ed] px-3 py-[11px] text-[#17221f]'

export function PasswordFields() {
  const [showPassword, setShowPassword] = useState(false)
  const inputType = showPassword ? 'text' : 'password'

  return (
    <>
      <label className={labelClass}>
        Password
        <span className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input autoComplete="new-password" className={inputClass} minLength={8} name="password" required type={inputType} />
          <button aria-pressed={showPassword} className="rounded-md border border-[#cfc8bb] bg-white px-3 text-sm font-extrabold text-[#096b68]" onClick={() => setShowPassword((shown) => !shown)} type="button">
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </span>
      </label>
      <label className={labelClass}>
        Confirm password
        <input autoComplete="new-password" className={inputClass} minLength={8} name="confirmPassword" required type={inputType} />
      </label>
    </>
  )
}
