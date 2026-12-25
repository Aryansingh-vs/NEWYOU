import { Asterisk } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-[11px] border-2 border-foreground bg-primary text-primary-foreground shadow-[2px_2px_0_0_var(--foreground)]',
        className,
      )}
    >
      <Asterisk className="size-5" strokeWidth={3} />
    </span>
  )
}

export function Brand({ tag, className }: { tag?: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="flex flex-col items-start gap-1">
        <span className="font-display text-[1.45rem] font-extrabold leading-[0.8] tracking-[-0.04em] text-foreground sm:text-[1.65rem]">
          NEW<span className="text-accent">YOU</span>
        </span>
        {tag ? (
          <span className="hidden items-center rounded-full border border-foreground bg-lime px-2 py-[2px] text-[9px] font-bold uppercase leading-none tracking-[0.13em] text-lime-foreground sm:inline-flex">
            {tag}
          </span>
        ) : null}
      </span>
    </div>
  )
}
