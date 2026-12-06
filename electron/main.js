const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require('electron');
const path = require('path');

let overlayWin = null;
let hudWin = null;

let appState = {
  visualBlurActive: false,
  breathingBorderActive: false,
  podoMeterRunning: true,
  manualBlurOverride: null,
  manualBorderOverride: null,
  telemetry: {
    camera_enabled: true,
    face_detected: false,
    blinks_per_minute: 16,
    eye_strain_detected: false,
    slouch_detected: false,
    keys_per_minute: 0,
    mouse_jitter_score: 0,
    fatigue_score: 0,
    stress_score: 0,
    in_flow_state: false,
    high_stress_detected: false,
    is_calibrating: false,
    calibration_remaining: 0,
  },
};

function broadcastState() {
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('state-updated', appState);
  }
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('state-updated', appState);
  }
}

async function pollTelemetry() {
  try {
    const res = await fetch('http://127.0.0.1:8000/telemetry');
    if (!res.ok) return;
    const data = await res.json();
    appState.telemetry = data;

    if (appState.manualBlurOverride === null) {
      appState.visualBlurActive = data.eye_strain_detected;
    }
    if (appState.manualBorderOverride === null) {
      appState.breathingBorderActive = data.high_stress_detected;
    }

    broadcastState();
  } catch (_err) {
    // Wait for Python backend
  }
}

function createWindows() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.bounds;

  overlayWin = new BrowserWindow({
    x: 0,
    y: 0,
    width: width,
    height: height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.loadURL('http://localhost:5173/#overlay');

hudWin = new BrowserWindow({
    width: 710,
    height: 76,
    x: width - 730,
    y: 20,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  hudWin.setAlwaysOnTop(true, 'floating');
  hudWin.loadURL('http://localhost:5173/#hud');
}

ipcMain.on('toggle-feature', (_event, featureName) => {
  if (featureName === 'visualBlurActive') {
    const nextVal = !appState.visualBlurActive;
    appState.visualBlurActive = nextVal;
    appState.manualBlurOverride = nextVal;
    setTimeout(() => { appState.manualBlurOverride = null; }, 60000);
    broadcastState();
  } else if (featureName === 'breathingBorderActive') {
    const nextVal = !appState.breathingBorderActive;
    appState.breathingBorderActive = nextVal;
    appState.manualBorderOverride = nextVal;
    setTimeout(() => { appState.manualBorderOverride = null; }, 60000);
    broadcastState();
  } else if (featureName in appState) {
    appState[featureName] = !appState[featureName];
    broadcastState();
  }
});

ipcMain.handle('get-initial-state', () => appState);

app.whenReady().then(() => {
  createWindows();
  setInterval(pollTelemetry, 2000);

  globalShortcut.register('CommandOrControl+Shift+V', () => {
    const nextVal = !appState.visualBlurActive;
    appState.visualBlurActive = nextVal;
    appState.manualBlurOverride = nextVal;
    setTimeout(() => { appState.manualBlurOverride = null; }, 60000);
    broadcastState();
  });

  globalShortcut.register('CommandOrControl+Shift+P', () => {
    appState.podoMeterRunning = !appState.podoMeterRunning;
    broadcastState();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});