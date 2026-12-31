import Link from 'next/link'

import type { NeedCategory } from '@/lib/need-data'

export function CategorySlider({ categories }: { categories: NeedCategory[] }) {
  if (categories.length === 0) {
    return null
  }

  const homeCategoryOrder = [
    { key: 'electrical', label: 'Electrical' },
    { key: 'plumbing', label: 'Plumbing' },
    { key: 'appliance-ac', label: 'Appliance and AC repair' },
    { key: 'cleaning', label: 'Home cleaning' },
    { key: 'painting-waterproofing', label: 'Painting and waterproofing' },
    { key: 'pest-control', label: 'Motor repair service' },
  ]
  const getCategoryKey = (category: NeedCategory) => {
    const value = `${category.slug} ${category.name}`.toLowerCase()
    if (value.includes('electric')) return 'electrical'
    if (value.includes('plumb')) return 'plumbing'
    if (value.includes('ac') || value.includes('appliance') || value.includes('freeze')) return 'appliance-ac'
    if (value.includes('clean')) return 'cleaning'
    if (value.includes('paint') || value.includes('waterproof')) return 'painting-waterproofing'
    if (value.includes('pest')) return 'pest-control'
    return null
  }
  const orderedCategories = [...categories].sort((first, second) => {
    const firstIndex = homeCategoryOrder.findIndex(({ key }) => key === getCategoryKey(first))
    const secondIndex = homeCategoryOrder.findIndex(({ key }) => key === getCategoryKey(second))
    return (firstIndex === -1 ? homeCategoryOrder.length : firstIndex) -
      (secondIndex === -1 ? homeCategoryOrder.length : secondIndex)
  })
  const getHomeCategoryLabel = (category: NeedCategory) => {
    const key = getCategoryKey(category)
    return homeCategoryOrder.find((item) => item.key === key)?.label ?? category.name
  }

  const tickerItems = [0, 1, 2].flatMap((group) =>
    orderedCategories.map((category) => ({
      ...category,
      key: `${group}-${category.slug}`,
      homeLabel: getHomeCategoryLabel(category),
    })),
  )

  return (
    <section className="overflow-hidden border-y border-t-white/15 border-b-[rgba(2,92,44,0.35)] bg-[#027538] text-white" aria-label="Service categories">
      <div className="w-full overflow-hidden motion-reduce:overflow-x-auto">
        <div className="flex w-max flex-nowrap will-change-transform motion-safe:animate-[category-ticker_22s_linear_infinite] motion-reduce:animate-none">
          {tickerItems.map((category, index) => (
            <Link
              aria-hidden={index >= categories.length ? true : undefined}
              className="flex min-h-[74px] flex-none items-center border-l border-white/10 px-[42px] text-white max-[760px]:min-h-[62px] max-[760px]:px-7"
              href={category.homeLabel === 'Motor repair service' ? '/services/maintenance' : `/services/${category.slug}`}
              key={category.key}
              tabIndex={index >= categories.length ? -1 : undefined}
            >
              <strong className="whitespace-nowrap text-[1.08rem] font-black leading-[1.1] text-white">{category.homeLabel}</strong>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
