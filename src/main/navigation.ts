import type { ServiceDef } from '../shared/services'

/** True when `url` is https and on one of the service's own hosts. */
export function isServiceUrl(service: ServiceDef, url: string): boolean {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return false
  }
  if (u.protocol !== 'https:') return false
  const host = u.hostname.toLowerCase()
  return service.hosts.some((h) =>
    h.startsWith('.') ? host === h.slice(1) || host.endsWith(h) : host === h
  )
}

/** Only plain web links may leave the app for the default browser. */
export function isExternalSafe(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

/** The platforms' own image and video servers (photo CDNs), not pages. */
const MEDIA_HOSTS = [
  '.cdninstagram.com',
  '.fbcdn.net',
  '.whatsapp.net',
  'cdn.discordapp.com',
  'media.discordapp.net',
  '.telegram-cdn.org'
]

/**
 * True for a photo or video file from a platform's media servers. Clicking one shouldn't
 * throw it into your browser; it stays in PupChat (right-click → Copy image to copy it).
 */
export function isMediaUrl(url: string): boolean {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return false
  }
  if (u.protocol === 'blob:' || u.protocol === 'data:') return true
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
  const host = u.hostname.toLowerCase()
  if (MEDIA_HOSTS.some((h) => (h.startsWith('.') ? host === h.slice(1) || host.endsWith(h) : host === h))) return true
  return /\.(jpe?g|png|gif|webp|heic|avif|mp4|webm|mov)$/i.test(u.pathname)
}
