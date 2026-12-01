# Changelog

## 0.1.6 — 2026-12-01

- No more repeated "New message" banners for one message: sites flash their tab title
  while in the background, which PupChat read as a new message every few seconds
  (seen on Windows). Each platform now announces a message once
- No "New message" banner for a message you just sent yourself when you close the panel
  right after sending

## 0.1.5 — 2026-12-01

- Hyprland: windows you open, move or drag while the panel is open no longer end up
  inside PupChat's special workspace; they go back to your normal workspace
- Fewer logouts, the real fix: stopping the service (logout, shutdown, restart) now asks
  PupChat to quit and waits for it. Electron moves PupChat's main process into its own
  systemd scope, so before, the chat pages were killed before PupChat could close them.
  Quitting PupChat yourself no longer makes systemd start it again
- events.log notes high memory use (over 2.5 GB, or 1 GB for one page) with the size of
  each platform page, to find the cause of memory spikes
- Instagram is back to how it was before 0.1.4: PupChat's list no longer collapses by itself
  on Instagram, and right-click there gives the normal menu again

## 0.1.4 — 2026-11-30

- Instagram: PupChat's platform list collapses by itself while Instagram is open, so
  Instagram has room to show names in its chat list (it shows avatars only below ~900 px).
  The expand button still shows the list there until you switch platforms
- Instagram: right-click a chat to open Instagram's own menu for it (Mark as unread, Pin,
  Mute, Delete); in the narrow avatar list, "Chat details" opens its ⓘ panel instead

## 0.1.3 — 2026-11-30

- Fewer logouts: when systemd stops PupChat (logout, shutdown, restart) it now signals only
  PupChat, which closes each page properly. Before, every page was killed at once, which
  logged you out of Discord and sometimes Messenger. Cookies are also written to disk on close
- Messenger with the iMessage look: chat themes no longer fill the whole chat with their
  gradient
- Messenger with the iMessage look: light text even when your account is in light mode
- Messenger opens straight on your chats: the side rail (Marketplace, Requests, Archive)
  and the Facebook button are hidden

## 0.1.2 — 2026-11-29

- Instagram: a reel sent in a DM opens in Instagram's full-size Reels viewer instead of a
  small pop-up

## 0.1.1 — 2026-11-29

- Discord: log in with the QR code from your phone. Discord only shows its QR panel on wide
  pages, so PupChat zooms its login page out while you log in (your zoom comes back after)
- Right-click menu in every chat: copy image, save image, copy image or link address,
  open link in your browser, cut/copy/paste and spelling suggestions
- Clicking a photo (Instagram and others) no longer opens it in your browser; platform photos
  and videos stay in PupChat
- Launch at login now also works on sessions that don't run XDG autostart (Hyprland started
  from a display manager or uwsm): PupChat adds a systemd user service for graphical-session.target
- Launcher entries (AppImage, Flatpak, Nix) start PupChat normally instead of hidden;
  only launch at login starts it hidden
- Event log (`~/.config/PupChat/events.log`): start/quit, page crashes and platforms falling
  back to their login page, to find out why a login was lost (no content)

## 0.1.0 — 2026-11-27

First release.

**Chats**
- WhatsApp, Instagram, Discord, Messenger and Telegram web apps in one panel, each in its own
  persistent session; lazy-loaded; logins survive restarts (pages close properly on quit)
- Pinned chats like Equicord's PinDMs, inside PupChat: one list for all platforms, colored
  collapsible categories, avatars and names from the chat header, platform badges; a click
  jumps to that chat on its platform
- Unread badges from page titles (Discord counts only DMs and mentions)

**Look**
- Liquid-glass panel docked left or right, resizable, collapsible list, per-platform zoom
- Optional iMessage look per platform: see-through glass chats with a Chat glass slider,
  your own bubble colors (global or per platform), pill inputs, round send buttons, Inter font
- Discord: import your Equicord / Vencord themes (CSS only)

**Notifications**
- iMessage-style banners at the top center of your screen, tinted in the platform's color,
  with the sender's avatar; click to open the chat; your own banner sound
- Banners also when a site only raises its count (Instagram: newest chat's avatar)
- Game mode: no banners or sounds while hidden, badges keep counting

**Gaming**
- Hyprland: special workspace on `Super + \`, instant show/hide, focus handed back, no cursor jumps
- The paw: glass edge button with unread count, follows the monitor you click into; with
  Quickshell it's an overlay layer that stays visible over fullscreen games
- Hide on blur, sleep unused platforms, per-platform mute and mic/camera, tray icon
- Windows: global shortcut, acrylic on Windows 11, always on top

**Install**
- AppImage, Flatpak, Windows installer, Arch PKGBUILD, local install script, Nix flake
- Launch at login, CLI: `--toggle`, `--show`, `--hide`, `--settings`, `--quit`, `--service=<id>`
