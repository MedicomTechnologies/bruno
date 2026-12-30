const { ipcRenderer, contextBridge, webUtils, shell } = require('electron');
const { isBenchmarkEnabled } = require('./utils/benchmark');
const {
  invokeChannels,
  sendChannels,
  isAllowedEventChannel,
  assertAllowedChannel
} = require('./ipc/ipc-allowlist');
const {
  recordIpcInvokeStart,
  recordIpcInvokeEnd,
  drainIpcEvents
} = require('./benchmark/preload');

const benchmarkEnabled = isBenchmarkEnabled();

contextBridge.exposeInMainWorld('isPlaywright', process.env.PLAYWRIGHT === 'true');
contextBridge.exposeInMainWorld('isBenchmarkBuild', benchmarkEnabled);

if (benchmarkEnabled) {
  contextBridge.exposeInMainWorld('benchmarkDrainIpcEvents', drainIpcEvents);
}

const invokeWithBenchmark = async (channel, ...args) => {
  if (!benchmarkEnabled || (typeof channel === 'string' && channel.startsWith('benchmark:'))) {
    return ipcRenderer.invoke(channel, ...args);
  }

  const context = recordIpcInvokeStart(channel, ...args);

  try {
    return await ipcRenderer.invoke(channel, ...args);
  } finally {
    recordIpcInvokeEnd(channel, context);
  }
};

contextBridge.exposeInMainWorld('ipcRenderer', {
  invoke: (channel, ...args) => {
    // PHI guard: a page script can only call channels the app registers.
    assertAllowedChannel(channel, invokeChannels);
    return invokeWithBenchmark(channel, ...args);
  },
  send: (channel, ...args) => {
    assertAllowedChannel(channel, sendChannels);
    return ipcRenderer.send(channel, ...args);
  },
  on: (channel, handler) => {
    if (!isAllowedEventChannel(channel)) {
      throw new Error('Blocked IPC channel');
    }
    // Deliberately strip event as it includes `sender`
    const subscription = (event, ...args) => {
      // Ensure args is always an array to prevent undefined errors
      const safeArgs = args && args.length ? args : [];
      handler(...safeArgs);
    };
    ipcRenderer.on(channel, subscription);

    return () => {
      ipcRenderer.removeListener(channel, subscription);
    };
  },
  getFilePath(file) {
    const path = webUtils.getPathForFile(file);
    return path;
  },
  openExternal: (url) => {
    // PHI guard: block Bruno telemetry, account, and upgrade hosts.
    let parsed;
    try {
      parsed = new URL(url);
    } catch (err) {
      return Promise.reject(new Error('Blocked URL scheme'));
    }
    const hostname = parsed.hostname.replace(/\.$/, '');
    const blockedHost = /(^|\.)((posthog|usebruno)\.com)$/i.test(hostname);
    if (blockedHost || !/^(https?|mailto):/i.test(url)) {
      return Promise.reject(new Error('Blocked URL'));
    }
    return shell.openExternal(url);
  }
});
