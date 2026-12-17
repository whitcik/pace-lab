import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'quiet' | 'link' | 'danger'
  iconOnly?: boolean
}

export function Button({ variant = 'outline', iconOnly, className = '', ...props }: Props) {
  return (
    <button
      type="button"
      className={`button ${variant} ${iconOnly ? 'icon-button' : ''} ${className}`}
      {...props}
    />
  )
}
