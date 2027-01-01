import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

import { acceptPartnerBooking } from './actions'
import { PendingSubmitButton } from '../../PendingSubmitButton'
import {
  cn,
  emptyStateClass,
  PageShell,
  primaryActionClass,
  secondaryActionClass,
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

const partnerBookingsHeroClass = 'border-b border-[#dce8e2] bg-[#eef4f0] px-[clamp(18px,4vw,56px)] py-[clamp(30px,4vw,52px)]'
const partnerBookingsSectionClass = 'px-[clamp(18px,4vw,56px)] py-[clamp(24px,3vw,38px)]'
const bookingStatusClass = (status: PartnerBooking['status']) => {
  switch (status) {
    case 'pending': return 'bg-[#fff4d4] text-[#795600]'
    case 'confirmed': return 'bg-[#e6f3f1] text-[#096b68]'
    case 'in-progress': return 'bg-[#eaf0fb] text-[#315b9a]'
    case 'completed': return 'bg-[#e8f4ec] text-[#236334]'
    case 'cancelled': return 'bg-[#fdece8] text-[#a7341f]'
  }
}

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
      <section className={partnerBookingsHeroClass}>
        <div className="mx-auto max-w-[1120px]">
          <p className="text-[0.78rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Partner dashboard</p>
          <h1 className="mt-2 text-[clamp(2rem,4vw,3.25rem)] font-black leading-[1.04] tracking-[-0.025em]">Booking requests &amp; history</h1>
          <p className="mt-3 max-w-[680px] leading-relaxed text-[#60706b]">Requests matching your selected work appear here. Review the details and accept a booking when you are available.</p>
        </div>
      </section>
      <section className={partnerBookingsSectionClass}>
        <div className="mx-auto grid max-w-[1120px] gap-3">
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
              <article className="grid grid-cols-[minmax(0,1fr)_210px] gap-5 rounded-xl border border-[#e2e9e5] bg-white p-5 shadow-[0_6px_22px_rgba(23,34,31,0.045)] max-[760px]:grid-cols-1 max-[760px]:gap-4 max-[760px]:p-4" key={booking.id}>
                <div className="min-w-0">
                  {relationId(booking.assignedPartner) !== undefined && relationId(booking.assignedPartner) !== accountId ? (
                    <div className="mb-4 rounded-lg border border-[#f0dfaa] bg-[#fff8e5] px-3.5 py-3 text-sm font-bold text-[#795600]">
                      Booked by another service partner{booking.assignedPartner && typeof booking.assignedPartner === 'object' && booking.assignedPartner.name ? ` (${booking.assignedPartner.name})` : ''}. This request is no longer available.
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-black leading-tight tracking-[-0.015em]">{booking.serviceName}</h2>
                    <span className={cn('rounded-full px-3 py-1.5 text-xs font-extrabold capitalize', bookingStatusClass(booking.status))}>{booking.status.replaceAll('-', ' ')}</span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm font-semibold text-[#60706b]">
                    <span>{formatDate(booking.scheduledDate)}</span><span aria-hidden="true" className="text-[#a7b4ae]">/</span><span>{booking.timeSlot}</span>
                  </p>
                  {relationId(booking.assignedPartner) === undefined || relationId(booking.assignedPartner) === accountId ? (
                    <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 rounded-lg border border-[#e8eeea] bg-[#f8faf8] p-4 max-[520px]:grid-cols-1">
                      <div className="min-w-0">
                        <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Customer</span>
                        <p className="mt-1 truncate font-bold text-[#17221f]">{booking.customer && typeof booking.customer === 'object' ? booking.customer.name || booking.customer.email || `Customer #${booking.customer.id}` : 'Customer'}</p>
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Phone</span>
                        <a className="mt-1 inline-block font-bold text-[#096b68] hover:underline" href={`tel:${booking.phone}`}>{booking.phone}</a>
                      </div>
                      {booking.customer && typeof booking.customer === 'object' && booking.customer.email ? (
                        <div className="min-w-0">
                          <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Email</span>
                          <a className="mt-1 block truncate text-sm font-semibold text-[#096b68] hover:underline" href={`mailto:${booking.customer.email}`}>{booking.customer.email}</a>
                        </div>
                      ) : null}
                      <div className="min-w-0">
                        <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Address</span>
                        <p className="mt-1 text-sm leading-relaxed text-[#43514b]">{booking.address}</p>
                      </div>
                      {booking.locationMapLink ? <a className="col-span-full w-fit text-sm font-extrabold text-[#096b68] hover:underline max-[520px]:col-span-1" href={booking.locationMapLink} rel="noreferrer" target="_blank">Open customer location</a> : null}
                    </div>
                  ) : null}
                </div>
                <div className="grid content-start justify-items-end gap-4 border-l border-[#edf1ee] pl-5 max-[760px]:grid-cols-[1fr_auto] max-[760px]:items-center max-[760px]:justify-items-start max-[760px]:border-l-0 max-[760px]:border-t max-[760px]:pl-0 max-[760px]:pt-4">
                  <div>
                    <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Estimated price</span>
                    <strong className="mt-1 block text-xl font-black tracking-[-0.02em] text-[#096b68]">{formatPrice(booking.estimatedPrice)}</strong>
                  </div>
                  {(booking.status === 'pending' || booking.status === 'confirmed') && !booking.assignedPartner ? (
                    <form action={acceptPartnerBooking} className="max-[760px]:col-start-2 max-[760px]:row-start-1">
                      <input name="bookingId" type="hidden" value={booking.id} />
                      <PendingSubmitButton className={cn(primaryActionClass, 'cursor-pointer whitespace-nowrap disabled:cursor-wait disabled:opacity-70')} pendingLabel="Accepting...">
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
