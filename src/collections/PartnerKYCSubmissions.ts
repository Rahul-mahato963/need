import type { CollectionConfig } from 'payload'

export const PartnerKYCSubmissions: CollectionConfig = {
  slug: 'partner-kyc-submissions',
  admin: {
    defaultColumns: ['partnerApplication', 'bankName', 'status'],
    group: 'Partners',
    useAsTitle: 'bankAccountName',
  },
  access: {
    create: ({ req: { user } }) => Boolean(user?.collection === 'customers' && user.accountType === 'service-partner'),
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true
      if (user.collection !== 'customers' || user.accountType !== 'service-partner') return false

      return { account: { equals: user.id } }
    },
    update: ({ req: { user } }) => Boolean(user?.collection === 'users'),
    delete: ({ req: { user } }) => Boolean(user?.collection === 'users'),
  },
  fields: [
    {
      name: 'account',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
    },
    {
      name: 'partnerApplication',
      type: 'relationship',
      relationTo: 'partner-applications',
      required: true,
    },
    {
      name: 'govtIdNumber',
      type: 'text',
      required: true,
    },
    {
      name: 'govtIdFile',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'bankAccountName',
      type: 'text',
      required: true,
    },
    {
      name: 'bankName',
      type: 'text',
      required: true,
    },
    {
      name: 'accountNumber',
      type: 'text',
      required: true,
    },
    {
      name: 'bankBranch',
      type: 'text',
      required: true,
    },
    {
      name: 'partnerPhoto',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'submitted',
      options: [
        { label: 'Submitted', value: 'submitted' },
        { label: 'Under Review', value: 'under-review' },
        { label: 'Verified', value: 'verified' },
        { label: 'Rejected', value: 'rejected' },
      ],
      required: true,
    },
  ],
}
