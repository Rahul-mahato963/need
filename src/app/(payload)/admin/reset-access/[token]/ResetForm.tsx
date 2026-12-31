'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'

export default function AdminPasswordResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isComplete, setIsComplete] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    if (password !== confirmPassword) {
      setMessage('The passwords do not match.')
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, token }),
      })
      const result = await response.json() as { errors?: Array<{ message?: string }>; message?: string }
      if (!response.ok) {
        setMessage(result.errors?.[0]?.message || result.message || 'Password reset failed. The reset link may have expired; request a new one.')
        return
      }
      setIsComplete(true)
    } catch {
      setMessage('Could not reach the server. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isComplete) {
    return <section className="grid gap-4 rounded-lg border border-[#d7e5dd] bg-white p-6 shadow-sm">
      <p className="font-bold text-[#236334]" role="status">Password reset complete. Sign in with your new password.</p>
      <Link className="w-fit rounded-md bg-[#096b68] px-5 py-3 font-extrabold text-white" href="/admin/login">Go to admin login</Link>
    </section>
  }

  return <form className="grid gap-4 rounded-lg border border-[#e5ddd0] bg-white p-6 shadow-sm" onSubmit={submit}>
    <label className="grid gap-2 font-bold text-[#17221f]">New password
      <input autoComplete="new-password" className="min-h-12 rounded-md border border-[#cfc8bb] px-3 font-normal" minLength={8} onChange={(event) => setPassword(event.target.value)} required type={showPassword ? 'text' : 'password'} value={password} />
    </label>
    <label className="grid gap-2 font-bold text-[#17221f]">Confirm new password
      <input autoComplete="new-password" className="min-h-12 rounded-md border border-[#cfc8bb] px-3 font-normal" minLength={8} onChange={(event) => setConfirmPassword(event.target.value)} required type={showPassword ? 'text' : 'password'} value={confirmPassword} />
    </label>
    <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-bold text-[#34423d]"><input checked={showPassword} className="h-4 w-4 accent-[#096b68]" onChange={(event) => setShowPassword(event.target.checked)} type="checkbox" />Show password</label>
    {message ? <p className="rounded-md bg-[#fdece8] px-3 py-2.5 text-sm font-bold text-[#a7341f]" role="alert">{message}</p> : null}
    <button className="min-h-12 rounded-md bg-[#096b68] px-5 font-extrabold text-white disabled:cursor-wait disabled:opacity-60" disabled={isSaving} type="submit">{isSaving ? 'Saving…' : 'Save new password'}</button>
  </form>
}
