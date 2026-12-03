require('dotenv').config();
const { ipcMain } = require('electron');
const fetch = require('node-fetch');

const fetchNotifications = async () => {
  // PHI guard: do not call appinfo.usebruno.com or BRUNO_INFO_ENDPOINT.
  return [];
};

const pushNotifications = async (mainWindow) => {
  try {
    const notifications = await fetchNotifications();
    mainWindow.webContents.send('main:load-notifications', notifications);
  } catch (error) {
    console.error('Error while fetching notifications!', error);
  }
};

const registerNotificationsIpc = (mainWindow, watcher) => {
  mainWindow.webContents.on('did-finish-load', () => pushNotifications(mainWindow));
  ipcMain.on('renderer:notifications-opened', () => pushNotifications(mainWindow));
};

module.exports = registerNotificationsIpc;
