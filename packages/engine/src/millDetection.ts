import { MILLS_BY_POINT } from './board.js';
import type { Cell, Player } from './types.js';

/** Does placing/landing `player`'s piece on `point` complete a mill, given the board AFTER the move? */
export function formsMillAt(board: Cell[], point: number, player: Player): boolean {
  const lines = MILLS_BY_POINT[point] ?? [];
  return lines.some((line) => line.every((p) => board[p] === player));
}

/** Is `point` currently part of an unbroken mill belonging to its own occupant? */
export function isPointInUnbrokenMill(board: Cell[], point: number): boolean {
  const owner = board[point];
  if (!owner) return false;
  const lines = MILLS_BY_POINT[point] ?? [];
  return lines.some((line) => line.every((p) => board[p] === owner));
}
