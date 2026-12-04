// Puente seguro entre la web y el proceso principal: window.bolasDesktop
import { contextBridge, ipcRenderer } from 'electron';

/** Estado de las actualizaciones automáticas (solo la versión instalada se actualiza sola). */
export interface UpdateState {
  phase: 'dev' | 'portable' | 'idle' | 'checking' | 'none' | 'downloading' | 'ready' | 'error';
  current: string;
  latest?: string;
  percent?: number;
  message?: string;
}

export interface BolasDesktop {
  version: string;
  saveFile(
    name: string,
    data: Uint8Array,
  ): Promise<{ status: 'saved'; path: string } | { status: 'declined' }>;
  showInFolder(path: string): Promise<void>;
  openFile(): Promise<{ name: string; data: Uint8Array } | null>;
  /** descarga el audio de un vídeo de YouTube (solo escritorio) */
  youtubeAudio(url: string): Promise<{ name: string; title: string; data: Uint8Array }>;
  onYoutubeProgress(cb: (text: string) => void): void;
  onMenu(cb: (action: string) => void): void;
  updateState(): Promise<UpdateState>;
  checkUpdates(): Promise<UpdateState>;
  installUpdate(): Promise<void>;
  openReleases(): Promise<void>;
  onUpdateState(cb: (state: UpdateState) => void): void;
}

const api: BolasDesktop = {
  version: ipcRenderer.sendSync('app-version') as string,
  saveFile: (name, data) => ipcRenderer.invoke('save-file', name, data),
  showInFolder: (p) => ipcRenderer.invoke('show-in-folder', p),
  openFile: () => ipcRenderer.invoke('open-file'),
  youtubeAudio: (url) => ipcRenderer.invoke('youtube-audio', url),
  onYoutubeProgress: (cb) => ipcRenderer.on('youtube-progress', (_e, text: string) => cb(text)),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action: string) => cb(action)),
  updateState: () => ipcRenderer.invoke('update-state'),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  openReleases: () => ipcRenderer.invoke('open-releases'),
  onUpdateState: (cb) => ipcRenderer.on('update-state', (_e, s: UpdateState) => cb(s)),
};
contextBridge.exposeInMainWorld('bolasDesktop', api);
