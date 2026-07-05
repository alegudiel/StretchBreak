import { app, BrowserWindow, Tray, Menu, screen, powerMonitor, ipcMain, nativeImage } from 'electron'
import { exec } from 'child_process'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'

// ---------------------------------------------------------------------------
// Config (persisted as JSON in the OS user-data folder)
// ---------------------------------------------------------------------------

const DEFAULTS = {
  workMinutes: 48,      // active time before a break
  snoozeMinutes: 5,
  breakSeconds: 90,
  idleThresholdSec: 300 // idle longer than this counts as a break already taken
}

const configPath = () => join(app.getPath('userData'), 'config.json')

function loadConfig() {
  try {
    if (existsSync(configPath())) {
      return { ...DEFAULTS, ...JSON.parse(readFileSync(configPath(), 'utf8')) }
    }
  } catch { /* fall through to defaults */ }
  return { ...DEFAULTS }
}

function saveConfig() {
  try { writeFileSync(configPath(), JSON.stringify(config, null, 2)) } catch { /* non-fatal */ }
}

let config = DEFAULTS

// ---------------------------------------------------------------------------
// State machine
// states: 'working' | 'idle' | 'meetingWait' | 'breakActive' | 'snoozed'
// ---------------------------------------------------------------------------

const TICK_SECONDS = 15

let state = 'working'
let elapsedActiveSec = 0
let dndEnabled = false
let snoozeRemainingSec = 0
let tray = null
let overlayWindows = []
let routineIndex = 0

// Home-office friendly routines, rotated between breaks
const ROUTINES = [
  {
    title: 'Neck & shoulders',
    steps: [
      'Tilt your head to each side, hold 15 seconds per side.',
      'Roll your shoulders backwards 10 times, slowly.',
      'Interlace your fingers behind your back and open your chest, 15 seconds.'
    ]
  },
  {
    title: 'Stand up & walk',
    steps: [
      'Stand up. Yes, right now.',
      'Walk to the kitchen or the farthest room and back.',
      'Refill your water while you are there.'
    ]
  },
  {
    title: 'Back & hips',
    steps: [
      'Stand up and reach for the ceiling, 10 seconds.',
      'Gentle standing backbend with hands on your lower back, 10 seconds.',
      'Hip circles, 5 in each direction.'
    ]
  },
  {
    title: 'Eyes & wrists',
    steps: [
      'Look at something 6 meters away for 20 seconds (20-20-20 rule).',
      'Blink slowly 10 times.',
      'Stretch each wrist: arm out, pull fingers back gently, 10 seconds per side.'
    ]
  }
]

// ---------------------------------------------------------------------------
// Meeting detection (heuristic, per platform)
// Zoom spawns "CptHost" only while a meeting is active (macOS & Windows).
// Webex uses "atmgr" / "webexmta". Google Meet runs in the browser and is
// not reliably detectable, hence the manual DND toggle in the tray.
// ---------------------------------------------------------------------------

const MEETING_PROCESSES = ['cpthost', 'atmgr', 'webexmta']

function detectMeeting() {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32' ? 'tasklist' : 'ps -axo comm'
    exec(cmd, { timeout: 5000 }, (err, stdout) => {
      if (err || !stdout) return resolve(false)
      const list = stdout.toLowerCase()
      resolve(MEETING_PROCESSES.some((p) => list.includes(p)))
    })
  })
}

// ---------------------------------------------------------------------------
// Break overlay (one frameless always-on-top window per display)
// ---------------------------------------------------------------------------

function openBreakOverlay() {
  const routine = ROUTINES[routineIndex % ROUTINES.length]
  routineIndex += 1

  overlayWindows = screen.getAllDisplays().map((display, i) => {
    const win = new BrowserWindow({
      ...display.bounds,
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      show: false,
      backgroundColor: '#101d16',
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true
      }
    })

    win.setAlwaysOnTop(true, 'screen-saver')
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

    if (process.env['ELECTRON_RENDERER_URL']) {
      win.loadURL(process.env['ELECTRON_RENDERER_URL'])
    } else {
      win.loadFile(join(__dirname, '../renderer/index.html'))
    }

    win.webContents.on('did-finish-load', () => {
      win.webContents.send('break:start', {
        seconds: config.breakSeconds,
        routine,
        primary: i === 0 // only the primary display shows the routine text
      })
      win.show()
    })

    return win
  })

  state = 'breakActive'
  updateTray()
}

function closeBreakOverlay() {
  overlayWindows.forEach((w) => { if (!w.isDestroyed()) w.close() })
  overlayWindows = []
}

function finishBreak(reason) {
  closeBreakOverlay()
  if (reason === 'snooze') {
    state = 'snoozed'
    snoozeRemainingSec = config.snoozeMinutes * 60
  } else {
    // 'done' or 'skip' both restart the work cycle; done just feels better
    state = 'working'
    elapsedActiveSec = 0
  }
  updateTray()
}

ipcMain.on('break:snooze', () => finishBreak('snooze'))
ipcMain.on('break:skip', () => finishBreak('skip'))
ipcMain.on('break:done', () => finishBreak('done'))

// ---------------------------------------------------------------------------
// The tick: idle tracking + state transitions
// ---------------------------------------------------------------------------

async function tick() {
  if (state === 'breakActive') return

  const idleSec = powerMonitor.getSystemIdleTime()

  // A long idle counts as a break already taken, wherever we were
  if (idleSec > config.idleThresholdSec) {
    state = 'idle'
    elapsedActiveSec = 0
    snoozeRemainingSec = 0
    updateTray()
    return
  }

  if (state === 'idle') state = 'working' // user is back

  if (state === 'snoozed') {
    snoozeRemainingSec -= TICK_SECONDS
    if (snoozeRemainingSec <= 0) await maybeTriggerBreak()
    updateTray()
    return
  }

  if (state === 'meetingWait') {
    await maybeTriggerBreak() // keep checking silently until the meeting ends
    updateTray()
    return
  }

  // working
  elapsedActiveSec += TICK_SECONDS
  if (elapsedActiveSec >= config.workMinutes * 60) {
    await maybeTriggerBreak()
  }
  updateTray()
}

async function maybeTriggerBreak() {
  if (dndEnabled || (await detectMeeting())) {
    state = 'meetingWait'
    return
  }
  openBreakOverlay()
}

// ---------------------------------------------------------------------------
// Tray
// ---------------------------------------------------------------------------

function trayLabel() {
  switch (state) {
    case 'breakActive': return 'Break in progress'
    case 'meetingWait': return 'Waiting for your meeting to end'
    case 'snoozed': return `Snoozed, ${Math.ceil(snoozeRemainingSec / 60)} min left`
    case 'idle': return 'Away from keyboard'
    default: {
      const remaining = Math.max(0, config.workMinutes * 60 - elapsedActiveSec)
      return `Next break in ${Math.ceil(remaining / 60)} min`
    }
  }
}

function updateTray() {
  if (!tray) return
  const intervalItem = (min) => ({
    label: `${min} minutes`,
    type: 'radio',
    checked: config.workMinutes === min,
    click: () => { config.workMinutes = min; saveConfig(); updateTray() }
  })

  tray.setContextMenu(Menu.buildFromTemplate([
    { label: trayLabel(), enabled: false },
    { type: 'separator' },
    {
      label: 'Take a break now',
      click: () => { if (state !== 'breakActive') openBreakOverlay() }
    },
    {
      label: 'Do not disturb (in a meeting)',
      type: 'checkbox',
      checked: dndEnabled,
      click: (item) => { dndEnabled = item.checked; updateTray() }
    },
    { label: 'Work interval', submenu: [30, 45, 60, 90].map(intervalItem) },
    { type: 'separator' },
    { label: 'Quit StretchBreak', click: () => app.quit() }
  ]))

  tray.setToolTip(`StretchBreak, ${trayLabel().toLowerCase()}`)
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------

app.whenReady().then(() => {
  config = loadConfig()

  // Menu-bar app: no dock icon on macOS
  if (process.platform === 'darwin') app.dock.hide()

  // Dedicated silhouette-only assets for the tray: the app icon's background
  // is opaque, so using it directly (or as a template image, which renders
  // only the alpha channel) turns into a solid filled blob instead of the
  // figure. On macOS the black silhouette adapts to light/dark menu bars via
  // setTemplateImage; that API is a no-op on Windows/Linux, where a solid
  // black icon would disappear on dark taskbars, so those use the color
  // version instead.
  const isMac = process.platform === 'darwin'
  const icon = nativeImage.createFromPath(
    join(__dirname, isMac ? '../../resources/trayIconTemplate.png' : '../../resources/trayIconColor.png')
  )
  if (isMac) icon.setTemplateImage(true)
  tray = new Tray(icon)
  updateTray()

  setInterval(tick, TICK_SECONDS * 1000)
})

// Keep running when all windows are closed (we are a tray app)
app.on('window-all-closed', (e) => e.preventDefault?.())
