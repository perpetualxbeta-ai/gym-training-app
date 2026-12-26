// Prints a link that adds a workout file to the app: npm run link workouts/<name>.json
import { readFileSync } from 'node:fs'

const APP_URL = process.env.APP_URL ?? 'https://strongathletic.perpetualxbeta.workers.dev/'

const file = process.argv[2]
if (!file) {
  console.error('Usage: npm run link workouts/<name>.json')
  process.exit(1)
}
const { source, ...timer } = JSON.parse(readFileSync(file, 'utf8'))
console.log(`${APP_URL}#add=${Buffer.from(JSON.stringify(timer)).toString('base64url')}`)
