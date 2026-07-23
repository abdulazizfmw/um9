import { createInitialState } from '@maltakh/engine';
import type { GameState, Player } from '@maltakh/engine';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

const RECONNECT_GRACE_MS = 60_000;
const IDLE_SWEEP_INTERVAL_MS = 5 * 60_000;
const IDLE_ROOM_LIMIT_MS = 30 * 60_000;

export interface SeatState {
  socketId: string | null;
  pendingReconnect: boolean;
}

export interface RoomState {
  code: string;
  engineState: GameState;
  seats: Record<Player, SeatState>;
  createdAt: number;
  lastActivityAt: number;
  disconnectTimers: Record<Player, ReturnType<typeof setTimeout> | null>;
}

const rooms = new Map<string, RoomState>();

function generateCode(): string {
  let code: string;
  do {
    code = Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
  } while (rooms.has(code));
  return code;
}

export function createRoom(): RoomState {
  const code = generateCode();
  const room: RoomState = {
    code,
    engineState: createInitialState(),
    seats: {
      white: { socketId: null, pendingReconnect: false },
      black: { socketId: null, pendingReconnect: false },
    },
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
    disconnectTimers: { white: null, black: null },
  };
  rooms.set(code, room);
  return room;
}

export function getRoom(code: string): RoomState | undefined {
  return rooms.get(code);
}

export function deleteRoom(code: string): void {
  const room = rooms.get(code);
  if (room) {
    for (const color of ['white', 'black'] as Player[]) {
      const timer = room.disconnectTimers[color];
      if (timer) clearTimeout(timer);
    }
  }
  rooms.delete(code);
}

export function touchRoom(room: RoomState): void {
  room.lastActivityAt = Date.now();
}

/** Assigns the first open (and not mid-reconnect) seat to `socketId`. Returns null if the room is full. */
export function assignSeat(room: RoomState, socketId: string): Player | null {
  for (const color of ['white', 'black'] as Player[]) {
    const seat = room.seats[color];
    if (seat.socketId === null && !seat.pendingReconnect) {
      seat.socketId = socketId;
      return color;
    }
  }
  return null;
}

/** Reclaims a seat left pending-reconnect by a previous socket id for the same color. */
export function reclaimSeat(room: RoomState, color: Player, socketId: string): void {
  const seat = room.seats[color];
  seat.socketId = socketId;
  seat.pendingReconnect = false;
  const timer = room.disconnectTimers[color];
  if (timer) {
    clearTimeout(timer);
    room.disconnectTimers[color] = null;
  }
}

export function findSeatColorBySocket(room: RoomState, socketId: string): Player | null {
  for (const color of ['white', 'black'] as Player[]) {
    if (room.seats[color].socketId === socketId) return color;
  }
  return null;
}

export function bothSeatsFilled(room: RoomState): boolean {
  return room.seats.white.socketId !== null && room.seats.black.socketId !== null;
}

export function markPendingDisconnect(
  room: RoomState,
  color: Player,
  onExpire: () => void,
): void {
  const seat = room.seats[color];
  seat.pendingReconnect = true;
  const timer = setTimeout(onExpire, RECONNECT_GRACE_MS);
  room.disconnectTimers[color] = timer;
}

export function sweepIdleRooms(): void {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.lastActivityAt > IDLE_ROOM_LIMIT_MS) {
      deleteRoom(code);
    }
  }
}

export function startIdleSweep(): ReturnType<typeof setInterval> {
  return setInterval(sweepIdleRooms, IDLE_SWEEP_INTERVAL_MS);
}
