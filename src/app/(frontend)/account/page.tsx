import Image from 'next/image'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

import config from '@payload-config'
import { saveAccountProfile } from './actions'
import { logoutCustomer } from '../booking-actions'
import {
  cn,
  detailCardClass,
  emptyStateClass,
  formErrorClass,
  formPanelClass,
  inputClass,
  labelClass,
  logoutActionClass,
  pageHeroClass,
  PageShell,
  panelHeadingClass,
  panelKickerClass,
  panelNoteClass,
  panelTitleClass,
  primaryActionClass,
  secondaryActionClass,
  sectionClass,
} from '../components'
import { PendingNavigationLink } from '../PendingNavigationLink'
import { PendingSubmitButton } from '../PendingSubmitButton'
import { formatPrice } from '@/lib/need-data'

export const dynamic = 'force-dynamic'

type ProfileMedia = {
  alt?: string | null
  url?: string | null
}

type AccountProfile = {
  accountType?: 'customer' | 'service-partner' | null
  address?: string | null
  avatar?: number | ProfileMedia | null
  email: string
  id: number
  name?: string | null
  phone?: string | null
}

type BookingHistoryItem = {
  address: string
  estimatedPrice: number
  id: number
  scheduledDate: string
  serviceName: string
  status: string
  timeSlot: string
}

type PartnerApplicationHistoryItem = {
  applicantName: string
  id: number
  kycStatus: string
  serviceNames?: { name: string }[] | null
  serviceArea: string
  status: string
  updatedAt: string
}

type AccountPageProps = {
  searchParams: Promise<{
    edit?: string
    error?: string
    updated?: string
  }>
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-NP', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))

const readableStatus = (value: string) => value.replaceAll('-', ' ')

const statusClass = (value: string) =>
  value === 'completed' || value === 'verified'
    ? 'bg-[#e8f4ec] text-[#236334]'
    : value === 'rejected' || value === 'cancelled'
      ? 'bg-[#fdece8] text-[#a7341f]'
      : 'bg-[#eef4f0] text-[#096b68]'

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })

  if (!auth.user || auth.user.collection !== 'customers') {
    redirect('/login?next=%2Faccount')
  }

  const req = await createLocalReq({ user: auth.user }, payload)
  const [accountResult, historyResult] = await Promise.all([
    payload.findByID({
      collection: 'customers',
      id: auth.user.id,
      depth: 1,
      overrideAccess: false,
      req,
    }),
    auth.user.accountType === 'service-partner'
      ? payload.find({
          collection: 'partner-applications',
          depth: 0,
          limit: 20,
          overrideAccess: false,
          req,
          sort: '-updatedAt',
        })
      : payload.find({
          collection: 'bookings',
          depth: 0,
          limit: 20,
          overrideAccess: false,
          req,
          sort: '-createdAt',
        }),
  ])

  const account = accountResult as AccountProfile
  const isPartner = account.accountType === 'service-partner'
  const avatar = account.avatar && typeof account.avatar === 'object' ? account.avatar : null
  const bookingHistory = isPartner ? [] : (historyResult.docs as BookingHistoryItem[])
  const partnerHistory = isPartner ? (historyResult.docs as PartnerApplicationHistoryItem[]) : []

  return (
    <PageShell>
      <section className={pageHeroClass}>
        <div className="mx-auto grid max-w-[1120px] grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-5 max-[760px]:grid-cols-[72px_minmax(0,1fr)] max-[760px]:gap-3">
          <div className="relative grid h-[88px] w-[88px] shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-[#096b68] text-[2rem] font-black text-white max-[760px]:h-[72px] max-[760px]:w-[72px]">
            {avatar?.url ? (
              <Image alt={avatar.alt || `${isPartner ? 'Service partner' : account.name || 'Account'} profile photo`} className="object-cover" fill sizes="88px" src={avatar.url} />
            ) : (
              isPartner ? 'P' : (account.name?.trim().slice(0, 1) || account.email.slice(0, 1)).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            {isPartner ? (
              <>
                <span className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Service partner account</span>
                <h1 className="mt-2 text-[clamp(2.2rem,5vw,4rem)] font-black leading-[1.02] tracking-[0]">Partner profile</h1>
              </>
            ) : (
              <>
                <span className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Customer profile</span>
                <h1 className="mt-2 text-[clamp(2.2rem,5vw,4rem)] font-black leading-[1.02] tracking-[0]">{account.name || 'Complete your profile'}</h1>
                <p className="mt-2 text-[#60706b]"><span>Login email</span>: {account.email}</p>
              </>
            )}
          </div>
          {!isPartner ? (
          <div className="ml-auto flex flex-wrap items-center gap-2.5 max-[760px]:col-start-2 max-[760px]:ml-0">
            <form action={logoutCustomer}>
              <PendingSubmitButton className={logoutActionClass} pendingLabel="Logging out…">Log out</PendingSubmitButton>
            </form>
          </div>
          ) : null}
        </div>
      </section>

      {!isPartner || params.edit ? (
      <section className={sectionClass}>
        <div className="mx-auto grid max-w-[1120px] grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-start gap-5 max-[900px]:grid-cols-1">
          {!isPartner || params.edit ? (
          <form action={saveAccountProfile} className={formPanelClass} encType="multipart/form-data">
            <div className={panelHeadingClass}>
              <span className={panelKickerClass}>Account details</span>
              <strong className={panelTitleClass}>Your profile</strong>
            </div>
            {params.updated ? (
              <p className="rounded-md bg-[#e8f4ec] px-3 py-[11px] text-[0.92rem] font-extrabold text-[#236334]" role="status">
                Profile saved.
              </p>
            ) : null}
            {params.error === 'wrong-role' ? (
              <p className="rounded-md bg-[#fff4d4] px-3 py-[11px] text-[0.92rem] font-extrabold text-[#795600]" role="status">
                You are signed in. This page shows the profile linked to your login.
              </p>
            ) : null}
            {params.error === 'missing' ? (
              <p className={formErrorClass} role="alert">Enter your name, phone number, and address.</p>
            ) : null}
            {params.error === 'avatar' ? (
              <p className={formErrorClass} role="alert">Choose an image file for your profile photo.</p>
            ) : null}
            <label className={labelClass}>
              Login email
              <input className={cn(inputClass, 'bg-[#ebe8e1]')} readOnly type="email" value={account.email} />
            </label>
            <label className={labelClass}>
              Full name
              <input autoComplete="name" className={inputClass} defaultValue={account.name || ''} name="name" required type="text" />
            </label>
            <label className={labelClass}>
              Phone number
              <input autoComplete="tel" className={inputClass} defaultValue={account.phone || ''} name="phone" placeholder="+977 98XXXXXXXX" required type="tel" />
            </label>
            <label className={labelClass}>
              Address
              <textarea autoComplete="street-address" className={inputClass} defaultValue={account.address || ''} name="address" required rows={3} />
            </label>
            <label className={labelClass}>
              Profile photo
              <input accept="image/*" className={`${inputClass} cursor-pointer py-[9px] max-[760px]:text-[0.84rem]`} name="avatar" type="file" />
            </label>
            <p className={panelNoteClass}>Your email stays the same as the one you use to log in.</p>
            <PendingSubmitButton className={`${primaryActionClass} w-full cursor-pointer disabled:cursor-wait disabled:opacity-70`} pendingLabel="Saving profile…">
              Save profile
            </PendingSubmitButton>
          </form>
          ) : null}

          {!isPartner ? (
          <section className={cn(detailCardClass, 'grid gap-4')}>
            <div>
              <span className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#e7664c]">
                {isPartner ? 'Partner activity' : 'Booking activity'}
              </span>
              <h2 className="mt-2 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight">
                {isPartner ? 'Application history' : 'Your bookings'}
              </h2>
              <p className="mt-2 text-[#60706b]">
                {isPartner
                  ? 'Follow your service partner applications and verification progress here.'
                  : 'Your recent home service requests and their current status.'}
              </p>
            </div>

            {isPartner ? (
              <>
                <PendingNavigationLink className={cn(primaryActionClass, 'w-fit')} href="/partner/bookings">
                  View matching booking requests
                </PendingNavigationLink>
                {partnerHistory.length > 0 ? (
                <div className="grid gap-3">
                  {partnerHistory.map((application) => (
                    <article className="grid gap-2 rounded-md border border-[rgba(23,34,31,0.1)] bg-[#f6f3ed] p-3.5" key={application.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>Application #{application.id}</strong>
                        <span className={cn('rounded-md px-2.5 py-1 text-[0.78rem] font-black capitalize', statusClass(application.status))}>
                          {readableStatus(application.status)}
                        </span>
                      </div>
                      {application.serviceNames?.length ? (
                        <p className="text-[0.9rem] text-[#60706b]">
                          {application.serviceNames.map((service) => service.name).join(', ')}
                        </p>
                      ) : null}
                      <p className="text-[0.9rem] text-[#60706b]">
                        {application.serviceArea} · <span>Updated</span> {formatDate(application.updatedAt)}
                      </p>
                      <p className="text-[0.9rem] font-bold text-[#60706b]">Verification: {readableStatus(application.kycStatus)}</p>
                      {application.kycStatus !== 'verified' ? (
                        <PendingNavigationLink className={cn(secondaryActionClass, 'mt-1 w-fit')} href={`/partner/kyc?application=${application.id}`}>
                          Continue verification
                        </PendingNavigationLink>
                      ) : null}
                    </article>
                  ))}
                </div>
                ) : (
                  <div className={cn(emptyStateClass, 'grid gap-3')}>
                    <p>You have not sent a partner application yet.</p>
                    <PendingNavigationLink className={secondaryActionClass} href="/partner">Start partner application</PendingNavigationLink>
                  </div>
                )}
              </>
            ) : bookingHistory.length > 0 ? (
              <div className="grid gap-3">
                {bookingHistory.slice(0, 5).map((booking) => (
                  <article className="grid gap-2 rounded-md border border-[rgba(23,34,31,0.1)] bg-[#f6f3ed] p-3.5" key={booking.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{booking.serviceName}</strong>
                      <span className={cn('rounded-md px-2.5 py-1 text-[0.78rem] font-black capitalize', statusClass(booking.status))}>
                        {readableStatus(booking.status)}
                      </span>
                    </div>
                    <p className="text-[0.9rem] text-[#60706b]">{formatDate(booking.scheduledDate)} at {booking.timeSlot}</p>
                    <p className="text-[0.9rem] font-bold text-[#096b68]">{formatPrice(booking.estimatedPrice)}</p>
                  </article>
                ))}
                <PendingNavigationLink className={cn(secondaryActionClass, 'w-fit')} href="/account/bookings">
                  View full booking history
                </PendingNavigationLink>
              </div>
            ) : (
              <div className={cn(emptyStateClass, 'grid gap-3')}>
                <p>You have not booked a service yet.</p>
                <PendingNavigationLink className={primaryActionClass} href="/book">Book a service</PendingNavigationLink>
              </div>
            )}
          </section>
          ) : null}
        </div>
      </section>
      ) : null}
    </PageShell>
  )
}
