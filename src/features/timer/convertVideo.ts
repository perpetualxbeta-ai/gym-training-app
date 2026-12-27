import { newId } from '../../lib/id'
import { isAllUntilDone, parseTimers } from './config'
import type { TimerConfig } from './types'

/** Tried in order: the next one is used if a model is retired, busy, too slow, over its limit or finds nothing. */
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite']
/** For each model. A video of about 15 minutes can take a minute or two. */
const TIMEOUT_MS = 150_000

const PROMPT = `Turn this exercise video into a workout someone can do with an app. It may be a follow-along workout, or a trainer explaining and demonstrating exercises, stretches or mobility drills to fix pain, posture or tightness. Both count. In an explanation, the drills shown are the workout, even if nobody follows along and no reps or times are given.

First fill in "about": one sentence on what the video shows, naming its drills. Then list every exercise the viewer should do, in order. For each one give:
- name: what the exercise is called in the video, in Title Case, at most 40 characters.
- untilDone: true if the viewer decides when it is finished, false if it runs against a clock.
- target: for untilDone only, how much to do in one go, such as "10 slow reps" or "Hold 30 seconds each side". At most 80 characters. Empty if timed, or if the trainer gives no amount: never invent one. How often to do it in a day or week is not an amount.
- description: how to do it, for someone who can't see the video. One to three short sentences, at most 280 characters: the starting position, the movement, and the cue or mistake the trainer stresses most. Add an easier or alternative version if the trainer gives one. Only use what the video says or shows.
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
- If the trainer calls an exercise optional, or says it is only for some people, still list it, and start its description with "Optional:" and who it is for or what it targets.
- Check the list against the whole video before answering, so no recommended drill is missing.
- Leave the list empty only if the video shows no exercise, stretch or drill at all.`

const SCHEMA = {
  type: 'object',
  properties: {
    // First, so the model looks at what is shown before it lists or rules out anything.
    about: { type: 'string' },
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
          description: { type: 'string' },
        },
        required: ['name', 'workSec', 'restSec', 'untilDone', 'target', 'description'],
      },
    },
  },
  required: ['about', 'title', 'rounds', 'timesStated', 'exercises'],
}

interface VideoWorkout {
  about: string
  title: string
  rounds: number
  timesStated: boolean
  exercises: {
    name: string
    workSec: number
    restSec: number
    untilDone: boolean
    target: string
    description: string
  }[]
}

/** An error whose message can be shown as it is. */
export class ConvertError extends Error {
  constructor(
    message: string,
    readonly badKey = false,
    /** The model answered, but found no exercises. Another model may do better. */
    readonly foundNothing = false,
  ) {
    super(message)
  }
}

/** Has Gemini watch a public YouTube video and returns it as a timer to review. */
export async function convertVideo(
  videoUrl: string,
  apiKey: string,
  signal: AbortSignal,
  /** Called when the first model didn't work out and the next one starts. */
  onSecondTry: () => void,
) {
  let failure = new ConvertError('Google’s video service isn’t available. Try again later.')

  for (const model of MODELS) {
    if (model !== MODELS[0]) onSecondTry()
    const stop = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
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
              // The default for Flash is medium, which can run past the time limit on longer videos.
              thinkingConfig: { thinkingLevel: 'low' },
              responseMimeType: 'application/json',
              responseJsonSchema: SCHEMA,
            },
          }),
        },
      )
      body = await response.json()
    } catch {
      if (signal.aborted) throw new ConvertError('Cancelled.')
      if (!stop.aborted) {
        throw new ConvertError('Couldn’t reach Google. Check your connection and try again.')
      }
      if (!failure.foundNothing) {
        failure = new ConvertError('Google took too long. Try again in a few minutes, or try a shorter video.')
      }
      continue
    }
    if (response.ok) {
      try {
        return toTimer(body)
      } catch (e) {
        if (!(e instanceof ConvertError && e.foundNothing)) throw e
        failure = e
        continue
      }
    }
    // What the first model saw is more useful than the second one being busy.
    if (!failure.foundNothing) failure = explain(response.status, body)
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
  if (!Array.isArray(video?.exercises)) throw unreadable
  if (video.exercises.length === 0) {
    const about = String(video.about ?? '').trim().slice(0, 300)
    throw new ConvertError(
      `Google didn’t find any exercises in this video.${about && ` It saw this: ${about}`}`,
      false,
      true,
    )
  }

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
        description: e.description,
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
