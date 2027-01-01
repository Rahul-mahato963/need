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
  PageShell,
  primaryActionClass,
  secondaryActionClass,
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
  'in-progress': 'bg-[#eaf0fb] text-[#315b9a]',
  pending: 'bg-[#fff4d4] text-[#795600]',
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

const bookingsHeroClass = 'border-b border-[#dce8e2] bg-[#eef4f0] px-[clamp(18px,4vw,56px)] py-[clamp(30px,4vw,48px)]'
const bookingsSectionClass = 'px-[clamp(18px,4vw,56px)] py-[clamp(24px,3vw,38px)]'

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
      <section className={bookingsHeroClass}>
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-5 max-[760px]:grid max-[760px]:grid-cols-[minmax(0,1fr)_auto] max-[760px]:items-start max-[760px]:gap-3">
          <div className="min-w-0">
            <p className="text-[0.76rem] font-black uppercase tracking-[0.12em] text-[#096b68]">Customer account</p>
<h2 className="mt-1.5 text-[clamp(1.5rem,2.5vw,2rem)] font-black leading-tight tracking-[-0.015em]">
  My bookings
</h2>
           
          </div>
          <div className="flex flex-wrap gap-2.5 max-[760px]:col-start-2 max-[760px]:row-start-1 max-[760px]:justify-self-end">
            <form action={logoutCustomer}>
              <PendingSubmitButton className={cn(logoutActionClass, 'cursor-pointer disabled:cursor-wait disabled:opacity-70')} pendingLabel="Logging out…">
                Log out
              </PendingSubmitButton>
            </form>
          </div>
        </div>
      </section>
      <section className={bookingsSectionClass}>
        <div className="mx-auto grid max-w-[1120px] gap-3">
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
                className="grid grid-cols-[minmax(0,1fr)_210px] gap-5 rounded-xl border border-[#e2e9e5] bg-white p-5 shadow-[0_6px_22px_rgba(23,34,31,0.045)] max-[760px]:grid-cols-1 max-[760px]:gap-4 max-[760px]:p-4"
                key={booking.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-black leading-tight tracking-[-0.015em]">{booking.serviceName}</h2>
                    <span className={cn('rounded-full px-3 py-1.5 text-xs font-extrabold', statusClass[booking.status])}>
                      {statusLabel[booking.status]}
                    </span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm font-semibold text-[#60706b]">
                    <span>{formatDate(booking.scheduledDate)}</span><span aria-hidden="true" className="text-[#a7b4ae]">/</span><span>{booking.timeSlot}</span>
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 rounded-lg border border-[#e8eeea] bg-[#f8faf8] p-4 max-[520px]:grid-cols-1">
                    <div className="min-w-0">
                      <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Service address</span>
                      <p className="mt-1 text-sm leading-relaxed text-[#43514b]">{booking.address}</p>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Contact phone</span>
                      <a className="mt-1 inline-block text-sm font-bold text-[#096b68] hover:underline" href={`tel:${booking.phone}`}>{booking.phone}</a>
                    </div>
                    {booking.locationMapLink ? (
                      <a className="col-span-full w-fit text-sm font-extrabold text-[#096b68] hover:underline max-[520px]:col-span-1" href={booking.locationMapLink} rel="noreferrer" target="_blank">
                        Open shared location
                      </a>
                    ) : null}
                  </div>
                  {booking.paymentMethod ? (
                    <div className="mt-3 grid gap-2 rounded-lg border border-[#e8eeea] bg-[#f8faf8] p-4 text-sm">
                      {booking.paymentMethod === 'esewa' ? (
                        <p>
                          Pay the visit charge to eSewa ID <strong>{siteSettings.esewaId || 'Contact NEEDO support for the eSewa ID.'}</strong>, then share the transaction ID with us.
                        </p>
                      ) : (
                        <p>Cash selected. Pay the visit charge to the technician at the visit.</p>
                      )}
                      <p className="font-bold text-[#43514b]">Payment status: <span className={booking.paymentStatus === 'paid' ? 'text-[#236334]' : 'text-[#795600]'}>{booking.paymentStatus === 'paid' ? 'Paid' : 'Pending confirmation'}</span></p>
                      {booking.paymentMethod === 'esewa' && siteSettings.whatsappNumber ? (
                        <a
                          className="inline-flex min-h-10 w-fit items-center rounded-md bg-[#096b68] px-3 py-2 font-extrabold text-white hover:bg-[#075a57]"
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
                <div className="grid content-start justify-items-end gap-4 border-l border-[#edf1ee] pl-5 max-[760px]:grid-cols-[1fr_auto] max-[760px]:items-center max-[760px]:justify-items-start max-[760px]:border-l-0 max-[760px]:border-t max-[760px]:pl-0 max-[760px]:pt-4">
                  <div>
                    <span className="block text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-[#788780]">Estimated total</span>
                    <strong className="mt-1 block text-xl font-black tracking-[-0.02em] text-[#096b68]">{formatPrice(booking.estimatedPrice)}</strong>
                  </div>
                  <Link className={cn(secondaryActionClass, 'max-[760px]:col-start-2 max-[760px]:row-start-1')} href="/book">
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
