import { app } from 'electron'
import { logEvent } from './eventLog'

const EVERY_MS = 30_000
const TOTAL_MB = 2500
const ONE_MB = 1000
/** Log a high-memory moment at most this often. */
const QUIET_MS = 10 * 60_000

/**
 * Notes high memory use in events.log with what used it (per platform page), to find the
 * cause of memory spikes. Only sizes are recorded.
 */
export function watchMemory(pagePids: () => Map<number, string>): void {
  let lastLog = 0
  setInterval(() => {
    const metrics = app.getAppMetrics()
    const names = pagePids()
    const mb = (kb: number): number => Math.round(kb / 1024)
    const total = mb(metrics.reduce((s, m) => s + m.memory.workingSetSize, 0))
    const biggest = Math.max(0, ...metrics.map((m) => mb(m.memory.workingSetSize)))
    if (total < TOTAL_MB && biggest < ONE_MB) return
    if (Date.now() - lastLog < QUIET_MS) return
    lastLog = Date.now()
    const parts = metrics
      .map((m) => ({ name: names.get(m.pid) ?? m.type.toLowerCase(), size: mb(m.memory.workingSetSize) }))
      .filter((p) => p.size >= 50)
      .sort((a, b) => b.size - a.size)
      .map((p) => `${p.name} ${p.size} MB`)
    logEvent(`memory high: ${total} MB in total (${parts.join(', ')})`)
  }, EVERY_MS).unref()
}
