import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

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
import { formatPrice, getSiteSettings } from '@/lib/need-data'

export const dynamic = 'force-dynamic'

type BookingsPageProps = {
  searchParams: Promise<{
    created?: string
    error?: string
  }>
}

type BookingDoc = {
  id: number
  address: string
  createdAt: string
  estimatedPrice: number
  locationMapLink?: string | null
  paymentMethod?: 'cash' | 'esewa' | null
  paymentStatus?: 'paid' | 'pending' | null
  phone: string
  scheduledDate: string
  serviceName: string
  status: 'cancelled' | 'completed' | 'confirmed' | 'in-progress' | 'pending'
  timeSlot: string
}

const statusClass: Record<BookingDoc['status'], string> = {
  cancelled: 'bg-[#fdece8] text-[#a7341f]',
  completed: 'bg-[#e8f4ec] text-[#236334]',
  confirmed: 'bg-[#e8f3fb] text-[#0b5480]',
  'in-progress': 'bg-[#fff4d4] text-[#795600]',
  pending: 'bg-[#eef4f0] text-[#096b68]',
}

const statusLabel: Record<BookingDoc['status'], string> = {
  cancelled: 'Cancelled',
  completed: 'Completed',
  confirmed: 'Confirmed',
  'in-progress': 'In progress',
  pending: 'Pending',
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-NP', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))

export default async function CustomerBookingsPage({ searchParams }: BookingsPageProps) {
  const params = await searchParams
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })

  if (!auth.user || auth.user.collection !== 'customers' || auth.user.accountType === 'service-partner') {
    if (auth.user?.collection === 'customers' && auth.user.accountType === 'service-partner') redirect('/partner/bookings')
    redirect('/login?role=customer&next=/account/bookings')
  }

  const req = await createLocalReq({ user: auth.user }, payload)
  const result = await payload.find({
    collection: 'bookings',
    depth: 0,
    limit: 50,
    overrideAccess: false,
    req,
    sort: '-createdAt',
  })
  const bookings = result.docs as BookingDoc[]
  const siteSettings = await getSiteSettings()

  return (
    <PageShell>
      <section className={pageHeroClass}>
        <div className="mx-auto flex max-w-[1120px] items-start justify-between gap-5 max-[760px]:grid">
          <div>
            <h1 className="text-[clamp(2.4rem,5vw,4.8rem)] font-black leading-[1.02] tracking-[0]">
              My bookings
            </h1>
            <p className="mt-3 max-w-[680px] text-[#60706b]">
              Track your service requests from review to completion.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link className={secondaryActionClass} href="/account">
              My profile
            </Link>
            <form action={logoutCustomer}>
              <PendingSubmitButton className={cn(logoutActionClass, 'cursor-pointer disabled:cursor-wait disabled:opacity-70')} pendingLabel="Logging out…">
                Log out
              </PendingSubmitButton>
            </form>
          </div>
        </div>
      </section>
      <section className={sectionClass}>
        <div className="mx-auto grid max-w-[1120px] gap-4">
          {params.created ? (
            <p className="rounded-md bg-[#e8f4ec] px-3 py-[11px] text-[0.92rem] font-extrabold text-[#236334]">
              Booking request submitted. We will review it and confirm the provider.
            </p>
          ) : null}
          {params.error === 'wrong-role' ? (
            <p className="rounded-md bg-[#fff4d4] px-3 py-[11px] text-[0.92rem] font-extrabold text-[#795600]" role="status">
              This login belongs to a customer account. You can manage service partner applications from a partner account.
            </p>
          ) : null}
          {bookings.length > 0 ? (
            bookings.map((booking) => (
              <article
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-lg border border-[rgba(23,34,31,0.1)] bg-white p-[18px] shadow-[0_16px_42px_rgba(23,34,31,0.05)] max-[760px]:grid-cols-1"
                key={booking.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[1.25rem] font-black leading-tight">{booking.serviceName}</h2>
                    <span className={cn('rounded-md px-2.5 py-1 text-[0.8rem] font-black', statusClass[booking.status])}>
                      {statusLabel[booking.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-[#60706b]">
                    {formatDate(booking.scheduledDate)} at {booking.timeSlot}
                  </p>
                  <p className="mt-2 leading-[1.55] text-[#60706b]">{booking.address}</p>
                  <p className="mt-1 text-[0.9rem] font-bold text-[#60706b]">{booking.phone}</p>
                  {booking.locationMapLink ? (
                    <a
                      className="mt-2 inline-flex font-black text-[#096b68]"
                      href={booking.locationMapLink}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open shared location
                    </a>
                  ) : null}
                  {booking.paymentMethod ? (
                    <div className="mt-3 grid gap-2 rounded-md bg-[#f6f3ed] p-3 text-[0.9rem]">
                      {booking.paymentMethod === 'esewa' ? (
                        <p>
                          Pay the visit charge to eSewa ID <strong>{siteSettings.esewaId || 'Contact NEEDO support for the eSewa ID.'}</strong>, then share the transaction ID with us.
                        </p>
                      ) : (
                        <p>Cash selected. Pay the visit charge to the technician at the visit.</p>
                      )}
                      <p className="font-bold">Payment status: {booking.paymentStatus === 'paid' ? 'Paid' : 'Pending confirmation'}</p>
                      {booking.paymentMethod === 'esewa' && siteSettings.whatsappNumber ? (
                        <a
                          className="inline-flex w-fit rounded-md bg-[#096b68] px-3 py-2 font-extrabold text-white"
                          href={`https://wa.me/${siteSettings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi NEEDO, I paid ${formatPrice(booking.estimatedPrice)} for booking #${booking.id}. My eSewa transaction ID is: `)}`}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Send payment details on WhatsApp
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="grid content-start gap-3 justify-self-end text-right max-[760px]:justify-self-start max-[760px]:text-left">
                  <strong className="text-[1.12rem] text-[#096b68]">{formatPrice(booking.estimatedPrice)}</strong>
                  <Link className={secondaryActionClass} href="/book">
                    Book again
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <div className={cn(emptyStateClass, 'grid gap-3')}>
              <p>No booking requests yet.</p>
              <Link className={primaryActionClass} href="/book">
                Book a service
              </Link>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  )
}
