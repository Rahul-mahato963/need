'use server'

import { Buffer } from 'node:buffer'

import config from '@payload-config'
import { headers as nextHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload, type File as PayloadFile } from 'payload'

const cleanString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')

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
