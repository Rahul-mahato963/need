'use client'

import { useState } from 'react'

export function LoginPasswordField() {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <label className="grid gap-[7px] text-[0.82rem] font-extrabold text-[#17221f]">
      Password
      <span className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input autoComplete="current-password" className="min-h-11 w-full min-w-0 rounded-md border border-[#e5ddd0] bg-[#f6f3ed] px-3 py-[11px] text-[#17221f]" minLength={8} name="password" required type={showPassword ? 'text' : 'password'} />
        <button aria-pressed={showPassword} className="rounded-md border border-[#cfc8bb] bg-white px-3 text-sm font-extrabold text-[#096b68]" onClick={() => setShowPassword((shown) => !shown)} type="button">
          {showPassword ? 'Hide' : 'Show'}
        </button>
      </span>
    </label>
  )
}
