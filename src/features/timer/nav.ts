import type { useScreen } from './useScreen'

export type ScreenNav = Pick<ReturnType<typeof useScreen>, 'guard' | 'back' | 'leave' | 'stay'>
