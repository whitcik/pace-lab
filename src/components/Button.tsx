import type { ComponentProps } from 'react'

type Props = ComponentProps<'button'> & {
  variant?: 'primary' | 'outline' | 'quiet' | 'link' | 'danger'
}

export function Button({ variant = 'outline', className = '', ...props }: Props) {
  return <button type="button" className={`button ${variant} ${className}`} {...props} />
}

export function IconButton({ className = '', ...props }: Props & { 'aria-label': string }) {
  return <Button className={`icon-button ${className}`} {...props} />
}
