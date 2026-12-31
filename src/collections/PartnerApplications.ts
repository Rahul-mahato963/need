import type { CollectionConfig } from 'payload'

export const PartnerApplications: CollectionConfig = {
  slug: 'partner-applications',
  admin: {
    defaultColumns: ['applicantName', 'phone', 'serviceNames', 'status', 'kycStatus'],
    group: 'Partners',
    useAsTitle: 'applicantName',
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
      admin: { description: 'Login account that submitted this application.' },
    },
    {
      name: 'applicantName',
      type: 'text',
      required: true,
    },
    {
      name: 'businessName',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      required: true,
    },
    {
      name: 'serviceArea',
      type: 'text',
      required: true,
    },
    {
      name: 'experienceYears',
      type: 'number',
      min: 0,
    },
    {
      name: 'services',
      type: 'relationship',
      hasMany: true,
      relationTo: 'services',
      admin: { description: 'Links only to service records stored in Payload.' },
    },
    {
      name: 'serviceNames',
      type: 'array',
      admin: { description: 'Selected service names, including fallback services not yet stored in Payload.' },
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
        },
      ],
      minRows: 1,
      required: true,
    },
    {
      name: 'availability',
      type: 'array',
      fields: [
        {
          name: 'option',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'workRoles',
      type: 'array',
      admin: { description: 'Work roles selected by the partner after login.' },
      fields: [{ name: 'role', type: 'text', required: true }],
    },
    {
      name: 'message',
      type: 'textarea',
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      required: true,
    },
    {
      name: 'kycStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Submitted', value: 'submitted' },
        { label: 'Verified', value: 'verified' },
        { label: 'Rejected', value: 'rejected' },
      ],
      required: true,
    },
    {
      name: 'adminNotes',
      type: 'textarea',
    },
  ],
}
