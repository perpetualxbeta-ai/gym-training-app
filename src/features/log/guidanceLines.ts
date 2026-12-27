export type GuidanceLine = { text: string } | { url: string; label: string }

const URL_PATTERN = /(https?:\/\/\S+)/i

/**
 * Splits guidance into lines to show. Cues typed in one run, as in "#1 Posture #2 Tuck in elbows", get
 * a line each, and links stand apart so they are easy to tap.
 */
export function guidanceLines(guidance: string): GuidanceLine[] {
  // Only the next number in order starts a line, so "as in #1" further on stays in its sentence.
  let next = 1
  return guidance.split(URL_PATTERN).flatMap((part, i): GuidanceLine[] => {
    if (i % 2 === 1) {
      const url = part.replace(/[.,;:!?)\]]+$/, '')
      return [{ url, label: linkLabel(url) }]
    }
    return part
      .replace(/\s*#\s*(\d+)/g, (marker, number) => {
        if (Number(number) !== next) return marker
        next++
        return `\n${marker.trim()}`
      })
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /[\p{L}\p{N}]/u.test(line))
      .map((text) => ({ text }))
  })
}

function linkLabel(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^(www|m)\./, '')
    return host === 'youtube.com' || host === 'youtu.be' ? 'Watch on YouTube' : `Open ${host}`
  } catch {
    return url
  }
}
