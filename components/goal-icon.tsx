import {
  BookOpen,
  Brain,
  Footprints,
  HeartHandshake,
  MoonStar,
  Paintbrush,
  PiggyBank,
  Salad,
  type LucideIcon,
} from 'lucide-react'
import type { TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { GoalIcon } from '@/lib/types'

export const GOAL_ICON_MAP: Record<
  GoalIcon,
  { Icon: LucideIcon; bg: string; key: TranslationKey }
> = {
  move: { Icon: Footprints, bg: 'bg-lime', key: 'icons.move' },
  book: { Icon: BookOpen, bg: 'bg-secondary', key: 'icons.book' },
  mind: { Icon: Brain, bg: 'bg-accent', key: 'icons.mind' },
  sleep: { Icon: MoonStar, bg: 'bg-secondary', key: 'icons.sleep' },
  money: { Icon: PiggyBank, bg: 'bg-lime', key: 'icons.money' },
  create: { Icon: Paintbrush, bg: 'bg-accent', key: 'icons.create' },
  food: { Icon: Salad, bg: 'bg-lime', key: 'icons.food' },
  connect: { Icon: HeartHandshake, bg: 'bg-secondary', key: 'icons.connect' },
}

export function GoalIconTile({
  icon,
  size = 'md',
  className,
}: {
  icon: GoalIcon
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const { Icon, bg } = GOAL_ICON_MAP[icon]
  const sizes = {
    sm: { box: 'size-9 rounded-[11px]', icon: 'size-[18px]' },
    md: { box: 'size-12 rounded-2xl', icon: 'size-6' },
    lg: { box: 'size-16 rounded-[22px]', icon: 'size-8' },
  }[size]

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center border-2 border-foreground text-foreground',
        sizes.box,
        bg,
        className,
      )}
    >
      <Icon className={sizes.icon} strokeWidth={2.2} />
    </span>
  )
}
