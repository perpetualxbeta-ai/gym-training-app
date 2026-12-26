const ID = /^[\w-]{11}$/

/** Finds a YouTube link anywhere in `text` and returns its plain watch URL, or null. */
export function findYouTubeUrl(text: string): string | null {
  for (const word of text.split(/\s+/)) {
    if (!/youtu\.?be/i.test(word)) continue
    let url: URL
    try {
      url = new URL(/^https?:/i.test(word) ? word : `https://${word}`)
    } catch {
      continue
    }
    const host = url.hostname.replace(/^(www|m|music)\./, '')
    const path = url.pathname.split('/').filter(Boolean)
    let id: string | null | undefined
    if (host === 'youtu.be') id = path[0]
    else if (host === 'youtube.com') {
      id = ['shorts', 'live', 'embed'].includes(path[0]) ? path[1] : url.searchParams.get('v')
    }
    if (id && ID.test(id)) return `https://www.youtube.com/watch?v=${id}`
  }
  return null
}
