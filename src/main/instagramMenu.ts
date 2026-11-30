import type { WebContents } from 'electron'

/**
 * Right-clicking a chat in Instagram's list opens Instagram's own menu for it:
 * - wide list (names shown): the row's ⋯ button, which Instagram adds while you hover a row
 *   (Mark as unread, Pin, Mute, Delete);
 * - narrow list (avatars only, no ⋯): PupChat offers "Chat details", which opens that chat
 *   and its ⓘ panel (mute, block, report, delete).
 * Either way it's the click you would make yourself; the options stay Instagram's own.
 *
 * Matched by layout, not by label text, so any language works: a row is a button with a
 * picture inside the list in Instagram's navigation block, next to rows of the same height;
 * ⓘ is the rightmost icon button in the chat header; ⋯ is a small icon button inside the row.
 */

const ROW_AT = `(x, y) => {
  for (const el of document.elementsFromPoint(x, y)) {
    const row = el.closest('[role="button"]')
    if (!row || !row.querySelector('img') || !row.closest('[role="navigation"]')) continue
    const h = row.getBoundingClientRect().height
    if (h < 40 || h > 110) continue
    const list = row.closest('[aria-label]')
    if (!list) continue
    const same = [...list.querySelectorAll('[role="button"]')]
      .filter((b) => b.querySelector('img') && Math.abs(b.getBoundingClientRect().height - h) < 2).length
    if (same >= 2) return row
  }
  return null
}`

const MORE_BUTTON = `(row) => {
  const rr = row.getBoundingClientRect()
  let host = row
  for (let i = 0; i < 4 && host; i++, host = host.parentElement) {
    const b = [...host.querySelectorAll('[role="button"]')].find((e) => {
      if (e === row || e.contains(row) || !e.querySelector('svg')) return false
      const q = e.getBoundingClientRect()
      return q.width > 0 && q.width <= 56 && q.top >= rr.top - 2 && q.bottom <= rr.bottom + 2
    })
    if (b) return b
  }
  return null
}`

const INFO_BUTTON = `() => [...document.querySelectorAll('[role="button"]')]
  .filter((b) => {
    const q = b.getBoundingClientRect()
    return q.width >= 24 && q.width <= 56 && q.y >= 0 && q.y < 90 && !b.closest('[role="navigation"]') && b.querySelector('svg')
  })
  .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0] || null`

/**
 * Right-click at (x, y) in page pixels: 'menu' when it was a chat with a ⋯ button (Instagram's
 * menu is now open), 'row' for a chat without one, null when it isn't a chat.
 */
export async function instagramRightClick(wc: WebContents, x: number, y: number): Promise<'menu' | 'row' | null> {
  try {
    const r: unknown = await wc.executeJavaScript(`(() => {
      const row = (${ROW_AT})(${x}, ${y})
      if (!row) return null
      const more = (${MORE_BUTTON})(row)
      if (!more) return 'row'
      more.click()
      return 'menu'
    })()`)
    return r === 'menu' || r === 'row' ? r : null
  } catch {
    return null
  }
}

/** Open the chat at (x, y) and then its ⓘ details panel. */
export function openInstagramChatDetails(wc: WebContents, x: number, y: number): void {
  const script = `(async () => {
    const row = (${ROW_AT})(${x}, ${y})
    if (!row) return
    const infoButton = ${INFO_BUTTON}
    const panelOpen = () => document.querySelector('[role="main"] input[type="checkbox"], [role="main"] [role="switch"]') !== null
    const before = location.pathname
    row.click()
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const start = Date.now()
    // Wait for the chat to open (a different chat changes the address; the same one doesn't).
    while (Date.now() - start < 4000) {
      await sleep(100)
      const switched = location.pathname !== before
      if (!switched && Date.now() - start < 500) continue
      if (switched) await sleep(300)
      if (panelOpen()) return
      const b = infoButton()
      if (b) { b.click(); return }
    }
  })()`
  void wc.executeJavaScript(script).catch(() => {})
}
