'use server'

import config from '@payload-config'
import { login, logout } from '@payloadcms/next/auth'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { createLocalReq, getPayload } from 'payload'

import { visitingServiceCharge } from '@/lib/pricing'
import { fallbackServices } from '@/lib/need-data'

const cleanString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')

const timeSlots = ['09:00', '10:00', '14:00', '17:00'] as const

type TimeSlot = (typeof timeSlots)[number]

const isTimeSlot = (value: string): value is TimeSlot => timeSlots.includes(value as TimeSlot)

const toCoordinate = (value: FormDataEntryValue | null, min: number, max: number) => {
  const coordinate = Number(cleanString(value))

  if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) {
    return undefined
  }

  return coordinate
}

const toSafeNextPath = (value: FormDataEntryValue | null, fallback = '/account/bookings') => {
  const path = cleanString(value)

  return path.startsWith('/') && !path.startsWith('//') ? path : fallback
}

const getPayloadAndUser = async () => {
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })

  return { auth, payload }
}

export async function submitBooking(formData: FormData) {
  const serviceId = Number(cleanString(formData.get('service')))
  const scheduledDate = cleanString(formData.get('date'))
  const timeSlotValue = cleanString(formData.get('time'))
  const paymentMethod = cleanString(formData.get('paymentMethod'))
  const phone = cleanString(formData.get('phone'))
  const address = cleanString(formData.get('address'))
  const locationLatitude = toCoordinate(formData.get('locationLatitude'), -90, 90)
  const locationLongitude = toCoordinate(formData.get('locationLongitude'), -180, 180)
  const returnTo = toSafeNextPath(formData.get('returnTo'))
  const hasLocation = locationLatitude !== undefined && locationLongitude !== undefined
  const locationMapLink = hasLocation
    ? `https://www.google.com/maps?q=${locationLatitude.toFixed(6)},${locationLongitude.toFixed(6)}`
    : undefined

  if (
    !serviceId ||
    !scheduledDate ||
    !isTimeSlot(timeSlotValue) ||
    !phone ||
    !address ||
    (paymentMethod !== 'cash' && paymentMethod !== 'esewa')
  ) {
    redirect(`${returnTo}?booking=missing`)
  }

  const { auth, payload } = await getPayloadAndUser()

  if (!auth.user || auth.user.collection !== 'customers' || auth.user.accountType === 'service-partner') {
    redirect(`/login?role=customer&next=${encodeURIComponent(returnTo)}`)
  }

  if (paymentMethod === 'esewa') {
    const siteSettings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    if (!siteSettings.esewaId?.trim() || !siteSettings.whatsappNumber?.trim()) {
      redirect('/book?booking=payment-unavailable')
    }
  }

  const req = await createLocalReq({ user: auth.user }, payload)
  let service: { categoryName?: string; id: number; name: string; persisted: boolean } | undefined
  try {
    const storedService = await payload.findByID({
      collection: 'services',
      id: serviceId,
      depth: 1,
      req,
    })
    const categoryName = typeof storedService.category === 'object' && storedService.category ? storedService.category.name : undefined
    service = { categoryName, id: storedService.id, name: storedService.name, persisted: true }
  } catch (error) {
    if ((error as { status?: number }).status !== 404) throw error
    const fallbackService = fallbackServices.find((item) => item.id === serviceId)
    if (fallbackService) service = { categoryName: fallbackService.categoryName, id: fallbackService.id, name: fallbackService.name, persisted: false }
  }

  if (!service) redirect('/book?booking=service-unavailable')

  await payload.create({
    collection: 'bookings',
    data: {
      address,
      customer: auth.user.id,
      estimatedPrice: visitingServiceCharge,
      locationLatitude,
      locationLongitude,
      locationMapLink,
      paymentMethod,
      paymentStatus: 'pending',
      phone,
      scheduledDate,
      service: service.persisted ? service.id : undefined,
      serviceName: service.name,
      serviceCategoryName: service.categoryName,
      status: 'pending',
      timeSlot: timeSlotValue,
    },
    draft: false,
    overrideAccess: false,
    req,
  })

  redirect('/account/bookings?created=1')
}

export async function loginCustomer(formData: FormData) {
  const email = cleanString(formData.get('email')).toLowerCase()
  const password = cleanString(formData.get('password'))
  const requestedAccountType = cleanString(formData.get('role'))
  const accountType = requestedAccountType === 'service-partner' ? 'service-partner' : requestedAccountType === 'customer' ? 'customer' : undefined
  const requestedNext = toSafeNextPath(formData.get('next'), '/account')
  const next = accountType === 'service-partner'
    ? requestedNext.startsWith('/partner') || requestedNext.startsWith('/account') ? requestedNext : '/account'
    : requestedNext.startsWith('/partner') ? '/account' : requestedNext

  if (!email || !password) {
    redirect(`/login?error=missing&next=${encodeURIComponent(next)}${accountType ? `&role=${accountType}` : ''}`)
  }

  let loggedInAccountType: 'customer' | 'service-partner' | undefined
  try {
    const result = await login({
      collection: 'customers',
      config,
      email,
      password,
    })
    if (!result.user) throw new Error('Login did not return a customer account')
    loggedInAccountType = result.user.accountType === 'service-partner' ? 'service-partner' : 'customer'
  } catch {
    redirect(`/login?error=invalid&next=${encodeURIComponent(next)}${accountType ? `&role=${accountType}` : ''}`)
  }

  if (accountType && loggedInAccountType !== accountType) {
    redirect('/account?error=wrong-role')
  }

  redirect(next)
}

export async function registerCustomer(formData: FormData) {
  const email = cleanString(formData.get('email')).toLowerCase()
  const password = cleanString(formData.get('password'))
  const confirmPassword = cleanString(formData.get('confirmPassword'))
  const accountType = cleanString(formData.get('accountType')) === 'service-partner' ? 'service-partner' : 'customer'
  const requestedNext = toSafeNextPath(formData.get('next'), '/account')
  const next = accountType === 'service-partner'
    ? requestedNext.startsWith('/partner') || requestedNext.startsWith('/account') ? requestedNext : '/account'
    : requestedNext.startsWith('/partner') ? '/account' : requestedNext

  if (!email || password.length < 8) {
    redirect(`/register?error=invalid&next=${encodeURIComponent(next)}&role=${accountType}`)
  }
  if (password !== confirmPassword) {
    redirect(`/register?error=password-mismatch&next=${encodeURIComponent(next)}&role=${accountType}`)
  }

  const payload = await getPayload({ config })

  try {
    await payload.create({
      collection: 'customers',
      data: {
        accountType,
        email,
        password,
      },
    })
  } catch {
    redirect(`/register?error=exists&next=${encodeURIComponent(next)}&role=${accountType}`)
  }

  await login({
    collection: 'customers',
    config,
    email,
    password,
  })

  redirect(next)
}

export async function logoutCustomer() {
  await logout({ config })

  redirect('/login')
}
