import { app } from 'electron'
import { appendFileSync, renameSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * A small diary of app events (start, proper quit, crashes, a platform falling back to its
 * login page) so a lost login can be explained later. No content, no addresses beyond the path.
 * Kept under ~200 KB (one rotation).
 */
const MAX = 200_000

export function logEvent(event: string): void {
  try {
    const file = join(app.getPath('userData'), 'events.log')
    try {
      if (statSync(file).size > MAX) renameSync(file, file + '.1')
    } catch {
      /* no file yet */
    }
    appendFileSync(file, `${new Date().toISOString()}  ${event}\n`, { mode: 0o600 })
  } catch {
    /* logging must never break the app */
  }
}
