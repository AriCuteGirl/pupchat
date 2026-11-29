import { Menu, clipboard, shell, type MenuItemConstructorOptions, type WebContents } from 'electron'
import { isExternalSafe, isMediaUrl } from './navigation'

/** A real web address worth copying (not blob:/data:, which only work inside the page). */
function copyableUrl(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

/**
 * The browser's usual right-click menu for a platform's page: copy/save images, copy links,
 * cut/copy/paste and spelling fixes. It only runs when you right-click; nothing is read otherwise.
 * Sites with their own menu (Discord's message menu, for example) keep theirs.
 */
export function attachContextMenu(wc: WebContents): void {
  wc.on('context-menu', (_e, p) => {
    const items: MenuItemConstructorOptions[] = []
    const sep = (): void => {
      if (items.length && items[items.length - 1]?.type !== 'separator') items.push({ type: 'separator' })
    }

    // Spelling suggestions first, like in a browser.
    if (p.isEditable && p.misspelledWord) {
      for (const word of p.dictionarySuggestions.slice(0, 5)) {
        items.push({ label: word, click: () => wc.replaceMisspelling(word) })
      }
      if (!p.dictionarySuggestions.length) items.push({ label: 'No suggestions', enabled: false })
      sep()
    }

    if (p.mediaType === 'image' && p.hasImageContents) {
      items.push({ label: 'Copy image', click: () => wc.copyImageAt(p.x, p.y) })
      if (copyableUrl(p.srcURL)) {
        items.push({ label: 'Copy image address', click: () => clipboard.writeText(p.srcURL) })
      }
      if (p.srcURL) items.push({ label: 'Save image as…', click: () => wc.downloadURL(p.srcURL) })
      sep()
    } else if ((p.mediaType === 'video' || p.mediaType === 'audio') && p.srcURL) {
      if (copyableUrl(p.srcURL)) {
        items.push({ label: `Copy ${p.mediaType} address`, click: () => clipboard.writeText(p.srcURL) })
      }
      items.push({ label: `Save ${p.mediaType} as…`, click: () => wc.downloadURL(p.srcURL) })
      sep()
    }

    if (p.linkURL && copyableUrl(p.linkURL)) {
      items.push({ label: 'Copy link', click: () => clipboard.writeText(p.linkURL) })
      if (isExternalSafe(p.linkURL) && !isMediaUrl(p.linkURL)) {
        items.push({ label: 'Open link in browser', click: () => void shell.openExternal(p.linkURL) })
      }
      sep()
    }

    if (p.isEditable) {
      items.push(
        { role: 'cut', enabled: p.editFlags.canCut },
        { role: 'copy', enabled: p.editFlags.canCopy },
        { role: 'paste', enabled: p.editFlags.canPaste },
        { role: 'selectAll', enabled: p.editFlags.canSelectAll }
      )
    } else if (p.selectionText.trim()) {
      items.push({ role: 'copy' })
    }

    while (items.length && items[items.length - 1]?.type === 'separator') items.pop()
    if (items.length) Menu.buildFromTemplate(items).popup()
  })
}
