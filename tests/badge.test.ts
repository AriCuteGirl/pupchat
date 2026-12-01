import { describe, expect, it } from 'vitest'
import { badgeLabel, parseUnread, STEADY_DROP_MS, totalUnread, UnreadAnnouncer, unreadFor, unreadGrowth } from '../src/main/badge'

describe('parseUnread', () => {
  it('reads a leading count', () => {
    expect(parseUnread('(3) WhatsApp')).toBe(3)
    expect(parseUnread('(12+) Instagram • Chats')).toBe(12)
    expect(parseUnread('(1) Discord | #general | Server')).toBe(1)
  })
  it('reads a trailing count', () => {
    expect(parseUnread('Telegram (7)')).toBe(7)
  })
  it('treats a leading bullet as unread without a count', () => {
    expect(parseUnread('• Discord | #memes')).toBe('dot')
    expect(parseUnread('● Messenger')).toBe('dot')
  })
  it('returns 0 for plain titles and look-alikes', () => {
    expect(parseUnread('WhatsApp')).toBe(0)
    expect(parseUnread('Messenger')).toBe(0)
    expect(parseUnread('Chat about (3) things')).toBe(0)
    expect(parseUnread('')).toBe(0)
    expect(parseUnread('(abc) Discord')).toBe(0)
  })
})

describe('totalUnread / badgeLabel', () => {
  it('sums counts and dots', () => {
    expect(totalUnread([3, 'dot', 0, 2])).toBe(6)
    expect(totalUnread([])).toBe(0)
  })
  it('caps the label', () => {
    expect(badgeLabel(5)).toBe('5')
    expect(badgeLabel(150)).toBe('99+')
    expect(badgeLabel('dot')).toBe('')
  })
})

describe('unreadFor', () => {
  it('ignores the bare dot when asked (Discord server activity), keeps numbers', () => {
    expect(unreadFor('• Discord | #general', true)).toBe(0)
    expect(unreadFor('(2) Discord | Friends', true)).toBe(2)
    expect(unreadFor('• Messenger', false)).toBe('dot')
  })
})

describe('unreadGrowth', () => {
  it('counts only increases', () => {
    expect(unreadGrowth(0, 1)).toBe(1)
    expect(unreadGrowth(2, 5)).toBe(3)
    expect(unreadGrowth(5, 2)).toBe(0)
    expect(unreadGrowth(0, 'dot')).toBe(1)
    expect(unreadGrowth('dot', 'dot')).toBe(0)
    expect(unreadGrowth(3, 0)).toBe(0)
  })
})

describe('UnreadAnnouncer', () => {
  it('announces a new message once, not on every title flash', () => {
    const a = new UnreadAnnouncer()
    expect(a.update(1, 0, false)).toBe(1)
    let t = 0
    for (let i = 0; i < 20; i++) {
      t += 1000
      expect(a.update(0, t, false)).toBe(0)
      t += 1000
      expect(a.update(1, t, false)).toBe(0)
    }
  })
  it('announces a second real message', () => {
    const a = new UnreadAnnouncer()
    a.update(1, 0, false)
    a.update(0, 500, false)
    expect(a.update(2, 1000, false)).toBe(1)
  })
  it('announces again after the count truly dropped', () => {
    const a = new UnreadAnnouncer()
    a.update(1, 0, false)
    a.update(0, 1000, false)
    expect(a.update(1, 1000 + STEADY_DROP_MS, false)).toBe(1)
  })
  it('treats what you see as read', () => {
    const a = new UnreadAnnouncer()
    expect(a.update(3, 0, true)).toBe(0)
    a.update(0, 100, true)
    expect(a.update(1, 200, false)).toBe(1)
  })
})
