/** One chat service = one official web client in its own isolated session. */
export interface ServiceDef {
  id: string
  name: string
  url: string
  /** Hosts the view may navigate to. A leading "." also matches subdomains. */
  hosts: string[]
  /** simple-icons export name for the logo (used unmodified). */
  icon: string
  /** URL path prefixes that mean "you're on the login page" (no page content is read). */
  loginPaths?: string[]
  /**
   * The title's "•" without a number means something low-priority here (Discord: any server
   * has unread messages). Ignore it; count only numbered unread (DMs, mentions).
   */
  ignoreDot?: boolean
  /** Addresses of a single chat/DM, which can be pinned (no pins when missing). */
  chatUrl?: RegExp
  /**
   * Zoom used while the login page is open. Discord only shows its "log in with QR code"
   * panel (scan with the phone app) when the page is wide; zooming out makes it wide enough.
   */
  loginZoom?: number
  /**
   * Pages that open as a small pop-up in the narrow panel but have a full-size viewer:
   * a URL matching `match` is reopened at `to` (`$1` = first group).
   */
  openFull?: { match: RegExp; to: string }
  /**
   * Collapse PupChat's platform list while this platform is open (the window keeps its
   * width, so the page gets the room). Instagram needs ~900 px to show names in its chat list.
   */
  autoCollapse?: boolean
}

/** Where `url` should open in full instead, or null. */
export function fullViewUrl(def: ServiceDef, url: string): string | null {
  const m = def.openFull?.match.exec(url)
  return m ? def.openFull!.to.replace('$1', m[1] ?? '') : null
}

/** Default order. Which ones are enabled, and their order, becomes a setting in step 5. */
export const SERVICES: readonly ServiceDef[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    url: 'https://web.whatsapp.com',
    hosts: ['web.whatsapp.com', '.whatsapp.com', '.whatsapp.net'],
    icon: 'siWhatsapp'
  },
  {
    id: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com/direct/inbox/',
    hosts: ['.instagram.com'],
    icon: 'siInstagram',
    loginPaths: ['/accounts/login', '/accounts/emailsignup'],
    chatUrl: /^https:\/\/www\.instagram\.com\/direct\/t\/\d+\/?$/,
    autoCollapse: true,
    // A reel from a DM opens as a small pop-up; Instagram's Reels viewer shows it full size.
    openFull: {
      match: /^https:\/\/www\.instagram\.com\/(?:p|reel)\/([\w-]+)\/?(?:[?#].*)?$/,
      to: 'https://www.instagram.com/reels/$1/'
    }
  },
  {
    id: 'discord',
    name: 'Discord',
    url: 'https://discord.com/app',
    hosts: ['discord.com', '.discord.com', 'discordapp.com', '.discordapp.com'],
    icon: 'siDiscord',
    loginPaths: ['/login', '/register'],
    loginZoom: 0.7,
    ignoreDot: true,
    // DMs (@me) and server channels.
    chatUrl: /^https:\/\/discord\.com\/channels\/(@me|\d+)\/\d+$/
  },
  {
    id: 'messenger',
    name: 'Messenger',
    url: 'https://www.messenger.com',
    // Messenger signs in through Facebook.
    hosts: ['.messenger.com', '.facebook.com'],
    icon: 'siMessenger',
    loginPaths: ['/login'],
    chatUrl: /^https:\/\/www\.messenger\.com\/(e2ee\/)?t\/\d+\/?$/
  },
  {
    id: 'telegram',
    name: 'Telegram',
    url: 'https://web.telegram.org/a/',
    hosts: ['web.telegram.org', '.telegram.org'],
    icon: 'siTelegram',
    chatUrl: /^https:\/\/web\.telegram\.org\/a\/#-?\d+$/
  }
]

export function partitionFor(id: string): string {
  return `persist:${id}`
}

/** Is this address a single chat of that platform (pinnable)? */
export function isChatUrl(service: string, url: string): boolean {
  const re = SERVICES.find((s) => s.id === service)?.chatUrl
  return Boolean(re && url.length < 300 && re.test(url))
}
