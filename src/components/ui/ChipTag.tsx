import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function ChipTag(
  { selected, children, ...rest }:
  { selected: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return (
    <button className={`chip ${selected ? 'chip-on' : ''}`} aria-pressed={selected} {...rest}>
      {children}
    </button>
  )
}
