/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

/**
 * Electron SAGE3 client
 *
 * @class electron
 * @module electron
 * @submodule electron
 */

'use strict';

// Node modules
import path from 'path';
import dns from 'node:dns';

// Get platform and hostname
import os from 'os';

// NPM modules
import electron from 'electron';

// parsing command-line arguments
import { program } from 'commander';
// The app's own version, read from package.json as before (app.getVersion() reports
// Electron's version when run unpackaged via the electron CLI)
import pkg from './package.json' with { type: 'json' };

// URL received from protocol sage3:// while no window exists yet; loaded once the window opens
var gotoURL = '';

// Get the version from the package file
const version = pkg.version;

// Utilities
import { checkServerIsSage, myParseInt, takeScreenshot, updateLandingPage, isBoardURL } from './src/utils.js';

// MenuBuilder
import { buildMenu, setCaptureEnabled, setCaptureSupported } from './src/menuBuilder.js';

// Stores
import windowStore from './src/windowstore.js';
const windowState = windowStore.getWindow();
import bookmarkStore from './src/bookmarkstore.js';

// SAGE3 Google maps APIKEY needed for user geo-location service
// Stupid way to hide the key (I know)
process.env.GOOGLE_API_KEY = Buffer.from('QUl6YVN5RGNOWjNCbzY1RmJtUzBOaVJ6WEdaekNjSFJIdm9ncURn', 'base64').toString('ascii');

// Analytics
import { analyticsOnStart, analyticsOnStop, genUserId } from './src/analytics.js';
var analytics_enabled = true;
// random user id
const userId = genUserId();

// Windows installer (Squirrel) fires the app briefly during install/update/uninstall;
// bail out early so we don't spin up a real window during those events.
import { handleSquirrelEvent } from './src/squirrelEvent.js';
import squirrelStartup from 'electron-squirrel-startup';
// ES modules cannot `return` at top level; quitting stops the app before `ready`,
// which is where all window creation lives (the pattern electron-squirrel-startup documents)
if (squirrelStartup) {
  electron.app.quit();
}
// this should be placed at top of main.js to handle setup events quickly
if (handleSquirrelEvent()) {
  // squirrel event handled and app will exit in 1000ms; quit so nothing else starts
  electron.app.quit();
}

// Module to control application life.
const app = electron.app;
// Module to create native browser window.
const BrowserWindow = electron.BrowserWindow;
// with Electron version >= 17, sources available in the main process
const desktopCapturer = electron.desktopCapturer;
const shell = electron.shell;
// Module to handle ipc with Browser Window
const ipcMain = electron.ipcMain;

// Prefer IPv4 addresses (Node changed the default in v17+, which broke some connections)
dns.setDefaultResultOrder('ipv4first');

// Enable SharedArrayBuffer for Zoom
app.commandLine.appendSwitch('enable-features', 'SharedArrayBuffer');

/////////////////////////////////////////////////////////////////
// Auto updater
/////////////////////////////////////////////////////////////////
console.log('APP Updater> current version', app.getVersion());
const autoUpdater = electron.autoUpdater;

// autoUpdater.on('error', (error) => {
//   console.log('APP Updater> error', error);
// });
// autoUpdater.on('checking-for-update', (e) => {
//   console.log('APP Updater> checking-for-update', e);
// });
// autoUpdater.on('update-available', (e) => {
//   console.log('APP Updater> update-available', e);
// });
// autoUpdater.on('update-not-available', (e) => {
//   console.log('APP Updater> update-not-available', e);
// });
// autoUpdater.on('before-quit-for-update', (e) => {
//   console.log('APP Updater> before-quit-for-update', e);
// });
// autoUpdater.on('update-downloaded', (event, releaseNotes, releaseName) => {
//   const dialogOpts = {
//     type: 'info',
//     buttons: ['Restart', 'Later'],
//     title: 'Application Update',
//     message: process.platform === 'win32' ? releaseNotes : releaseName,
//     detail: 'A new version has been downloaded. Restart the application to apply the updates.',
//   };
//   dialog.showMessageBox(dialogOpts).then((returnValue) => {
//     if (returnValue.response === 0) autoUpdater.quitAndInstall();
//   });
// });
// autoUpdater.setFeedURL({
//   url: 'https://update.electronjs.org/SAGE-3/next/darwin-arm64/client-1.0.0-beta.31',
//   requestHeaders: { 'User-Agent': 'update-electron-app/2.0.1 (darwin: arm64)' },
// });
// autoUpdater.checkForUpdates();

// Auto update
// require('update-electron-app')({ repo: 'SAGE-3/next' });
// Poll GitHub releases (via Electron's public update service) and self-update in the background
import { updateElectronApp, UpdateSourceType } from 'update-electron-app';
import log from 'electron-log';

updateElectronApp({
  updateSource: {
    host: 'https://update.electronjs.org',
    type: UpdateSourceType.ElectronPublicUpdateService,
    repo: 'SAGE-3/next',
  },
  updateInterval: '10 minutes',
  logger: log,
});
/////////////////////////////////////////////////////////////////

// Register this app as the OS handler for sage3:// links (see 'open-url'/'second-instance' below)
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('sage3', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('sage3');
}

// Track the currently-connected SAGE3 server; used to fence navigation and header rewrites
var currentDomain;
var currentServer;
var isAtBoard = false;

/**
 * Setup the command line argument parsing (commander module)
 */
var args = process.argv;

// Generate the command line handler
program
  .version(version)
  .option('-d, --display <n>', 'Display client ID number (int)', parseInt, 0)
  .option('-f, --fullscreen', 'Fullscreen (boolean)', windowState.fullscreen)
  .option('-m, --monitor <n>', 'Select a monitor (int)', myParseInt, null)
  .option('-n, --no_decoration', 'Remove window decoration (boolean)', false)
  .option('-s, --server <s>', 'Server URL (string)', windowState.server || 'file://html/landing.html')
  .option('-x, --xorigin <n>', 'Window position x (int)', myParseInt, windowState.x)
  .option('-y, --yorigin <n>', 'Window position y (int)', myParseInt, windowState.y)
  .option('-c, --clear', 'Clear window preferences', false)
  .option('--allowRunningInsecure', 'Allow running insecure content (scripts accessed on http vs https)', true)
  .option('--cache', 'Clear the cache at startup', false)
  .option('--console', 'Open the devtools console', false)
  .option('--debug', 'Open the port debug protocol (port number is 9222 + clientID)', false)
  .option('--experimentalFeatures', 'Enable experimental features', false)
  .option('--height <n>', 'Window height (int)', myParseInt, windowState.height)
  .option('--disable-hardware', 'Disable hardware acceleration', false)
  .option('--show-fps', 'Display the Chrome FPS counter', false)
  .option('--profile <s>', 'Create a profile (string)')
  .option('--width <n>', 'Window width (int)', myParseInt, windowState.width);
// Parse the arguments
program.parse(args);
// Get the results
const commander = program.opts();

// --profile points userData at a custom dir, so several clients can run with isolated settings/caches
if (commander.profile) {
  console.log('Profile>', commander.profile);
  const profilePath = path.resolve(commander.profile);
  app.setPath('userData', profilePath);
  console.log('Profile> userData', profilePath);
}

// Disable hardware rendering (useful for some large display systems)
if (commander.disableHardware) {
  app.disableHardwareAcceleration();
}

if (commander.clear) {
  console.log('Preferences> clear all');
  windowStore.default();
  bookmarkStore.clear();

  // clear the caches, useful to remove password cookies
  const session = electron.session.defaultSession;
  session.clearStorageData({ storages: ['appcache', 'cookies', 'local storage', 'serviceworkers'] }).then(() => {
    console.log('Electron>	Caches cleared');
  });
}

if (process.platform === 'win32') {
  // Force using integrated GPU when there are multiple GPUs available
  // console.log('Preferences> force integrated GPU (windows)');
  // app.commandLine.appendSwitch('force_low_power_gpu');
}

// Reset the desktop scaling on Windows
// if (process.platform === 'win32') {
//   app.commandLine.appendSwitch('force-device-scale-factor', '1');
// }

// Get media permissions
// if (process.platform === 'darwin') {
//   // mediaType = microphone camera screen
//   const micAccess = electron.systemPreferences.getMediaAccessStatus('microphone');
//   console.log('Mic access', micAccess);
//   const camAccess = electron.systemPreferences.getMediaAccessStatus('camera');
//   console.log('Cam access', camAccess);
//   const screenAccess = electron.systemPreferences.getMediaAccessStatus('screen');
//   console.log('Screen access', screenAccess);
// }

// As of 2019, video elements with sound will no longer autoplay unless user interacted with page.
// switch found from: https://github.com/electron/electron/issues/13525/
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Random crashes on various websites that will causes the whole electron app to crash
// This fix is from here: https://github.com/electron/electron/issues/25469
app.commandLine.appendSwitch('disable-features', 'CrossOriginOpenerPolicy');

// Lift Chrome's ~6-connections-per-host cap for the SAGE3 server (boards open many sockets at once)
if (commander.server) {
  // Remove the limit on the number of connections per domain
  //  the usual value is around 6
  var parsedURL = new URL(commander.server);
  // default domains are local
  var domains = 'localhost,127.0.0.1';
  // Store current site domain
  currentDomain = parsedURL.hostname;
  if (parsedURL.hostname) {
    // add the hostname
    domains += ',' + parsedURL.hostname;
  }
  app.commandLine.appendSwitch('ignore-connections-limit', domains);
}

// For display clients, ignore certificate errors
app.commandLine.appendSwitch('ignore-certificate-errors');

// Enable the Chrome builtin FPS display for debug
if (commander.showFps) {
  app.commandLine.appendSwitch('show-fps-counter');
}

// Enable port for Chrome DevTools Protocol to control low-level
// features of the browser. See:
// https://chromedevtools.github.io/devtools-protocol/
if (commander.debug) {
  // Common port for this protocol
  let port = 9222;
  // Offset the port by the client number, so every client gets a different one
  port += commander.display;
  // Add the parameter to the list of options on the command line
  app.commandLine.appendSwitch('remote-debugging-port', port.toString());
}

// Information for the 'about' panel in the app
app.setAboutPanelOptions({
  applicationName: 'SAGE3',
  applicationVersion: version,
  copyright: 'Copyright © 2023 Project SAGE3',
  website: 'https://www.sage3.app/',
});

/**
 * Keep a global reference of the window object, if you don't, the window will
 * be closed automatically when the JavaScript object is garbage collected.
 */
var mainWindow;

// Offer to hide the SAGE3 window during screen sharing so it isn't captured (renderer sends 'hide-main-window')
function showHidingWindow() {
  const res = electron.dialog.showMessageBoxSync(mainWindow, {
    title: 'Notification from SAGE3',
    message: 'Do you want to hide the SAGE3 window ?',
    detail: 'SAGE3 will keep running in the menu bar during screen sharing.',
    type: 'question',
    defaultId: 0,
    cancelId: 1,
    // icon: path.join(import.meta.dirname, 'images/s3.png'),
    buttons: ['OK', 'Cancel'],
  });
  if (!res) {
    // Hide the window
    mainWindow.blur();
  }
}

/**
 * Opens a window.
 *
 * @method     openWindow
 */
function openWindow() {
  mainWindow.show();

  // For display-wall clients (a monitor is pinned), force fullscreen and lock it there
  if (commander.server) {
    if (commander.monitor !== null) {
      mainWindow.on('show', function () {
        mainWindow.setFullScreen(true);
        mainWindow.setMenuBarVisibility(false);
        // Once all done, prevent changing the fullscreen state
        mainWindow.fullScreenable = false;
      });
    } else {
      // Once all done, prevent changing the fullscreen state
      mainWindow.fullScreenable = false;
    }
  }
}

/**
 * Disable geolocation because of Electron v13 bug
 * @param {any} session
 */
function disableGeolocation(session) {
  if (process.platform === 'darwin') {
    session.setPermissionRequestHandler((webContents, permission, callback) => {
      if (permission === 'geolocation') {
        // Denied
        return callback(false);
      }
      callback(true);
    });
    session.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
      if (permission === 'geolocation') {
        // Denied
        return false;
      }
      return true;
    });
  }
}

function enableGeolocation(session) {
  session.setPermissionRequestHandler((webContents, permission, callback) => {
    console.log('Electron>	req', permission);
    if (permission === 'geolocation') {
      return callback(true);
    }
    callback(true);
  });
  session.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    console.log('Electron>	check', permission);
    if (permission === 'geolocation') {
      return true;
    }
    return true;
  });
}

// Window size/position: defaults from CLI options, later merged with the persisted state below
let state = {};
const defaultSize = {
  frame: !commander.no_decoration,
  fullscreen: commander.fullscreen,
  x: commander.xorigin,
  y: commander.yorigin,
  width: commander.width,
  height: commander.height,
};

// Function to save the state in the data store
const saveState = async () => {
  if (mainWindow && !mainWindow.isMinimized()) {
    Object.assign(state, getCurrentPosition());
  }
  state.fullScreen = false;
  if (mainWindow) {
    state.fullscreen = mainWindow.isFullScreen();
  }

  // Save the state
  windowStore.setWindow(state);

  if (commander.clear) {
    console.log('Preferences> clear all');
    windowStore.default();
    bookmarkStore.clear();

    // clear the caches, useful to remove password cookies
    const session = electron.session.defaultSession;
    session.clearStorageData({ storages: ['appcache', 'cookies', 'local storage', 'serviceworkers'] }).then(() => {
      console.log('Electron>	Caches cleared');
    });
  }
};

// Function to get values back from the store
const restore = () => windowStore.getWindow();
// Function to get the current position and size
const getCurrentPosition = () => {
  const position = mainWindow.getPosition();
  const size = mainWindow.getSize();
  return {
    x: position[0],
    y: position[1],
    width: size[0],
    height: size[1],
  };
};

// Function to check if window is within some bounds
const windowWithinBounds = (windowState, bounds) => {
  return (
    windowState.x >= bounds.x &&
    windowState.y >= bounds.y &&
    windowState.x + windowState.width <= bounds.x + bounds.width &&
    windowState.y + windowState.height <= bounds.y + bounds.height
  );
};

// Function to return default values: center of primary screen
const resetToDefaults = () => {
  const bounds = electron.screen.getPrimaryDisplay().bounds;
  return Object.assign({}, defaultSize, {
    x: (bounds.width - defaultSize.width) / 2,
    y: (bounds.height - defaultSize.height) / 2,
  });
};

/**
 * Creates an electron window.
 *
 * @method     createWindow
 */
function createWindow() {
  // Create option data structure
  var options = {
    width: commander.width,
    height: commander.height,
    frame: !commander.no_decoration,
    fullscreen: commander.fullscreen,
    show: !commander.fullscreen,
    // autoHideMenuBar: true,
    fullscreenable: commander.fullscreen,
    alwaysOnTop: false, // commander.fullscreen,
    // kiosk: commander.fullscreen,
    // a default color while loading
    backgroundColor: '#565656',
    // resizable: !commander.fullscreen,
    webPreferences: {
      // Enable webviews
      webviewTag: true,
      // Disable alert and confirm dialogs
      disableDialogs: true,
      // Security: renderer talks to main only through the contextBridge in preload.cjs,
      // so node stays out of the renderer.
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      backgroundThrottling: false,
      allowRunningInsecureContent: commander.allowRunningInsecure,
      // this enables things like the CSS grid. add a commander option up top for enable / disable on start.
      experimentalFeatures: commander.experimentalFeatures ? true : false,
      // Hack to preload some js
      preload: path.resolve(path.join(import.meta.dirname, 'preload.cjs')),
    },
  };

  // Function to calculate if window is visible
  const ensureVisibleOnSomeDisplay = (windowState) => {
    const visible = electron.screen.getAllDisplays().some((display) => {
      return windowWithinBounds(windowState, display.bounds);
    });
    if (!visible) {
      // Window is partially or fully not visible now.
      // Reset it to safe defaults.
      return resetToDefaults();
    }
    return windowState;
  };

  // Restore the last saved geometry, snapping back to defaults if it lands off-screen
  state = ensureVisibleOnSomeDisplay(restore());

  // Deny geolocation on Mac, it causes a crash in Electron v13
  // const session = electron.session.defaultSession;
  // disableGeolocation(session);
  // enableGeolocation(session);

  // Screen recording self: true means desktop capture wont show SAGE3 client
  // mainWindow.setContentProtection(true);

  // If a monitor is specified
  if (commander.monitor !== null) {
    // get all the display data
    let displays = electron.screen.getAllDisplays();
    // get the bounds of the interesting one
    let bounds = displays[commander.monitor].bounds;
    // overwrite the values specified
    options.width = bounds.width;
    options.height = bounds.height;
    options.x = bounds.x;
    options.y = bounds.y;
    options.no_decoration = true;
  }

  // Create the browser window with state and options mixed in
  mainWindow = new BrowserWindow({ ...state, ...options });

  // Pick the initial page: saved server, then --server flag, then any pending sage3:// URL
  let location = windowState.server || 'file://html/landing.html';
  if (commander.server) location = commander.server;
  if (gotoURL) location = gotoURL;

  console.log('Electron>	Opening', location);

  mainWindow.loadURL(location);

  // The tray's Capture Presentation Slide works only on a board: follow the page's address,
  // full loads and the web app's own route changes
  mainWindow.webContents.on('did-navigate', (event, url) => setCaptureEnabled(isBoardURL(url)));
  mainWindow.webContents.on('did-navigate-in-page', (event, url) => setCaptureEnabled(isBoardURL(url)));
  // A newly loaded page has to say again that it handles captures (it can be an older server)
  mainWindow.webContents.on('did-navigate', () => setCaptureSupported(false));

  // Did navigate event
  mainWindow.webContents.on('did-navigate', (event, url) => {
    // Check if theu user navigated to the landing page
    if (url.includes('file') && url.includes('landing.html')) {
      state.server = 'file://html/landing.html';
      saveState();
    }
  });

  // Persist where the user is so relaunching reopens the same board/server (SPA route changes
  // fire did-navigate-in-page rather than a full did-navigate)
  mainWindow.webContents.on('did-navigate-in-page', (event, url) => {
    // If URL Contains /board we are within a board and lets save the url as a board url
    let savedURL = null;
    if (url.includes('/board')) {
      // Grab the last two parts of the URL (/board/roomId/boardId)
      // Safer since the URL could have more parts for odd cases
      const parts = url.split('/');
      const roomId = parts[parts.length - 2];
      const boardId = parts[parts.length - 1];
      const hostname = new URL(url).hostname;
      savedURL = `https://${hostname}/#/enter/${roomId}/${boardId}`;
    } else {
      // Save just the plain url with no modifications
      const urlInstance = new URL(url);
      const hostname = urlInstance.hostname;
      savedURL = `https://${hostname}`;
    }
    if (savedURL) {
      state.server = savedURL;
      saveState();
    }
  });

  // Build a menu
  buildMenu(mainWindow, commander);

  // Analytics on start
  if (!commander.server.includes('localhost') && analytics_enabled) {
    analyticsOnStart(userId, state.server);
  } else {
    analytics_enabled = false;
  }

  if (commander.cache) {
    // clear the caches, useful to remove password cookies
    const session = electron.session.defaultSession;
    session
      .clearStorageData({
        storages: ['appcache', 'cookies', 'local storage', 'serviceworkers'],
      })
      .then(() => {
        console.log('Electron>	Caches cleared');
        openWindow();
      });
  } else {
    openWindow();
  }

  // When the webview tries to download something: let it through, but notify the renderer on completion
  electron.session.defaultSession.on('will-download', (event, item, webContents) => {
    // Commenting out the restrictions for now
    // const aURL = new URL(item.getURL());
    // const hostname = aURL.hostname;
    // // Allow downloads from the local server or generated data
    // if (hostname !== currentDomain && aURL.protocol !== 'data:') {
    //   // do nothing
    //   event.preventDefault();
    //   // send message to the render process (browser)
    //   mainWindow.webContents.send('warning', 'File download restricted server addresses');
    // }

    // Monitor asset downloads

    // item.on('updated', (evt, state) => {
    //   if (state === 'interrupted') {
    //     console.log('Download is interrupted but can be resumed');
    //   } else if (state === 'progressing') {
    //     if (item.isPaused()) {
    //       console.log('Download is paused');
    //     } else {
    //       console.log(`Received bytes: ${item.getReceivedBytes()}`);
    //     }
    //   }
    // });

    item.once('done', (evt, state) => {
      if (state === 'completed') {
        // Send a message to the renderer process to show a notification
        mainWindow.webContents.send('download', {
          filename: item.getFilename(),
          bytes: item.getTotalBytes(),
          completed: true,
        });
      } else {
        console.log(`Download failed: ${state}`);
      }
    });
  });

  // Landing page (renderer) manages server bookmarks and redirects through this channel
  ipcMain.on('store-interface', (event, args) => {
    const request = args.request;
    switch (request) {
      case 'redirect':
        const redirectUrl = args.url;
        if (!checkServerIsSage(redirectUrl)) return;
        mainWindow.loadURL(redirectUrl);
        break;
      case 'get-list':
        updateLandingPage(mainWindow);
        break;
      case 'add-bookmark':
        const name = args.name;
        const addUrl = args.url;
        bookmarkStore.addBookmark(name, addUrl);
        updateLandingPage(mainWindow);
        break;
    }
  });

  // Mute the audio (just in case)
  // var playAudio = commander.audio || commander.display === 0;
  // mainWindow.webContents.audioMuted = !playAudio;

  // Open the DevTools.
  if (commander.console) {
    mainWindow.webContents.openDevTools();
  }

  // mainWindow.on('close', saveState);
  // Emitted when the window is closed.
  mainWindow.on('closed', function () {
    // Dereference the window object
    mainWindow = null;
  });

  // show/hide menubar when going fullscreen
  mainWindow.on('enter-full-screen', function () {
    mainWindow.setMenuBarVisibility(false);
  });
  mainWindow.on('leave-full-screen', function () {
    mainWindow.setMenuBarVisibility(true);
  });
  // mainWindow.on('blur', function () {
  //   console.log('Electron>	Window blurred');
  // });
  // mainWindow.on('focus', function () {
  //   console.log('Electron>	Window show');
  // });

  // when the display client is loaded
  mainWindow.webContents.on('did-finish-load', function () {
    if (mainWindow.isFullScreen()) {
      mainWindow.setMenuBarVisibility(false);
    }
  });

  // Track whether we're currently on a board (used by will-navigate to fence the user in)
  mainWindow.webContents.on('did-stop-loading', function () {
    let aURL = mainWindow.webContents.getURL();
    // Need to use did-stop-loading, react router does not trigger
    //   did-finish-load or will-navigate
    if (aURL.includes(currentDomain) && aURL.includes('/board/board')) {
      isAtBoard = true;
    } else {
      isAtBoard = false;
    }
  });

  // If the window opens before the server is ready,
  // wait 1 sec. and try again 4 times
  // Finally, redirect to the main server
  mainWindow.webContents.on('did-fail-load', function (ev, code, desc, vurl) {
    if (code === -27) {
      // -27 ERR_BLOCKED_BY_RESPONSE
      // ignore it
      console.log('Electron> warning: failed to load', code, desc, vurl);
    } else {
      mainWindow.loadFile('./html/landing.html');
    }
  });

  // While on a board, block links that would navigate away from the current server
  mainWindow.webContents.on('will-navigate', function (ev, destinationUrl) {
    const aURL = new URL(destinationUrl);
    const destinationHostname = aURL.hostname;

    // Prevent client from leaving domain through links
    // Can still use the remote server menu
    if (isAtBoard && destinationHostname !== currentDomain) {
      ev.preventDefault();
    }
  });

  // Detect when the title of the webpage changes to see if the user has ended up on the Gray CANNOT GET page
  mainWindow.on('page-title-updated', function (event, title) {
    // If the title is Error, then the page is not found
    if (title === 'Error') {
      // The user has ended up on the Gray CANNOT GET page
      // Redirect them back to the landing page
      mainWindow.loadFile('./html/landing.html');
    }
  });

  // A <webview> (embedded web page inside a board) is about to be created.
  // Also wires up the "pixel streaming" IPC used to mirror a webview into the board as JPEG frames.
  mainWindow.webContents.on('will-attach-webview', function (event, webPreferences, params) {
    console.log('will-attach-webview');
    // Disable alert and confirm dialogs
    webPreferences.disableDialogs = true;

    // webPreferences.contextIsolation = true;
    // webPreferences.nodeIntegration = true;
    // params.nodeIntegration = true;

    // Stop mirroring frames for a given webview
    ipcMain.on('streamview_stop', (e, args) => {
      // Message for the webview pixel streaming
      const viewContent = electron.webContents.fromId(args.id);
      if (viewContent) viewContent.endFrameSubscription();
    });
    // Start mirroring a webview: subscribe to its frames and push each as a base64 JPEG ('paint')
    ipcMain.on('streamview', (e, args) => {
      // console.log('Webview>    message', channel, args);
      // console.log('Webview> IPC Message', args.id, args.width, args.height);

      // Message for the webview pixel streaming
      const viewContent = electron.webContents.fromId(args.id);

      viewContent.enableDeviceEmulation({
        screenPosition: 'mobile',
        screenSize: { width: args.width, height: args.height },
      });

      viewContent.beginFrameSubscription(false, (image, dirty) => {
        let dataenc;
        let neww, newh;
        // Downscale by the device pixel ratio to keep the streamed frame at logical size
        const devicePixelRatio = 2;
        const quality = 60;
        if (devicePixelRatio > 1) {
          neww = dirty.width / devicePixelRatio;
          newh = dirty.height / devicePixelRatio;
          const resizedimage = image.resize({ width: neww, height: newh, quality: 'better' });
          dataenc = resizedimage.toJPEG(quality);
        } else {
          dataenc = image.toJPEG(quality);
          neww = dirty.width;
          newh = dirty.height;
        }
        mainWindow.webContents.send('paint', {
          id: args.id,
          buf: dataenc.toString('base64'),
          dirty: { ...dirty, width: neww, height: newh },
        });
      });
    });

    // Override the UserAgent variable: make websites behave better
    // Not permanent solution: here pretending to be Google Chrome
    // params.useragent =
    //   'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36';
  });

  app.on('web-contents-created', function (webContentsCreatedEvent, contents) {
    if (contents.getType() === 'webview') {
      // OLD API
      // contents.on('new-window', function (newWindowEvent, url) {
      //   console.log('Webview> New window', url);
      //   newWindowEvent.preventDefault();
      // });

      // NEW API
      contents.on('dom-ready', () => {
        // Instead of a popup, tell the renderer to open the link as another webview inside the board
        contents.setWindowOpenHandler((details) => {
          // tell the renderer to create another webview
          mainWindow.webContents.send('open-webview', { url: details.url });
          // do nothing in the main process
          return { action: 'deny' };
        });
      });

      // Block automatic download from webviews (seems to block all downloads)
      // contents.session.on('will-download', (event, item, webContents) => {
      //   event.preventDefault();
      // });
    }
  });

  // Main window: never open popups; hand web links off to the OS browser: the ones the
  // user opened in a new tab (target="_blank" links, e.g. Chakra's <Link isExternal> and
  // markdown), and explicit ones (window name 'sage3', discord). Only http(s): openExternal
  // would also launch file:// and custom protocols.
  mainWindow.webContents.setWindowOpenHandler((details) => {
    const isWebLink = /^https?:\/\//i.test(details.url);
    const isUserLink = details.disposition === 'foreground-tab' || details.disposition === 'background-tab';
    if (isWebLink && (isUserLink || details.frameName === 'sage3' || details.url.startsWith('https://discord.gg/'))) {
      shell.openExternal(details.url);
    }
    return { action: 'deny' };
  });

  // Once a webview is attached, spoof its Referer for YouTube so embedded videos play
  mainWindow.webContents.on('did-attach-webview', function (event, webContents) {
    // disableGeolocation(webContents.session);

    // Intercept HTTP requests before they're sent to modify headers
    // This is specifically for YouTube/GoogleVideo to set the Referer header
    webContents.session.webRequest.onBeforeSendHeaders(
      // Only apply this to YouTube and GoogleVideo domains
      { urls: ['*://*.youtube.com/*', '*://*.googlevideo.com/*'] },
      (details, callback) => {
        // Get the current URL being displayed in the main window
        const currentURL = mainWindow.webContents.getURL();
        // Parse the URL to extract the origin (scheme + host + port)
        var parsedURL = new URL(currentURL);
        var referrer = parsedURL.origin;
        // Set the Referer header to the current page origin
        // This helps bypass referrer restrictions on embedded content
        details.requestHeaders['Referer'] = referrer;
        // Send the modified headers back to proceed with the request
        callback({ requestHeaders: details.requestHeaders });
      },
    );
  });

  // Request from the renderer process
  ipcMain.on('asynchronous-message', (event, arg) => {
    if (arg === 'version') event.reply('version', version);
  });

  // Renderer asks to connect to a different SAGE3 server (e.g. from the server list)
  ipcMain.on('connect-url', (e, aURL) => {
    var location = aURL;
    var parsedURL = new URL(aURL);
    // Save the current location in global variable
    currentServer = parsedURL.host;
    // Update current domain
    currentDomain = parsedURL.hostname;

    if (mainWindow) {
      mainWindow.loadURL(location);
    }
  });

  // Block the zoom limits
  // i.e. pinch-to-zoom events now scale the board like a scroll event
  mainWindow.webContents.setVisualZoomLevelLimits(1, 1);

  ipcMain.on('set-scale-level', (event, arg) => {
    mainWindow.webContents.setZoomLevel(arg);
  });

  // Desktop screen-share picker: list screens/windows with thumbnails, return via 'set-source'
  ipcMain.on('request-sources', () => {
    // Get list of the monitors and windows, requesting thumbnails for each.
    // available types are screen and window
    const mediaInfo = {
      types: ['screen', 'window'],
      // types: ['screen'],
      thumbnailSize: { width: 200, height: 200 },
    };

    // Get the sources and return the result to the renderer
    desktopCapturer.getSources(mediaInfo).then((sources) => {
      const values = [];
      for (let s in sources) {
        const source = sources[s];
        const { name, id, thumbnail, display_id } = source;
        // Transform native image to base64
        const thumbnailImage = thumbnail ? thumbnail.toDataURL() : null;
        const value = {
          name,
          id,
          thumbnail: thumbnailImage,
          display_id,
          appIcon: null,
        };
        // Add to the list
        values.push(value);
      }
      // Send the array of sources to the renderer
      mainWindow.webContents.send('set-source', values);
    });
  });

  ipcMain.on('load-landing', () => {
    mainWindow.loadFile('./html/landing.html');
  });

  // Request from the renderer process
  ipcMain.on('hide-main-window', () => {
    showHidingWindow();
  });
  ipcMain.on('show-main-window', () => {
    mainWindow.show();
  });
  // Report which physical display the window sits on (renderer uses it to pick the right screen)
  ipcMain.on('request-current-display', () => {
    const winBounds = mainWindow.getBounds();
    const whichScreen = electron.screen.getDisplayNearestPoint({ x: winBounds.x, y: winBounds.y });
    mainWindow.webContents.send('current-display', whichScreen.id);
  });

  // Open external links in the default browser
  ipcMain.on('open-external-url', (event, arg) => {
    if (arg && arg.url) shell.openExternal(arg.url);
  });

  // Request for a screenshot from the web client
  ipcMain.on('take-screenshot', () => {
    takeScreenshot(mainWindow);
  });

  // The board page handles the tray's Capture Presentation Slide (servers with the feature)
  ipcMain.on('capture-ready', () => {
    setCaptureSupported(true);
  });

  // Request from user for Client Info
  ipcMain.on('client-info-request', () => {
    const info = {
      version: version,
    };
    mainWindow.webContents.send('client-info-response', info);
  });

  // Request from Client for bookmarks
  ipcMain.on('get-servers-request', () => {
    const bookmarks = bookmarkStore.getBookmarks();
    mainWindow.webContents.send('get-servers-response', bookmarks);
  });

  // Request from user to check for updates to the client
  ipcMain.on('client-update-check', () => {
    autoUpdater.checkForUpdates();
  });

  // Request from the renderer process
  // ipcMain.on('streamview', (event, arg) => {
  //   console.log('streamview>', arg.url, arg.id);
  //   // const allweb = electron.webContents.getAllWebContents();
  //   // allweb.forEach((web) => {
  //   //   console.log('web>', web.id, web);
  //   // });
  // });
}

/**
 * Dealing with certificate issues
 * used to be done in Webview app but seems to work better here now
 */
// Tolerate self-signed / transparency cert errors so display clients can reach local SAGE3 servers;
// anything more serious is still rejected below.
app.on('certificate-error', function (event, webContent, url, error, certificate, callback) {
  // This doesnt seem like a security risk yet
  if (error === 'net::ERR_CERTIFICATE_TRANSPARENCY_REQUIRED') {
    // console.log('Webview> certificate error ERR_CERTIFICATE_TRANSPARENCY_REQUIRED', url);
    // we ignore the certificate error
    event.preventDefault();
    callback(true);
  } else if (error === 'net::ERR_CERT_COMMON_NAME_INVALID') {
    // self-signed certificate
    // console.log('Webview> certificate error ERR_CERT_COMMON_NAME_INVALID', url)
    // we ignore the certificate error
    event.preventDefault();
    callback(true);
  } else if (error === 'net::ERR_CERT_AUTHORITY_INVALID') {
    // self-signed certificate
    // console.log('Webview> certificate error ERR_CERT_AUTHORITY_INVALID', url)
    // we ignore the certificate error
    event.preventDefault();
    callback(true);
  } else {
    // More troubling error
    console.log('Webview> certificate error', error, url);
    // Denied
    callback(false);
  }
});

// Windows sage3:// handling: the OS launches a new process with the URL as the last arg.
// Enforce a single instance and route that URL to the already-running window (see 'second-instance').
if (process.platform === 'win32') {
  const gotTheLock = app.requestSingleInstanceLock();

  if (!gotTheLock) {
    app.quit();
  } else {
    // For first instance
    const count = process.argv.length;
    if (count > 2) {
      const lastarg = process.argv[count - 1];
      const newurl = lastarg.replace('sage3://', 'https://');
      if (mainWindow) {
        mainWindow.loadURL(newurl);
      } else {
        // save the URL for later
        gotoURL = newurl;
      }
    }

    // Happens when a window is already opened
    app.on('second-instance', (event, commandLine, workingDirectory) => {
      const lastarg = commandLine[commandLine.length - 1];
      // Focus on the main window.
      if (mainWindow && lastarg) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
        const newurl = lastarg.replace('sage3://', 'https://');
        mainWindow.loadURL(newurl);
      } else {
        // save the URL for later
        // gotoURL = newurl;
      }
    });
  }
}

//
// Protocol handler sage3://
// Handle the custom protocol
//
// Protocol handler for osx while application is not running in the background.
// macOS delivers sage3:// links through 'open-url' (rather than argv as on Windows)
app.on('open-url', (event, url) => {
  event.preventDefault();
  // Parsing the URL to find if there is a port number
  // Asuming that if there is a port number, it is a local server with http
  // Otherwise, it is a remote server with https
  const parsedURL = new URL(url);
  // make it a valid URL
  const newurl = url.replace('sage3://', parsedURL.port ? 'http://' : 'https://');
  if (mainWindow) {
    mainWindow.loadURL(newurl);
  } else {
    // save the URL for later
    gotoURL = newurl;
  }
});

/**
 * Quit when all windows are closed.
 */
app.on('window-all-closed', function () {
  // On OS X it is common for applications and their menu bar
  // to stay active until the user quits explicitly with Cmd + Q
  // if (process.platform !== 'darwin') {
  app.quit();
  // }
});

/**
 * activate callback
 * On OS X it's common to re-create a window in the app when the
 * dock icon is clicked and there are no other window open.
 */
app.on('activate', function () {
  if (mainWindow === null) {
    createWindow();
  }
});

// Save window state and flush analytics before exiting; preventDefault + process.exit ensures
// the async work finishes before the app actually quits.
app.on('before-quit', async function (event) {
  event.preventDefault();
  saveState();
  // Analytics on stop
  if (analytics_enabled) {
    await analyticsOnStop(userId);
  }
  process.exit(0);
});

/**
 * This method will be called when Electron has finished
 * initialization and is ready to create a browser window.
 */
app.whenReady().then(createWindow);
