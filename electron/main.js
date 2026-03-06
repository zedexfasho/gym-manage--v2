const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const log = require('electron-log');
const db = require('./database');

log.transports.file.level = 'info';
log.transports.console.level = 'debug';
log.info('[MAIN] Application starting...');

process.on('uncaughtException', (error) => {
  log.error('[MAIN] Uncaught Exception:', error);
  app.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  log.error('[MAIN] Unhandled Rejection:', reason);
});

let mainWindow = null;

function createWindow() {
  try {
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 1024,
      minHeight: 700,
      backgroundColor: '#0f172a',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, 'preload.js')
      },
      show: false,
      title: 'Amitié Fitness'
    });

    const isDev = !app.isPackaged;
    
    if (isDev) {
      mainWindow.loadURL('http://localhost:5173');
      mainWindow.webContents.openDevTools();
    } else {
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
      log.info('[MAIN] Window shown');
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    log.info('[MAIN] Window created successfully');
  } catch (error) {
    log.error('[MAIN] Error creating window:', error);
    throw error;
  }
}

app.whenReady().then(() => {
  try {
    log.info('[MAIN] App ready, initializing database...');
    db.initDatabase();
    createWindow();
  } catch (error) {
    log.error('[MAIN] Initialization error:', error);
    app.exit(1);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  log.info('[MAIN] App quitting, creating backup...');
  try {
    db.createBackup();
    db.closeDatabase();
  } catch (error) {
    log.error('[MAIN] Error during cleanup:', error);
  }
});

ipcMain.handle('getMembers', async () => {
  try {
    return { success: true, data: db.getMembers() };
  } catch (error) {
    log.error('[MAIN] getMembers error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('addMember', async (event, data) => {
  try {
    return { success: true, data: db.addMember(data) };
  } catch (error) {
    log.error('[MAIN] addMember error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('updateMember', async (event, id, data) => {
  try {
    return { success: true, data: db.updateMember(id, data) };
  } catch (error) {
    log.error('[MAIN] updateMember error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('deleteMember', async (event, id) => {
  try {
    return { success: true, data: db.deleteMember(id) };
  } catch (error) {
    log.error('[MAIN] deleteMember error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getClientTypes', async () => {
  try {
    return { success: true, data: db.getClientTypes() };
  } catch (error) {
    log.error('[MAIN] getClientTypes error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('addClientType', async (event, data) => {
  try {
    return { success: true, data: db.addClientType(data) };
  } catch (error) {
    log.error('[MAIN] addClientType error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('updateClientType', async (event, id, data) => {
  try {
    return { success: true, data: db.updateClientType(id, data) };
  } catch (error) {
    log.error('[MAIN] updateClientType error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('addPayment', async (event, data) => {
  try {
    return { success: true, data: db.addPayment(data) };
  } catch (error) {
    log.error('[MAIN] addPayment error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getTransactions', async () => {
  try {
    return { success: true, data: db.getTransactions() };
  } catch (error) {
    log.error('[MAIN] getTransactions error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getBalance', async () => {
  try {
    return { success: true, data: db.getBalance() };
  } catch (error) {
    log.error('[MAIN] getBalance error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getProducts', async () => {
  try {
    return { success: true, data: db.getProducts() };
  } catch (error) {
    log.error('[MAIN] getProducts error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('addProduct', async (event, data) => {
  try {
    return { success: true, data: db.addProduct(data) };
  } catch (error) {
    log.error('[MAIN] addProduct error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('updateProduct', async (event, id, data) => {
  try {
    return { success: true, data: db.updateProduct(id, data) };
  } catch (error) {
    log.error('[MAIN] updateProduct error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sellProduct', async (event, data) => {
  try {
    return { success: true, data: db.sellProduct(data) };
  } catch (error) {
    log.error('[MAIN] sellProduct error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getDashboardStats', async () => {
  try {
    return { success: true, data: db.getDashboardStats() };
  } catch (error) {
    log.error('[MAIN] getDashboardStats error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('getHistory', async (event, limit) => {
  try {
    return { success: true, data: db.getHistory(limit) };
  } catch (error) {
    log.error('[MAIN] getHistory error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('checkLicense', async () => {
  try {
    return { success: true, data: db.checkLicense() };
  } catch (error) {
    log.error('[MAIN] checkLicense error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('activateLicense', async (event, key) => {
  try {
    return { success: true, data: db.activateLicense(key) };
  } catch (error) {
    log.error('[MAIN] activateLicense error:', error);
    return { success: false, error: error.message };
  }
});

log.info('[MAIN] All IPC handlers registered');

