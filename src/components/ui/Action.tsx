import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Props = { variant?: 'primary' | 'neutral' | 'disabled'; arrow?: boolean; children: ReactNode } &
  ButtonHTMLAttributes<HTMLButtonElement>

export function Action({ variant = 'primary', arrow, children, className, ...rest }: Props) {
  return (
    <button className={`act act-${variant} ${className ?? ''}`} {...rest}>
      {children}
      {arrow && <span className="act-arrow" aria-hidden="true">→</span>}
    </button>
  )
}
