/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

const { ipcRenderer, contextBridge } = require('electron');

// Allow-list of IPC channel names the renderer is permitted to use.
// Any channel not in this list is silently ignored below, so a compromised
// renderer cannot reach arbitrary main-process handlers.
const validChannels = [
  'client-info-response',
  'client-info-request',
  'client-update-check',
  'request-sources',
  'set-source',
  'connect-url',
  'asynchronous-message',
  'close-connect-page',
  'take-screenshot',
  'captured-window',
  'capture-ready',
  'streamview',
  'streamview_stop',
  'paint',
  'load-landing',
  'store-interface',
  'hide-main-window',
  'show-main-window',
  'request-current-display',
  'current-display',
  'open-external-url',
  'open-webview',
  'get-servers-request',
  'get-servers-response',
  'set-scale-level',
];

// With context isolation on, the renderer cannot touch Node/Electron directly.
// contextBridge exposes only this small, vetted API as window.electron,
// and every method gates its channel through the validChannels allow-list.
contextBridge.exposeInMainWorld('electron', {
  send: (channel, data) => {
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  on: (channel, callback) => {
    if (validChannels.includes(channel)) {
      // Strip the IpcRendererEvent so the renderer callback only sees the payload
      const newCallback = (_, data) => callback(data);
      ipcRenderer.on(channel, newCallback);
    }
  },
  once: (channel, callback) => {
    if (validChannels.includes(channel)) {
      const newCallback = (_, data) => callback(data);
      ipcRenderer.once(channel, newCallback);
    }
  },
  removeListener: (channel, callback) => {
    if (validChannels.includes(channel)) {
      ipcRenderer.removeListener(channel, callback);
    }
  },
  removeAllListeners: (channel) => {
    if (validChannels.includes(channel)) {
      ipcRenderer.removeAllListeners(channel);
    }
  },
});
