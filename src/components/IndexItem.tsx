import Link from 'next/link'
import type { LinkItem } from '@/lib/link-items'

export function IndexItem({ item }: { item: LinkItem }) {
  if (!item.href) return item.text
  return (
    <Link href={item.href} className="transition-colors duration-150 hover:text-accent">
      {item.text}
    </Link>
  )
}
