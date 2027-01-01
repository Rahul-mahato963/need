'use server'

import { Buffer } from 'node:buffer'

import config from '@payload-config'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload, type File as PayloadFile } from 'payload'

const cleanString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')
const partnerRoleOptions = ['AC Service', 'CCTV & Security', 'Carpentry', 'Cleaning', 'Electrical', 'Gardening', 'Maintenance', 'Painting', 'Pest Control', 'Plumbing']

const toPayloadFile = async (file: File): Promise<PayloadFile> => ({
  data: Buffer.from(await file.arrayBuffer()),
  mimetype: file.type || 'application/octet-stream',
  name: file.name,
  size: file.size,
})

export async function saveAccountProfile(formData: FormData) {
  const name = cleanString(formData.get('name'))
  const phone = cleanString(formData.get('phone'))
  const address = cleanString(formData.get('address'))
  const avatar = formData.get('avatar')

  if (!name || !phone || !address) {
    redirect('/account?edit=1&error=missing')
  }

  if (avatar instanceof File && avatar.size > 0 && !avatar.type.startsWith('image/')) {
    redirect('/account?edit=1&error=avatar')
  }

  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })
  if (!auth.user || auth.user.collection !== 'customers') {
    redirect('/login?next=%2Faccount')
  }

  let avatarId: number | undefined
  if (avatar instanceof File && avatar.size > 0) {
    const upload = await payload.create({
      collection: 'media',
      data: { alt: `${name} profile photo` },
      file: await toPayloadFile(avatar),
      overrideAccess: true,
    })
    avatarId = upload.id
  }

  await payload.update({
    collection: 'customers',
    id: auth.user.id,
    data: {
      address,
      name,
      phone,
      ...(avatarId ? { avatar: avatarId } : {}),
    },
    overrideAccess: true,
  })

  redirect('/account?updated=1')
}

export async function savePartnerWork(formData: FormData) {
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const auth = await payload.auth({ headers })
  if (!auth.user || auth.user.collection !== 'customers' || auth.user.accountType !== 'service-partner') {
    redirect('/login?role=service-partner&next=%2Faccount')
  }
  const account = await payload.findByID({
    collection: 'customers',
    id: auth.user.id,
    depth: 0,
    overrideAccess: true,
  })
  const hasSubmittedWork = Boolean(account.partnerWorkRoles?.length && account.partnerAvailability?.length)
  const isEditing = formData.get('editing') === '1'
  if (hasSubmittedWork && !isEditing) redirect('/account')
  const roles = [...new Set(formData.getAll('partnerWorkRoles').filter((value): value is string => typeof value === 'string' && partnerRoleOptions.includes(value)))]
  if (!roles.length) redirect(`/account?work-error=roles${isEditing ? '&work-edit=1' : ''}`)
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const availability = days.filter((day) => formData.getAll('day').includes(day))
  if (!availability.length) redirect(`/account?work-error=availability${isEditing ? '&work-edit=1' : ''}`)
  await payload.update({
    collection: 'customers',
    id: auth.user.id,
    data: { partnerWorkRoles: roles.map((role) => ({ role })), partnerAvailability: availability.map((option) => ({ option })) },
    overrideAccess: true,
  })
  const applications = await payload.find({ collection: 'partner-applications', depth: 0, limit: 1, overrideAccess: true, sort: '-updatedAt', where: { account: { equals: auth.user.id } } })
  const application = applications.docs[0]
  if (application) {
    await payload.update({
      collection: 'partner-applications', id: application.id,
      data: { workRoles: roles.map((role) => ({ role })), availability: availability.map((option) => ({ option })) },
      overrideAccess: true,
    })
  }
  redirect('/account')
}
