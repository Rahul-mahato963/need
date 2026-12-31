'use server'

import config from '@payload-config'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

type PartnerApplication = {
  kycStatus: string
  workRoles?: Array<{ role: string }> | null
  services?: Array<number | { id: number }> | null
  serviceNames?: Array<{ name: string }> | null
  status: string
}
type PartnerAccount = { partnerWorkRoles?: Array<{ role: string }> | null }

type BookingRecord = {
  assignedPartner?: number | { id: number } | null
  id: number
  service?: number | { id: number; category?: number | { name?: string } } | null
  serviceCategoryName?: string | null
  serviceName: string
  status: string
}

const getRelationshipId = (value: number | { id: number } | null | undefined) =>
  typeof value === 'number' ? value : value?.id

const matchesPartnerWork = (booking: BookingRecord, applications: PartnerApplication[], account: PartnerAccount) => {
  const serviceId = getRelationshipId(booking.service)
  const partnerServiceIds = applications.flatMap((application) => (application.services ?? []).map((service) => getRelationshipId(service)).filter((id): id is number => id !== undefined))
  if (serviceId !== undefined && partnerServiceIds.includes(serviceId)) return true

  const selectedNames = applications.flatMap((application) => (application.serviceNames ?? []).map(({ name }) => name.trim().toLowerCase()))
  const selectedRoles = [
    ...applications.flatMap((application) => (application.workRoles ?? []).map(({ role }) => role.trim().toLowerCase())),
    ...(account.partnerWorkRoles ?? []).map(({ role }) => role.trim().toLowerCase()),
  ]
  const serviceCategory = booking.service && typeof booking.service === 'object' ? booking.service.category : undefined
  const categoryName = booking.serviceCategoryName || (typeof serviceCategory === 'object' ? serviceCategory.name : '')
  return selectedNames.includes(booking.serviceName.trim().toLowerCase()) || selectedRoles.includes(categoryName?.trim().toLowerCase() || '')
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

  const [applicationResult, partnerAccount] = await Promise.all([
    payload.find({ collection: 'partner-applications', depth: 0, limit: 100, overrideAccess: true, sort: '-updatedAt', where: { account: { equals: auth.user.id } } }),
    payload.findByID({ collection: 'customers', id: auth.user.id, depth: 0, overrideAccess: true }),
  ])
  const applications = applicationResult.docs as PartnerApplication[]

  const booking = await payload.findByID({
    collection: 'bookings',
    id: bookingId,
    depth: 1,
    overrideAccess: true,
  }) as BookingRecord

  const isUnassignedRequest = !booking.assignedPartner && (booking.status === 'pending' || booking.status === 'confirmed')
  if (!isUnassignedRequest || !matchesPartnerWork(booking, applications, partnerAccount as PartnerAccount)) {
    redirect('/partner/bookings?error=unavailable')
  }

  const updateResult = await payload.update({
    collection: 'bookings',
    where: {
      and: [
        { id: { equals: bookingId } },
        { status: { in: ['pending', 'confirmed'] } },
        { assignedPartner: { equals: null } },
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

