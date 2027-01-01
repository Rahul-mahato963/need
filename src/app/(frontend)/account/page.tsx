import Image from 'next/image'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

import config from '@payload-config'
import { saveAccountProfile, savePartnerWork } from './actions'
import {
  cn,
  detailCardClass,
  emptyStateClass,
  formErrorClass,
  formPanelClass,
  inputClass,
  labelClass,
  PageShell,
  panelHeadingClass,
  panelKickerClass,
  panelTitleClass,
  primaryActionClass,
  secondaryActionClass,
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
  partnerServices?: Array<number | { id: number }> | null
  partnerWorkRoles?: Array<{ role: string }> | null
  partnerAvailability?: Array<{ option: string }> | null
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
const partnerWorkRoles = ['AC Service', 'CCTV & Security', 'Carpentry', 'Cleaning', 'Electrical', 'Gardening', 'Maintenance', 'Painting', 'Pest Control', 'Plumbing']
const accountHeroClass = 'border-b border-[#dce8e2] bg-[#eef4f0] px-[clamp(18px,4vw,56px)] py-[clamp(26px,4vw,42px)]'
const accountSectionClass = 'px-[clamp(18px,4vw,56px)] py-[clamp(24px,3vw,38px)]'

type AccountPageProps = {
  searchParams: Promise<{
    edit?: string
    error?: string
    updated?: string
    'work-error'?: string
    'work-edit'?: string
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
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const selectedAvailability = new Set((account.partnerAvailability ?? []).map(({ option }) => option))
  const selectedRoles = new Set((account.partnerWorkRoles ?? []).map(({ role }) => role))
  const hasSubmittedWork = selectedRoles.size > 0 && selectedAvailability.size > 0
  const isEditingWork = params['work-edit'] === '1'

  return (
    <PageShell>
      <section className={accountHeroClass}>
        <div className="mx-auto grid max-w-[1120px] grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-4 max-[760px]:grid-cols-[56px_minmax(0,1fr)] max-[760px]:gap-3">
          <div className="relative grid h-[76px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-[#096b68] text-[1.75rem] font-black text-white shadow-[0_4px_14px_rgba(9,107,104,0.16)] max-[760px]:h-[56px] max-[760px]:w-[56px] max-[760px]:text-[1.35rem]">
            {avatar?.url ? (
              <Image alt={avatar.alt || `${isPartner ? 'Service partner' : account.name || 'Account'} profile photo`} className="object-cover" fill sizes="76px" src={avatar.url} />
            ) : (
              isPartner ? 'P' : (account.name?.trim().slice(0, 1) || account.email.slice(0, 1)).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            {isPartner ? (
              <>
                <span className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Service partner account</span>
                <h1 className="mt-1 text-[clamp(1.8rem,4vw,2.8rem)] font-black leading-[1.05] tracking-[-0.02em]">Partner profile</h1>
              </>
            ) : (
              <>
                <span className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Customer profile</span>
                <h1 className="mt-1 text-[clamp(1.8rem,4vw,2.8rem)] font-black leading-[1.05] tracking-[-0.02em]">{account.name || 'Complete your profile'}</h1>
                <p className="mt-1.5 text-[0.94rem] text-[#60706b]"><span>Login email</span>: {account.email}</p>
              </>
            )}
          </div>
        </div>
      </section>

      {isPartner ? (
        <section className={accountSectionClass}>
          <div className="mx-auto grid max-w-[1120px] gap-4">
            {hasSubmittedWork && !isEditingWork ? (
              <section className={cn(detailCardClass, 'grid gap-5')}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className={panelKickerClass}>Your work</span>
                    <h2 className={panelTitleClass}>Work and availability</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="inline-flex min-h-[42px] cursor-not-allowed items-center rounded-md bg-[#e8f4ec] px-4 font-extrabold text-[#236334]" disabled type="button">Submitted</button>
                    <PendingNavigationLink className={secondaryActionClass} href="/account?work-edit=1">Edit</PendingNavigationLink>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><h3 className="mb-2 text-sm font-extrabold text-[#60706b]">Services</h3><div className="flex flex-wrap gap-2">{[...selectedRoles].map((role) => <span className="rounded-md bg-[#eef4f0] px-3 py-2 text-sm font-bold text-[#064e4b]" key={role}>{role}</span>)}</div></div>
                  <div><h3 className="mb-2 text-sm font-extrabold text-[#60706b]">Available days</h3><div className="flex flex-wrap gap-2">{days.filter((day) => selectedAvailability.has(day)).map((day) => <span className="rounded-md bg-[#eef4f0] px-3 py-2 text-sm font-bold text-[#064e4b]" key={day}>{day}</span>)}</div></div>
                </div>
              </section>
            ) : (
              <form action={savePartnerWork} className={cn(formPanelClass, 'w-full max-w-none')}>
                <div className={panelHeadingClass}>
                  <span className={panelKickerClass}>Your work</span>
                  <strong className={panelTitleClass}>{isEditingWork ? 'Edit your work and availability' : 'Choose your work and availability'}</strong>
                  <p className="mt-2 text-[#60706b]">Select the roles you are joining for and the days you can work. The admin team can review your choices and matching customer requests will appear in your booking requests.</p>
                </div>
                {isEditingWork ? <input name="editing" type="hidden" value="1" /> : null}
                {params['work-error'] === 'roles' ? <p className={formErrorClass} role="alert">Select at least one service.</p> : null}
                {params['work-error'] === 'availability' ? <p className={formErrorClass} role="alert">Select at least one day you are available.</p> : null}
                <div className="grid grid-cols-2 gap-2.5 max-[760px]:grid-cols-1">{partnerWorkRoles.map((role) => <label className="flex min-h-[54px] cursor-pointer items-center gap-3 rounded-md border border-[#e5ddd0] bg-[#f6f3ed] px-3 py-2.5" key={role}><input className="h-4 w-4 accent-[#096b68]" defaultChecked={selectedRoles.has(role)} name="partnerWorkRoles" type="checkbox" value={role}/><strong>{role}</strong></label>)}</div>
                <fieldset className="mt-5 grid gap-2 border-0 p-0"><legend className="mb-2 font-extrabold">Which days can you work?</legend><div className="grid grid-cols-2 gap-2.5 max-[760px]:grid-cols-1">{days.map((day) => <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-[#e5ddd0] bg-[#f6f3ed] px-3 py-2.5 font-bold" key={day}><input className="accent-[#096b68]" defaultChecked={selectedAvailability.has(day)} name="day" type="checkbox" value={day}/>{day}</label>)}</div></fieldset>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <PendingSubmitButton className={`${primaryActionClass} w-fit cursor-pointer disabled:opacity-70`} pendingLabel={isEditingWork ? 'Saving changes...' : 'Submitting...'}>{isEditingWork ? 'Save changes' : 'Submit my work and availability'}</PendingSubmitButton>
                  {isEditingWork ? <PendingNavigationLink className={secondaryActionClass} href="/account">Cancel</PendingNavigationLink> : null}
                </div>
              </form>
            )}
            {/* <div className={cn(detailCardClass, 'grid gap-3')}>
              <h2 className="text-2xl font-black">Partner applications</h2>
              {partnerHistory.length ? partnerHistory.map((application) => <article className="grid gap-2 rounded-md border border-[rgba(23,34,31,0.1)] bg-[#f6f3ed] p-3.5" key={application.id}><strong>Application #{application.id} ÃƒÆ’Ã¢â‚¬Å¡- {readableStatus(application.status)}</strong><p className="text-[#60706b]">{application.serviceArea} ÃƒÆ’Ã¢â‚¬Å¡- Verification: {readableStatus(application.kycStatus)}</p>{application.kycStatus !== 'verified' ? <PendingNavigationLink className={cn(secondaryActionClass, 'w-fit')} href={`/partner/kyc?application=${application.id}`}>Continue verification</PendingNavigationLink> : null}</article>) : <p className={emptyStateClass}>No partner application submitted yet.</p>}
              <PendingNavigationLink className={cn(primaryActionClass, 'w-fit')} href="/partner/bookings">View booking requests and history</PendingNavigationLink>
            </div> */}
          </div>
        </section>
      ) : null}

      {!isPartner || params.edit ? (
      <section className={accountSectionClass}>
        <div className="mx-auto grid max-w-[820px] grid-cols-1 items-start gap-5">
          {!isPartner || params.edit ? (
          <form action={saveAccountProfile} className={cn(formPanelClass, 'gap-5')} encType="multipart/form-data">
            <div className={panelHeadingClass}>
              <span className={panelKickerClass}>Account details</span>
              <strong className={panelTitleClass}>Edit profile</strong>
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
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 max-[640px]:grid-cols-1">
              <label className={labelClass}>
                Full name
                <input autoComplete="name" className={inputClass} defaultValue={account.name || ''} name="name" required type="text" />
              </label>
              <label className={labelClass}>
                Phone number
                <input autoComplete="tel" className={inputClass} defaultValue={account.phone || ''} name="phone" placeholder="+977 98XXXXXXXX" required type="tel" />
              </label>
              <label className={labelClass}>
                Login email
                <input className={cn(inputClass, 'bg-[#ebe8e1]')} readOnly type="email" value={account.email} />
              </label>
              <label className={labelClass}>
                Profile photo
                <input accept="image/*" className={`${inputClass} cursor-pointer py-[9px] max-[760px]:text-[0.84rem]`} name="avatar" type="file" />
              </label>
              <label className={cn(labelClass, 'col-span-full max-[640px]:col-span-1')}>
                Address
                <textarea autoComplete="street-address" className={inputClass} defaultValue={account.address || ''} name="address" required rows={3} />
              </label>
            </div>
            <PendingSubmitButton className={`${primaryActionClass} w-fit cursor-pointer disabled:cursor-wait disabled:opacity-70`} pendingLabel="Saving profile...">
              Save profile
            </PendingSubmitButton>
          </form>
          ) : null}

          {/* {!isPartner ? (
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
                        {application.serviceArea} ÃƒÆ’Ã¢â‚¬Å¡- <span>Updated</span> {formatDate(application.updatedAt)}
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
          ) : null} */}
        </div>
      </section>
      ) : null}
    </PageShell>
  )
}
