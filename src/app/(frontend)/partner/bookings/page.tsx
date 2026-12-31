import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

import { acceptPartnerBooking } from './actions'
import { logoutCustomer } from '../../booking-actions'
import { PendingSubmitButton } from '../../PendingSubmitButton'
import {
  cn,
  emptyStateClass,
  logoutActionClass,
  pageHeroClass,
  PageShell,
  primaryActionClass,
  secondaryActionClass,
  sectionClass,
} from '../../components'

export const dynamic = 'force-dynamic'

type PartnerBooking = {
  address: string
  assignedPartner?: number | { id: number; name?: string | null } | null
  customer?: number | { id: number; name?: string | null; email?: string | null } | null
  estimatedPrice: number
  id: number
  locationMapLink?: string | null
  phone: string
  scheduledDate: string
  service?: number | { id: number } | null
  serviceCategoryName?: string | null
  serviceName: string
  status: 'cancelled' | 'completed' | 'confirmed' | 'in-progress' | 'pending'
  timeSlot: string
}

type PartnerApplication = {
  kycStatus: string
  workRoles?: Array<{ role: string }> | null
  services?: Array<number | { id: number }> | null
  serviceNames?: Array<{ name: string }> | null
  status: string
}
type PartnerAccount = { partnerWorkRoles?: Array<{ role: string }> | null }

type PartnerBookingsPageProps = {
  searchParams: Promise<{ accepted?: string; error?: string }>
}

const relationId = (value: number | { id: number } | null | undefined) =>
  typeof value === 'number' ? value : value?.id

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-NP', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))

const formatPrice = (value: number) =>
  new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', maximumFractionDigits: 0 }).format(value)

export default async function PartnerBookingsPage({ searchParams }: PartnerBookingsPageProps) {
  const params = await searchParams
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })

  if (!auth.user || auth.user.collection !== 'customers' || auth.user.accountType !== 'service-partner') {
    redirect('/login?role=service-partner&next=%2Fpartner%2Fbookings')
  }
  const accountId = auth.user.id

  const req = await createLocalReq({ user: auth.user }, payload)
  const [applicationsResult, bookingResult] = await Promise.all([
    payload.find({
      collection: 'partner-applications',
      depth: 1,
      limit: 100,
      overrideAccess: true,
      req,
      sort: '-updatedAt',
      where: { account: { equals: accountId } },
    }),
    payload.find({
      collection: 'bookings',
      depth: 1,
      limit: 500,
      overrideAccess: true,
      req,
      sort: '-createdAt',
    }),
  ])

  const applications = applicationsResult.docs as PartnerApplication[]
  const application = applications.find((item) => item.status === 'approved') ?? applications[0]
  const partnerAccount = await payload.findByID({ collection: 'customers', id: accountId, depth: 0, overrideAccess: true, req }) as PartnerAccount
  const applicationServiceIds = new Set(
    (application?.services ?? []).map((service) => relationId(service)).filter((id): id is number => id !== undefined),
  )
  const applicationServiceNames = new Set((application?.serviceNames ?? []).map(({ name }) => name.trim().toLowerCase()))
  const applicationRoles = new Set([
    ...applications.flatMap((item) => (item.workRoles ?? []).map(({ role }) => role.trim().toLowerCase())),
    ...(partnerAccount.partnerWorkRoles ?? []).map(({ role }) => role.trim().toLowerCase()),
  ])
  const bookingServiceIds = (bookingResult.docs as PartnerBooking[]).map((booking) => relationId(booking.service)).filter((id): id is number => id !== undefined)
  const serviceCategoryById = new Map<number, string>()
  const serviceCategoryByName = new Map<string, string>()
  if (bookingServiceIds.length || bookingResult.docs.length) {
    const serviceDocs = await payload.find({ collection: 'services', depth: 1, limit: 500, overrideAccess: true, req })
    for (const service of serviceDocs.docs as Array<{ id: number; name: string; category?: number | { name?: string } }>) {
      const categoryName = typeof service.category === 'object' ? service.category?.name?.trim().toLowerCase() : undefined
      if (categoryName) {
        serviceCategoryById.set(service.id, categoryName)
        serviceCategoryByName.set(service.name.trim().toLowerCase(), categoryName)
      }
    }
  }
  const bookings = (bookingResult.docs as PartnerBooking[]).filter((booking) => {
        const assignedToCurrentPartner = relationId(booking.assignedPartner) === accountId
        const assignedToOtherPartner = Boolean(booking.assignedPartner) && !assignedToCurrentPartner
        const unassignedRequest = !booking.assignedPartner && (booking.status === 'pending' || booking.status === 'confirmed')
        const matchesWorkCategory = applicationServiceIds.has(relationId(booking.service) ?? -1) ||
          applicationServiceNames.has(booking.serviceName.trim().toLowerCase()) ||
          applicationRoles.has((booking.serviceCategoryName || serviceCategoryById.get(relationId(booking.service) ?? -1) || serviceCategoryByName.get(booking.serviceName.trim().toLowerCase()) || '').trim().toLowerCase())
        return assignedToCurrentPartner || (matchesWorkCategory && (unassignedRequest || assignedToOtherPartner))
      })

  return (
    <PageShell>
      <section className={pageHeroClass}>
        <div className="mx-auto flex max-w-[1120px] items-start justify-between gap-5 max-[760px]:grid">
          <div>
            <p className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Partner dashboard</p>
            <h1 className="mt-2 text-[clamp(2.4rem,5vw,4.8rem)] font-black leading-[1.02]">Booking requests &amp; history</h1>
            <p className="mt-3 max-w-[680px] text-[#60706b]">Customer bookings for the work roles you selected appear here automatically. Review the customer details and accept a request when you are available.</p>
          </div>
          {/* <div className="flex flex-wrap gap-2.5">
            <Link className={secondaryActionClass} href="/account">My profile</Link>
            <form action={logoutCustomer}>
              <PendingSubmitButton className={cn(logoutActionClass, 'cursor-pointer disabled:cursor-wait disabled:opacity-70')} pendingLabel="Logging out…">
                Log out
              </PendingSubmitButton>
            </form>
          </div> */}
        </div>
      </section>
      <section className={sectionClass}>
        <div className="mx-auto grid max-w-[1120px] gap-4">
          {params.accepted ? (
            <p className="rounded-md bg-[#e8f4ec] px-3 py-[11px] font-extrabold text-[#236334]" role="status">Booking accepted. It is now assigned to you.</p>
          ) : null}
          {params.error === 'unavailable' ? (
            <p className="rounded-md bg-[#fff4d4] px-3 py-[11px] font-extrabold text-[#795600]" role="status">That booking is no longer available or does not match your selected services.</p>
          ) : null}
          {params.error === 'invalid' ? (
            <p className="rounded-md bg-[#fdece8] px-3 py-[11px] font-extrabold text-[#a7341f]" role="status">Choose a valid booking request.</p>
          ) : null}
          {bookings.length > 0 ? (
            bookings.map((booking) => (
              <article className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-lg border border-[rgba(23,34,31,0.1)] bg-white p-[18px] shadow-[0_16px_42px_rgba(23,34,31,0.05)] max-[760px]:grid-cols-1" key={booking.id}>
                <div className="min-w-0">
                  {relationId(booking.assignedPartner) !== undefined && relationId(booking.assignedPartner) !== accountId ? (
                    <div className="mb-3 rounded-md bg-[#fff4d4] px-3 py-2.5 text-sm font-extrabold text-[#795600]">
                      Booked by another service partner{booking.assignedPartner && typeof booking.assignedPartner === 'object' && booking.assignedPartner.name ? ` (${booking.assignedPartner.name})` : ''}. This request is no longer available.
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[1.25rem] font-black leading-tight">{booking.serviceName}</h2>
                    <span className="rounded-md bg-[#eef4f0] px-2.5 py-1 text-[0.8rem] font-black capitalize text-[#096b68]">{booking.status.replaceAll('-', ' ')}</span>
                  </div>
                  <p className="mt-2 text-[#60706b]">{formatDate(booking.scheduledDate)} at {booking.timeSlot}</p>
                  {relationId(booking.assignedPartner) === undefined || relationId(booking.assignedPartner) === accountId ? <div className="mt-4 grid gap-1 rounded-md bg-[#f6f3ed] p-3">
                    <span className="text-xs font-black uppercase tracking-wider text-[#096b68]">Customer details</span>
                    {booking.customer && typeof booking.customer === 'object' ? <p className="font-extrabold text-[#17221f]">{booking.customer.name || booking.customer.email || `Customer #${booking.customer.id}`}</p> : <p className="font-extrabold text-[#17221f]">Customer</p>}
                    {booking.customer && typeof booking.customer === 'object' && booking.customer.email ? <p className="text-sm text-[#60706b]">{booking.customer.email}</p> : null}
                    <a className="w-fit text-sm font-bold text-[#096b68]" href={`tel:${booking.phone}`}>{booking.phone}</a>
                    <p className="leading-[1.55] text-[#60706b]">{booking.address}</p>
                    {booking.locationMapLink ? <a className="w-fit text-sm font-extrabold text-[#096b68]" href={booking.locationMapLink} rel="noreferrer" target="_blank">Open customer location</a> : null}
                  </div> : null}
                </div>
                <div className="grid content-start justify-items-end gap-3 max-[760px]:justify-items-start">
                  <strong className="text-[1.12rem] text-[#096b68]">{formatPrice(booking.estimatedPrice)}</strong>
                  {(booking.status === 'pending' || booking.status === 'confirmed') && !booking.assignedPartner ? (
                    <form action={acceptPartnerBooking}>
                      <input name="bookingId" type="hidden" value={booking.id} />
                      <PendingSubmitButton className={cn(primaryActionClass, 'cursor-pointer disabled:cursor-wait disabled:opacity-70')} pendingLabel="Accepting…">
                        Accept request
                      </PendingSubmitButton>
                    </form>
                  ) : null}
                </div>
              </article>
            ))
          ) : (
            <div className={cn(emptyStateClass, 'grid gap-3')}>
              <p>No customer booking requests match your selected work roles right now.</p>
              <Link className={secondaryActionClass} href="/account">Back to my profile</Link>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  )
}
