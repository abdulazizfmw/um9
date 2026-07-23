import { countPieces, other } from './gameState.js';
import { getLegalMoves } from './legalMoves.js';
import type { GameState, Player, WinReason } from './types.js';

/**
 * Checks whether the side to move (`state.turn`) has already lost, either by
 * being reduced to 2 pieces or by having zero legal moves available.
 * Only meaningful when `state.pendingRemoval` is null (i.e. after a turn has
 * fully switched to the next player).
 */
export function checkWinner(state: GameState): { winner: Player; reason: WinReason } | null {
  if (state.totalPlaced < 18) return null; // still placing — a low piece count is expected, not a loss

  const player = state.turn;
  if (countPieces(state.board, player) <= 2) {
    return { winner: other(player), reason: 'reduced' };
  }
  if (getLegalMoves(state).length === 0) {
    return { winner: other(player), reason: 'blocked' };
  }
  return null;
}
