import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({ autoConnect: true });
    if (import.meta.env.DEV) (window as unknown as { __socket: Socket }).__socket = socket;
  }
  return socket;
}

const STORAGE_KEY = 'maltakh-room';

export interface SavedRoom {
  code: string;
  color: 'white' | 'black';
}

export function saveRoomSession(room: SavedRoom): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(room));
}

export function loadRoomSession(): SavedRoom | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SavedRoom;
  } catch {
    return null;
  }
}

export function clearRoomSession(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}
