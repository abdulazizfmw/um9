import { applyMove } from '@maltakh/engine';
import type { GameState, Move, Player } from '@maltakh/engine';
import type { Server, Socket } from 'socket.io';
import {
  assignSeat,
  bothSeatsFilled,
  createRoom,
  deleteRoom,
  findSeatColorBySocket,
  getRoom,
  markPendingDisconnect,
  reclaimSeat,
  touchRoom,
  type RoomState,
} from './roomManager.js';
import { validateMove } from './validateMove.js';

interface SocketData {
  roomCode?: string;
  color?: Player;
}

function roomSnapshot(room: RoomState) {
  return { code: room.code, engineState: room.engineState as GameState };
}

export function registerSocketHandlers(io: Server): void {
  io.on('connection', (socket: Socket) => {
    const data = socket.data as SocketData;

    socket.on('create-room', () => {
      const room = createRoom();
      const color = assignSeat(room, socket.id);
      if (!color) return; // unreachable for a freshly created room
      socket.join(room.code);
      data.roomCode = room.code;
      data.color = color;
      socket.emit('room-joined', { ...roomSnapshot(room), color, isRejoin: false });
    });

    socket.on('join-room', ({ code, rejoinAs }: { code: string; rejoinAs?: Player }) => {
      const room = getRoom(code);
      if (!room) {
        socket.emit('join-error', { reason: 'الغرفة غير موجودة' });
        return;
      }

      if (rejoinAs) {
        const seat = room.seats[rejoinAs];
        if (!seat.pendingReconnect) {
          socket.emit('join-error', { reason: 'ما تقدر تنضم بهذا الدور الحين' });
          return;
        }
        reclaimSeat(room, rejoinAs, socket.id);
        socket.join(code);
        data.roomCode = code;
        data.color = rejoinAs;
        socket.emit('room-joined', { ...roomSnapshot(room), color: rejoinAs, isRejoin: true });
        socket.to(code).emit('opponent-reconnected');
        io.to(code).emit('state-update', { engineState: room.engineState });
        return;
      }

      const color = assignSeat(room, socket.id);
      if (!color) {
        socket.emit('join-error', { reason: 'الغرفة مليانة' });
        return;
      }
      socket.join(code);
      data.roomCode = code;
      data.color = color;
      socket.emit('room-joined', { ...roomSnapshot(room), color, isRejoin: false });
      socket.to(code).emit('player-joined', { color });
      if (bothSeatsFilled(room)) {
        io.to(code).emit('game-start', { engineState: room.engineState });
      }
    });

    socket.on('make-move', ({ code, move }: { code: string; move: Move }) => {
      const room = getRoom(code);
      if (!room) {
        socket.emit('action-error', { reason: 'الغرفة غير موجودة' });
        return;
      }

      const result = validateMove(room, socket.id, move);
      if (!result.ok) {
        socket.emit('action-error', { reason: result.reason });
        return;
      }

      try {
        room.engineState = applyMove(room.engineState, move);
      } catch {
        socket.emit('action-error', { reason: 'نقلة غير قانونية' });
        return;
      }

      touchRoom(room);
      io.to(code).emit('state-update', { engineState: room.engineState });
    });

    socket.on('leave-room', ({ code }: { code: string }) => {
      const room = getRoom(code);
      if (!room) return;
      const color = findSeatColorBySocket(room, socket.id);
      if (!color) return;
      socket.to(code).emit('room-closed', { reason: 'الخصم غادر الغرفة' });
      socket.leave(code);
      deleteRoom(code);
    });

    socket.on('disconnect', () => {
      const { roomCode, color } = data;
      if (!roomCode || !color) return;
      const room = getRoom(roomCode);
      if (!room) return;

      const gameAlreadyOver = Boolean(room.engineState.winner || room.engineState.isDraw);
      if (gameAlreadyOver || !bothSeatsFilled(room)) {
        deleteRoom(roomCode);
        return;
      }

      room.seats[color].socketId = null;
      markPendingDisconnect(room, color, () => {
        io.to(roomCode).emit('room-closed', { reason: 'الخصم ما رجع، انتهت الجولة' });
        deleteRoom(roomCode);
      });
      socket.to(roomCode).emit('opponent-disconnected');
    });
  });
}
