import type { CollectionConfig } from 'payload'

export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    defaultColumns: ['email', 'accountType', 'name', 'phone', 'createdAt'],
    group: 'Customers',
    useAsTitle: 'email',
  },
  auth: true,
  access: {
    create: () => true,
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true

      return {
        id: {
          equals: user.id,
        },
      }
    },
    update: ({ req: { user } }) => Boolean(user?.collection === 'users'),
    delete: ({ req: { user } }) => Boolean(user?.collection === 'users'),
  },
  fields: [
    {
      name: 'accountType',
      type: 'select',
      defaultValue: 'customer',
      options: [
        { label: 'Customer', value: 'customer' },
        { label: 'Service partner', value: 'service-partner' },
      ],
      required: true,
    },
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'address',
      type: 'textarea',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'partnerServices',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      admin: {
        condition: (_, siblingData) => siblingData?.accountType === 'service-partner',
        description: 'Work categories and services the partner selected on their account.',
      },
    },
    {
      name: 'partnerAvailability',
      type: 'array',
      admin: { condition: (_, siblingData) => siblingData?.accountType === 'service-partner' },
      fields: [{ name: 'option', type: 'text', required: true }],
    },
    {
      name: 'partnerWorkRoles',
      type: 'array',
      admin: { condition: (_, siblingData) => siblingData?.accountType === 'service-partner' },
      fields: [{ name: 'role', type: 'text', required: true }],
    },
  ],
}
