import { contextBridge, ipcRenderer } from 'electron';

export type UpdateStatusPayload =
    | { status: 'available'; version: string }
    | { status: 'downloading'; percent: number }
    | { status: 'downloaded' }
    | { status: 'error'; message: string };

contextBridge.exposeInMainWorld('updaterAPI', {
    onUpdateStatus: (callback: (payload: UpdateStatusPayload) => void) => {
        const listener = (_event: Electron.IpcRendererEvent, payload: UpdateStatusPayload) => {
            callback(payload);
        };
        ipcRenderer.on('update-status', listener);

        // Retorna função para limpar o listener se necessário
        return () => ipcRenderer.removeListener('update-status', listener);
    },
    downloadUpdate: () => ipcRenderer.invoke('updater:download'),
    installUpdate: () => ipcRenderer.invoke('updater:install'),
});