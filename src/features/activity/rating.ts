/** How an exercise or a timer felt. Both are optional, and missing means not rated. */
export interface Rating {
  /** 1 (easy) to 5 (all out). */
  effort?: number
  /** 0 (none) to 3 (severe). */
  pain?: number
}

export const EFFORTS = [
  { value: 1, label: 'Easy' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Hard' },
  { value: 4, label: 'Very hard' },
  { value: 5, label: 'All out' },
]

export const PAINS = [
  { value: 0, label: 'None' },
  { value: 1, label: 'Mild' },
  { value: 2, label: 'Moderate' },
  { value: 3, label: 'Severe' },
]

export const hasRating = ({ effort, pain }: Rating) => effort !== undefined || pain !== undefined

/** Such as "Effort: hard, pain: mild". Empty if not rated. */
export function describeRating({ effort, pain }: Rating): string {
  const effortLabel = EFFORTS.find((e) => e.value === effort)?.label.toLowerCase()
  const painLabel = PAINS.find((p) => p.value === pain)?.label.toLowerCase()
  const text = [effortLabel && `effort: ${effortLabel}`, painLabel && `pain: ${painLabel}`]
    .filter(Boolean)
    .join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** The hardest effort and the worst pain among several ratings. */
export function highest(ratings: Rating[]): Rating {
  const max = (values: (number | undefined)[]) => {
    const rated = values.filter((v) => v !== undefined)
    return rated.length > 0 ? Math.max(...rated) : undefined
  }
  return { effort: max(ratings.map((r) => r.effort)), pain: max(ratings.map((r) => r.pain)) }
}

/** Reads stored data, leaving out anything that isn't on the scales. */
export function parseRating(raw: object): Rating {
  const { effort, pain } = raw as Record<string, unknown>
  return {
    ...(EFFORTS.some((e) => e.value === effort) && { effort: effort as number }),
    ...(PAINS.some((p) => p.value === pain) && { pain: pain as number }),
  }
}
