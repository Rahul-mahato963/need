'use server'

import config from '@payload-config'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

type PartnerApplication = {
  kycStatus: string
  services?: Array<number | { id: number }> | null
  serviceNames?: Array<{ name: string }> | null
  status: string
}

type BookingRecord = {
  id: number
  service?: number | { id: number } | null
  serviceName: string
  status: string
}

const getRelationshipId = (value: number | { id: number } | null | undefined) =>
  typeof value === 'number' ? value : value?.id

const getApprovedApplication = async (payload: Awaited<ReturnType<typeof getPayload>>, accountId: number) => {
  const result = await payload.find({
    collection: 'partner-applications',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    sort: '-updatedAt',
    where: {
      and: [
        { account: { equals: accountId } },
        { status: { equals: 'approved' } },
        { kycStatus: { equals: 'verified' } },
      ],
    },
  })

  return result.docs[0] as PartnerApplication | undefined
}

const matchesPartnerWork = (booking: BookingRecord, application: PartnerApplication) => {
  const serviceId = getRelationshipId(booking.service)
  const partnerServiceIds = (application.services ?? []).map((service) => getRelationshipId(service)).filter((id): id is number => id !== undefined)
  if (serviceId !== undefined && partnerServiceIds.includes(serviceId)) return true

  const selectedNames = (application.serviceNames ?? []).map(({ name }) => name.trim().toLowerCase())
  return selectedNames.includes(booking.serviceName.trim().toLowerCase())
}

export async function acceptPartnerBooking(formData: FormData) {
  const bookingId = Number(formData.get('bookingId'))
  if (!Number.isInteger(bookingId) || bookingId < 1) redirect('/partner/bookings?error=invalid')

  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })
  if (!auth.user || auth.user.collection !== 'customers' || auth.user.accountType !== 'service-partner') {
    redirect('/login?role=service-partner&next=%2Fpartner%2Fbookings')
  }

  const application = await getApprovedApplication(payload, auth.user.id)
  if (!application) redirect('/partner/bookings?error=not-approved')

  const booking = await payload.findByID({
    collection: 'bookings',
    id: bookingId,
    depth: 0,
    overrideAccess: true,
  }) as BookingRecord

  if (booking.status !== 'pending' || !matchesPartnerWork(booking, application)) {
    redirect('/partner/bookings?error=unavailable')
  }

  const updateResult = await payload.update({
    collection: 'bookings',
    where: {
      and: [
        { id: { equals: bookingId } },
        { status: { equals: 'pending' } },
      ],
    },
    data: {
      assignedPartner: auth.user.id,
      status: 'confirmed',
    },
    overrideAccess: true,
  })
  if (updateResult.docs.length === 0) redirect('/partner/bookings?error=unavailable')

  redirect('/partner/bookings?accepted=1')
}

