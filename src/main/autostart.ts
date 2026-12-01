import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { hostCommand, inFlatpak } from './host'

/** Desktop-entry quoting: wrap in double quotes, escape \\ " ` $ (XDG spec). */
function quote(arg: string): string {
  return `"${arg.replace(/[\\"`$]/g, (c) => `\\${c}`)}"`
}

/**
 * The command that starts this PupChat, hidden. AppImage: the .AppImage file (not the
 * temporary mount it runs from); installed: the binary; dev: electron + app dir.
 */
export function launchCommand(flag: '--hide' | '--quit' = '--hide'): string {
  if (inFlatpak) return `flatpak run ${process.env['FLATPAK_ID'] || 'world.puppygirl.PupChat'} ${flag}`
  const appImage = process.env['APPIMAGE']
  const args = appImage ? [appImage] : app.isPackaged ? [process.execPath] : [process.execPath, app.getAppPath()]
  return [...args.map(quote), flag].join(' ')
}

function autostartFile(): string {
  // Inside Flatpak XDG_CONFIG_HOME points into the sandbox; autostart lives in the real one.
  const base = inFlatpak ? join(homedir(), '.config') : process.env['XDG_CONFIG_HOME'] || join(homedir(), '.config')
  return join(base, 'autostart', 'pupchat.desktop')
}

/**
 * Launch at login. Linux: an XDG autostart entry (your session starts ~/.config/autostart).
 * Windows: the login item. The entry starts PupChat hidden, the paw shows it.
 */
export function setLaunchAtLogin(on: boolean): void {
  if (process.platform === 'win32' || process.platform === 'darwin') {
    app.setLoginItemSettings({ openAtLogin: on, args: ['--hide'] })
    return
  }
  const file = autostartFile()
  if (!on) {
    if (existsSync(file)) rmSync(file)
    setSystemdService(false)
    return
  }
  mkdirSync(join(file, '..'), { recursive: true })
  const entry = [
    '[Desktop Entry]',
    '# Managed by PupChat (Settings > Launch at login)',
    'Type=Application',
    'Name=PupChat',
    'Comment=Chat overlay for gaming',
    `Exec=${launchCommand()}`,
    'Icon=pupchat',
    'Terminal=false',
    'NoDisplay=true',
    'X-GNOME-Autostart-enabled=true',
    ''
  ].join('\n')
  const tmp = `${file}.tmp`
  writeFileSync(tmp, entry)
  renameSync(tmp, file)
  setSystemdService(true)
}

function systemctl(args: string[]): boolean {
  const [cmd, argv] = hostCommand('systemctl', ['--user', ...args])
  return spawnSync(cmd, argv, { timeout: 10_000 }).status === 0
}

const UNIT = 'pupchat.service'
const unitFile = (): string => join(homedir(), '.config', 'systemd', 'user', UNIT)

/**
 * Many Wayland sessions (Hyprland included) don't run ~/.config/autostart. A systemd user
 * service tied to the graphical session starts PupChat there; if it starts a moment before
 * the session's environment is ready, systemd tries again. A normal quit isn't restarted.
 */
function setSystemdService(on: boolean): void {
  if (!systemctl(['--version'])) return // no systemd user manager
  if (!on) {
    systemctl(['disable', UNIT])
    if (existsSync(unitFile())) rmSync(unitFile())
    systemctl(['daemon-reload'])
    return
  }
  const unit = [
    '# Managed by PupChat (Settings > Launch at login)',
    '[Unit]',
    'Description=PupChat chat overlay',
    'PartOf=graphical-session.target',
    'After=graphical-session.target',
    '',
    '[Service]',
    `ExecStart=${launchCommand()}`,
    // Stopping (logout, shutdown, restart): ask PupChat to quit and wait until it's gone, so it
    // closes its pages properly first (killed pages log you out of Discord and Messenger).
    // Signals alone don't do it: Electron moves PupChat's main process into its own scope,
    // so the pages, still in this unit, would be killed before PupChat hears anything.
    // (Only while it still runs: after you quit it yourself there is nothing to stop.)
    `ExecStop=/bin/sh -c '[ -n "$$MAINPID" ] && kill -0 "$$MAINPID" 2>/dev/null || exit 0; ${launchCommand('--quit')}; while kill -0 "$$MAINPID" 2>/dev/null; do sleep 0.2; done'`,
    'Restart=on-failure',
    'RestartSec=3',
    // Anything still running after that (or after 20 s) is stopped.
    'KillMode=mixed',
    'TimeoutStopSec=20',
    '',
    '[Install]',
    'WantedBy=graphical-session.target',
    ''
  ].join('\n')
  mkdirSync(join(unitFile(), '..'), { recursive: true })
  let current = ''
  try {
    current = readFileSync(unitFile(), 'utf8')
  } catch {
    /* none yet */
  }
  if (current !== unit) {
    writeFileSync(unitFile() + '.tmp', unit)
    renameSync(unitFile() + '.tmp', unitFile())
    systemctl(['daemon-reload'])
  }
  systemctl(['enable', UNIT])
}
