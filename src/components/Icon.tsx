import type { ReactNode } from 'react'

const paths = {
  play: <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" />,
  pause: (
    <path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor" stroke="none" />
  ),
  skip: (
    <path d="M4.5 5v14L15 12zM16.5 5h3v14h-3z" fill="currentColor" stroke="none" />
  ),
  reset: <path d="M4 5v5h5M4.6 14.5A8 8 0 1 0 6.4 6.6L4 10" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" />,
  edit: <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z" />,
  flame: (
    <path d="M12 2.5c.6 3.6 6 6 6 11.5a6 6 0 0 1-12 0c0-2.2 1-3.8 2.3-5 .2 1.6.9 2.5 1.9 3C10.6 8.5 10.5 5.5 12 2.5z" fill="currentColor" stroke="none" />
  ),
  badge: (
    <path d="M12 2l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17l-5.9 3.3 1.3-6.7L2.5 9l6.6-.8z" fill="currentColor" stroke="none" />
  ),
  voice: (
    <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  ),
  beep: <path d="M4 9.5v5h3.5L13 19V5L7.5 9.5zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
