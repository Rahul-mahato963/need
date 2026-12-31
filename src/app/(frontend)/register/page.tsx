import Link from 'next/link'

import { registerCustomer } from '../booking-actions'
import { PendingSubmitButton } from '../PendingSubmitButton'
import {
  cn,
  formErrorClass,
  inputClass,
  labelClass,
  pageHeroClass,
  PageShell,
  primaryActionClass,
  secondaryActionClass,
} from '../components'

export const dynamic = 'force-dynamic'

type RegisterPageProps = {
  searchParams: Promise<{
    error?: string
    next?: string
    role?: string
  }>
}

const registerErrorMessages: Record<string, string> = {
  exists: 'This email already has an account. Log in instead.',
  invalid: 'Enter a valid email and a password with at least 8 characters.',
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams
  const accountType = params.role === 'service-partner' ? 'service-partner' : 'customer'
  const next = params.next?.startsWith('/') && !params.next.startsWith('//')
    ? params.next
    : '/account'
  const errorMessage = params.error ? registerErrorMessages[params.error] : undefined

  return (
    <PageShell>
      <section className={pageHeroClass}>
        <div className="mx-auto grid max-w-[520px] gap-5">
          <div>
            <h1 className="text-[clamp(2.2rem,5vw,4rem)] font-black leading-[1.02] tracking-[0]">
              Create your NEEDO account
            </h1>
            <p className="mt-3 text-[#60706b]">
              Choose whether you want to book home services or offer services as a partner.
            </p>
          </div>
          <form action={registerCustomer} className="grid gap-3.5 rounded-lg border border-[rgba(23,34,31,0.1)] bg-white p-[clamp(18px,3vw,28px)]">
            <input name="next" type="hidden" value={next} />
            <fieldset className="grid gap-2.5 border-0 p-0">
              <legend className={labelClass}>I want to</legend>
              <label className="grid cursor-pointer grid-cols-[auto_1fr] items-start gap-3 rounded-md border border-[#dbe5df] bg-[#f6f3ed] p-3.5">
                <input className="mt-1 accent-[#096b68]" defaultChecked={accountType === 'customer'} name="accountType" type="radio" value="customer" />
                <span className="grid gap-1">
                  <strong>Book home services</strong>
                  <span className="text-[0.9rem] font-normal text-[#60706b]">Create a customer profile and manage your bookings.</span>
                </span>
              </label>
              <label className="grid cursor-pointer grid-cols-[auto_1fr] items-start gap-3 rounded-md border border-[#dbe5df] bg-[#f6f3ed] p-3.5">
                <input className="mt-1 accent-[#096b68]" defaultChecked={accountType === 'service-partner'} name="accountType" type="radio" value="service-partner" />
                <span className="grid gap-1">
                  <strong>Offer services as a partner</strong>
                  <span className="text-[0.9rem] font-normal text-[#60706b]">Create a partner profile and submit your service application.</span>
                </span>
              </label>
            </fieldset>
            {errorMessage ? <p className={formErrorClass}>{errorMessage}</p> : null}
            <label className={labelClass}>
              Email
              <input className={inputClass} name="email" required type="email" />
            </label>
            <label className={labelClass}>
              Password
              <input className={inputClass} minLength={8} name="password" required type="password" />
            </label>
            <PendingSubmitButton className={primaryActionClass} pendingLabel="Creating account…">
              Create account
            </PendingSubmitButton>
            <Link className={cn(secondaryActionClass, 'w-full')} href={`/login?role=${accountType}&next=${encodeURIComponent(next)}`}>
              Already have an account
            </Link>
          </form>
        </div>
      </section>
    </PageShell>
  )
}
