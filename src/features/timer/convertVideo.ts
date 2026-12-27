import { newId } from '../../lib/id'
import { isAllUntilDone, parseTimers } from './config'
import type { TimerConfig } from './types'

/** Tried in order: the next one is used if a model is retired, busy or over its limit. */
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite']
const TIMEOUT_MS = 180_000

const PROMPT = `Turn this exercise video into a workout someone can do with an app. It may be a follow-along workout, or a lesson that teaches corrective, mobility or stretching exercises.

List every interval the viewer performs, in order. For each one give:
- name: what the exercise is called in the video, in Title Case, at most 40 characters.
- untilDone: true if the viewer decides when it is finished, false if it runs against a clock.
- target: for untilDone only, what the trainer says to do before moving on, such as "10 slow reps" or "Hold 30 seconds", or a short form cue if no amount is given. At most 80 characters. Never invent an amount. Empty if timed.
- workSec: seconds of work, or 0 if untilDone is true.
- restSec: seconds of rest straight after it, or 0 if the next exercise follows directly.

Rules:
- Use the times the trainer says or shows on screen. Prefer a stated format ("40 seconds on, 20 off") over measuring the footage, which includes talking.
- If an exercise is split into sides or directions with their own times, list each as its own interval with restSec 0 between them.
- If the same list is repeated, list it once and set rounds. If the video shows it once, rounds is 1, even if the trainer suggests repeating it.
- Leave out the introduction, talking and closing. In a follow-along workout, also leave out demonstrations.
- In a corrective, mobility, stretching or rehab video, set untilDone to true for every exercise, including holds with a stated length: put "Hold 30 seconds" in target. The one exception is a session the trainer runs in timed work and rest intervals throughout, which is timed.
- In any other workout, untilDone is true only for exercises counted in reps.
- If an exercise is done for several sets, list each set as its own exercise in the order it is done, unless rounds covers it.
- In a lesson, list the exercises the trainer recommends, in the order to do them, and leave out ones shown as mistakes. List left and right sides as separate exercises if they are done one at a time.
- title: the trainer or channel and the workout, at most 40 characters.
- timesStated: false if you estimated any work or rest time, otherwise true.
- isWorkout: false if the video has no exercises to do, with an empty list.`

const SCHEMA = {
  type: 'object',
  properties: {
    isWorkout: { type: 'boolean' },
    title: { type: 'string' },
    rounds: { type: 'integer' },
    timesStated: { type: 'boolean' },
    exercises: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          workSec: { type: 'integer' },
          restSec: { type: 'integer' },
          untilDone: { type: 'boolean' },
          target: { type: 'string' },
        },
        required: ['name', 'workSec', 'restSec', 'untilDone', 'target'],
      },
    },
  },
  required: ['isWorkout', 'title', 'rounds', 'timesStated', 'exercises'],
}

interface VideoWorkout {
  isWorkout: boolean
  title: string
  rounds: number
  timesStated: boolean
  exercises: {
    name: string
    workSec: number
    restSec: number
    untilDone: boolean
    target: string
  }[]
}

/** An error whose message can be shown as it is. */
export class ConvertError extends Error {
  constructor(
    message: string,
    readonly badKey = false,
  ) {
    super(message)
  }
}

/** Has Gemini watch a public YouTube video and returns it as a timer to review. */
export async function convertVideo(videoUrl: string, apiKey: string, signal: AbortSignal) {
  const stop = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
  let failure = new ConvertError('Google’s video service isn’t available. Try again later.')

  for (const model of MODELS) {
    let response: Response
    let body: any
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          signal: stop,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ file_data: { file_uri: videoUrl } }, { text: PROMPT }] }],
            generationConfig: {
              mediaResolution: 'MEDIA_RESOLUTION_LOW',
              responseMimeType: 'application/json',
              responseJsonSchema: SCHEMA,
            },
          }),
        },
      )
      body = await response.json()
    } catch {
      if (signal.aborted) throw new ConvertError('Cancelled.')
      throw new ConvertError(
        stop.aborted
          ? 'This took too long. Try again, or try a shorter video.'
          : 'Couldn’t reach Google. Check your connection and try again.',
      )
    }
    if (response.ok) return toTimer(body)
    failure = explain(response.status, body)
    if (![404, 429, 500, 503].includes(response.status)) break
  }
  throw failure
}

function explain(status: number, body: any): ConvertError {
  const detail = String(body?.error?.message ?? '')
  const reasons = JSON.stringify(body?.error?.details ?? '')
  if (status === 401 || reasons.includes('API_KEY') || /api key/i.test(detail)) {
    return new ConvertError('Google didn’t accept your key. Check it and save it again.', true)
  }
  if (status === 403) {
    return new ConvertError('Google can’t open this video. It has to be public, not private or unlisted.')
  }
  if (status === 429) {
    return new ConvertError(
      'You’ve reached Google’s limit for now. Wait a minute and try again. Long videos use it up faster.',
    )
  }
  if (status >= 500) return new ConvertError('Google’s video service is busy. Try again in a minute.')
  return new ConvertError(`Google couldn’t process this video. ${detail}`.trim())
}

function toTimer(body: any): { config: TimerConfig; note: string } {
  const unreadable = new ConvertError('The video came back without a clear workout. Try again.')
  let video: VideoWorkout
  try {
    const parts: { text?: string; thought?: boolean }[] = body.candidates[0].content.parts
    video = JSON.parse(parts.map((part) => (part.thought ? '' : (part.text ?? ''))).join(''))
  } catch {
    throw unreadable
  }
  if (video?.isWorkout === false) {
    throw new ConvertError('This video doesn’t seem to have exercises to do.')
  }
  if (!Array.isArray(video?.exercises) || video.exercises.length === 0) throw unreadable

  // The most common times become the shared ones, so a single edit changes them all.
  const timed = video.exercises.filter((e) => !e.untilDone)
  const workSec = timed.length > 0 ? mostCommon(timed.map((e) => e.workSec)) : undefined
  const restSec = mostCommon(video.exercises.map((e) => e.restSec))
  const [config] = parseTimers([
    {
      id: newId(),
      title: video.title,
      mode: 'circuit',
      prepareSec: 10,
      workSec,
      restSec,
      rounds: video.rounds,
      exercises: video.exercises.map((e) => ({
        name: e.name,
        ...(e.untilDone
          ? { untilDone: true, target: e.target }
          : e.workSec !== workSec && { workSec: e.workSec }),
        ...(e.restSec !== restSec && { restSec: e.restSec }),
      })),
    },
  ])
  return {
    config,
    note: isAllUntilDone(config)
      ? 'Made from the video by AI. Check the exercises and what to do for each, then save.'
      : video.timesStated
        ? 'Made from the video by AI. Check the exercises and times, then save.'
        : 'The video doesn’t give exact times, so some of these are estimates. Check them, then save.',
  }
}

function mostCommon(values: number[]) {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0]
}
