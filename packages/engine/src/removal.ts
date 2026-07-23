import { isPointInUnbrokenMill } from './millDetection.js';
import type { GameState } from './types.js';

/**
 * Points belonging to the opponent of `state.pendingRemoval` that are legal to remove.
 * Standard protection rule: a piece inside an unbroken mill cannot be removed unless
 * every one of the opponent's remaining pieces is inside some mill.
 */
export function getRemovablePieces(state: GameState): number[] {
  const remover = state.pendingRemoval;
  if (!remover) return [];
  const opponent = remover === 'white' ? 'black' : 'white';

  const opponentPoints: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === opponent) opponentPoints.push(i);
  }

  const unprotected = opponentPoints.filter((p) => !isPointInUnbrokenMill(state.board, p));
  return unprotected.length > 0 ? unprotected : opponentPoints;
}
