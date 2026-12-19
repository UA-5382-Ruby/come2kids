import type { SVGProps } from 'react'

import { cn } from '@/utils'

export type FormIconProps = SVGProps<SVGSVGElement>

const BASE_ICON_PROPS: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.25,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function CheckIcon({ className, ...props }: FormIconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={cn('h-3.5 w-3.5 shrink-0', className)} {...props}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function MinusIcon({ className, ...props }: FormIconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={cn('h-4 w-4 shrink-0', className)} {...props}>
      <path d="M5 12h14" />
    </svg>
  )
}

export function PlusIcon({ className, ...props }: FormIconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={cn('h-4 w-4 shrink-0', className)} {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  )
}

export function UploadIcon({ className, ...props }: FormIconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={cn('h-6 w-6 shrink-0', className)} {...props}>
      <path d="M12 15V3" />
      <path d="m7 8 5-5 5 5" />
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    </svg>
  )
}

export function XIcon({ className, ...props }: FormIconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={cn('h-4 w-4 shrink-0', className)} {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  )
}
