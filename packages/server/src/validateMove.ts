import { getLegalMoves } from '@maltakh/engine';
import type { Move } from '@maltakh/engine';
import { findSeatColorBySocket, type RoomState } from './roomManager.js';

function movesEqual(a: Move, b: Move): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'place' && b.type === 'place') return a.point === b.point;
  if (a.type === 'remove' && b.type === 'remove') return a.point === b.point;
  if (a.type === 'move' && b.type === 'move') return a.from === b.from && a.to === b.to;
  return false;
}

export type ValidationResult = { ok: true } | { ok: false; reason: string };

/**
 * Server-side authoritative check: re-derives whose turn it is and whether the
 * requested move is legal, purely from engine state — never trusts client intent.
 */
export function validateMove(room: RoomState, socketId: string, move: Move): ValidationResult {
  const { engineState } = room;
  if (engineState.winner || engineState.isDraw) return { ok: false, reason: 'الجولة خلصت' };

  const actingColor = findSeatColorBySocket(room, socketId);
  if (!actingColor) return { ok: false, reason: 'أنت مو لاعب في هالغرفة' };

  const expectedColor = engineState.pendingRemoval ?? engineState.turn;
  if (actingColor !== expectedColor) return { ok: false, reason: 'مو دورك' };

  const legal = getLegalMoves(engineState).some((m) => movesEqual(m, move));
  if (!legal) return { ok: false, reason: 'نقلة غير قانونية' };

  return { ok: true };
}
