import { describe, expect, it } from 'vitest'
import { isExternalSafe, isServiceUrl, isMediaUrl } from '../src/main/navigation'
import { fullViewUrl, SERVICES } from '../src/shared/services'

const wa = SERVICES.find((s) => s.id === 'whatsapp')!

describe('isServiceUrl', () => {
  it('allows the service and its subdomains over https', () => {
    expect(isServiceUrl(wa, 'https://web.whatsapp.com/')).toBe(true)
    expect(isServiceUrl(wa, 'https://static.whatsapp.net/x.js')).toBe(true)
    expect(isServiceUrl(wa, 'https://whatsapp.com/')).toBe(true)
  })
  it('rejects other hosts, look-alikes and non-https', () => {
    expect(isServiceUrl(wa, 'https://example.com/')).toBe(false)
    expect(isServiceUrl(wa, 'https://evilwhatsapp.com/')).toBe(false)
    expect(isServiceUrl(wa, 'https://whatsapp.com.evil.io/')).toBe(false)
    expect(isServiceUrl(wa, 'http://web.whatsapp.com/')).toBe(false)
    expect(isServiceUrl(wa, 'not a url')).toBe(false)
  })
})

describe('isExternalSafe', () => {
  it('only lets http(s) out', () => {
    expect(isExternalSafe('https://example.com')).toBe(true)
    expect(isExternalSafe('http://example.com')).toBe(true)
    expect(isExternalSafe('file:///etc/passwd')).toBe(false)
    expect(isExternalSafe('javascript:alert(1)')).toBe(false)
    expect(isExternalSafe('smb://host/share')).toBe(false)
  })
})

describe('isMediaUrl', () => {
  it('keeps platform photo and video files in the app', () => {
    expect(isMediaUrl('https://scontent-prg1-1.cdninstagram.com/v/t51.2885-15/123_n.jpg?stp=x')).toBe(true)
    expect(isMediaUrl('https://scontent.xx.fbcdn.net/v/t1.15752-9/abc.png')).toBe(true)
    expect(isMediaUrl('https://cdn.discordapp.com/attachments/1/2/cat.gif')).toBe(true)
    expect(isMediaUrl('blob:https://www.instagram.com/5f0c')).toBe(true)
    expect(isMediaUrl('https://example.com/pic.webp')).toBe(true)
  })
  it('still lets ordinary links open in the browser', () => {
    expect(isMediaUrl('https://example.com/article')).toBe(false)
    expect(isMediaUrl('https://youtube.com/watch?v=x')).toBe(false)
    expect(isMediaUrl('not a url')).toBe(false)
  })
})

describe('fullViewUrl', () => {
  const ig = SERVICES.find((s) => s.id === 'instagram')!
  it('opens a DM reel in the Reels viewer', () => {
    expect(fullViewUrl(ig, 'https://www.instagram.com/reel/DAbc-12_x/')).toBe('https://www.instagram.com/reels/DAbc-12_x/')
    expect(fullViewUrl(ig, 'https://www.instagram.com/reel/DAbc/?igsh=x')).toBe('https://www.instagram.com/reels/DAbc/')
    expect(fullViewUrl(ig, 'https://www.instagram.com/p/DgDU5Y4BYMw/')).toBe('https://www.instagram.com/reels/DgDU5Y4BYMw/')
  })
  it('leaves the Reels viewer, chats and other platforms alone', () => {
    expect(fullViewUrl(ig, 'https://www.instagram.com/reels/DAbc/')).toBeNull()
    expect(fullViewUrl(ig, 'https://www.instagram.com/direct/t/123/')).toBeNull()
    expect(fullViewUrl(SERVICES.find((s) => s.id === 'discord')!, 'https://www.instagram.com/reel/x/')).toBeNull()
  })
})
