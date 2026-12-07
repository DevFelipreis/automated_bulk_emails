import { app, BrowserWindow } from 'electron';
import { initDatabaseOnFirstRun } from '../electron/backend/src/database/prisma';
import { autoUpdater } from 'electron-updater';
import { ipcMain } from 'electron';

app.whenReady().then(async () => {
    const userDataDir = app.getPath('userData');
    await initDatabaseOnFirstRun(userDataDir);

    // Aqui você inicia seu servidor Express/rotas já com o banco pronto
    // e em seguida cria a BrowserWindow
});



function setupAutoUpdater(win: BrowserWindow) {
    // Só faz sentido em build empacotado (fora do dev)
    if (!app.isPackaged) return;

    autoUpdater.autoDownload = false; // deixa o usuário escolher ou avisa antes

    autoUpdater.on('update-available', (info) => {
        win.webContents.send('update-status', {
            status: 'available',
            version: info.version,
        });
    });

    autoUpdater.on('download-progress', (progress) => {
        win.webContents.send('update-status', {
            status: 'downloading',
            percent: Math.round(progress.percent),
        });
    });

    autoUpdater.on('update-downloaded', () => {
        win.webContents.send('update-status', {
            status: 'downloaded',
        });
    });

    autoUpdater.on('error', (err) => {
        win.webContents.send('update-status', {
            status: 'error',
            message: err.message,
        });
    });

    autoUpdater.checkForUpdates();
}



ipcMain.handle('updater:download', async () => {
    if (!app.isPackaged) return;
    await autoUpdater.downloadUpdate();
});

ipcMain.handle('updater:install', () => {
    if (!app.isPackaged) return;
    autoUpdater.quitAndInstall();
});