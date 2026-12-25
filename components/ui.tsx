'use client'

import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'accent' | 'card' | 'ghost' | 'ink'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const BASE =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55'

const VARIANTS: Record<Variant, string> = {
  primary:
    'border-2 border-foreground bg-primary text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--foreground)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_0_var(--foreground)]',
  accent:
    'border-2 border-foreground bg-accent text-accent-foreground shadow-[3px_3px_0_0_var(--foreground)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--foreground)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_0_var(--foreground)]',
  card: 'border-2 border-foreground bg-card text-foreground shadow-[3px_3px_0_0_var(--foreground)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-card hover:shadow-[5px_5px_0_0_var(--foreground)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_0_var(--foreground)]',
  ink: 'border-2 border-foreground bg-foreground text-background hover:bg-foreground/90',
  ghost:
    'border-2 border-transparent text-foreground hover:border-foreground hover:bg-card',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 rounded-[10px] px-3 text-[13px]',
  md: 'h-11 rounded-xl px-4 text-sm',
  lg: 'h-12 rounded-2xl px-5 text-[15px]',
  icon: 'size-10 rounded-xl p-0',
}

export const InkButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(function InkButton({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...props}
    />
  )
})

export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  labelledBy: string
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const handleCancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={cn(
        'again-dialog w-[calc(100%-1.5rem)] max-w-2xl rounded-[28px] border-2 border-foreground bg-card p-0 text-card-foreground shadow-[8px_8px_0_0_var(--foreground)]',
        className,
      )}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      {open ? children : null}
    </dialog>
  )
}

export function TypingDots({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-hidden="true">
      <span className="again-dot size-1.5 rounded-full bg-foreground" />
      <span className="again-dot size-1.5 rounded-full bg-foreground" />
      <span className="again-dot size-1.5 rounded-full bg-foreground" />
    </span>
  )
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'text-[11px] font-bold uppercase leading-none tracking-[0.18em] text-muted-foreground',
        className,
      )}
    >
      {children}
    </p>
  )
}

export function Sticker({
  children,
  className,
  tone = 'lime',
}: {
  children: ReactNode
  className?: string
  tone?: 'lime' | 'accent' | 'secondary' | 'card'
}) {
  const tones = {
    lime: 'bg-lime text-lime-foreground',
    accent: 'bg-accent text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground',
    card: 'bg-card text-foreground',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border-2 border-foreground px-2.5 py-1 text-[11px] font-bold uppercase leading-none tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
