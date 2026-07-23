import { ADJACENCY } from './board.js';
import { getPhase } from './gameState.js';
import { getRemovablePieces } from './removal.js';
import type { GameState, Move } from './types.js';

export function getLegalPlacements(state: GameState): number[] {
  if (state.pendingRemoval) return [];
  if (getPhase(state, state.turn) !== 'placement') return [];
  const empties: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === null) empties.push(i);
  }
  return empties;
}

export function getLegalSlides(state: GameState): { from: number; to: number }[] {
  if (state.pendingRemoval) return [];
  const phase = getPhase(state, state.turn);
  if (phase === 'placement') return [];

  const moves: { from: number; to: number }[] = [];
  const emptyPoints: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === null) emptyPoints.push(i);
  }

  for (let from = 0; from < state.board.length; from++) {
    if (state.board[from] !== state.turn) continue;
    const destinations = phase === 'flying' ? emptyPoints : ADJACENCY[from].filter((to) => state.board[to] === null);
    for (const to of destinations) moves.push({ from, to });
  }
  return moves;
}

/** All legal moves for the side to move, in whichever phase/action is currently pending. */
export function getLegalMoves(state: GameState): Move[] {
  if (state.winner || state.isDraw) return [];
  if (state.pendingRemoval) {
    return getRemovablePieces(state).map((point) => ({ type: 'remove', point }));
  }
  const phase = getPhase(state, state.turn);
  if (phase === 'placement') {
    return getLegalPlacements(state).map((point) => ({ type: 'place', point }));
  }
  return getLegalSlides(state).map(({ from, to }) => ({ type: 'move', from, to }));
}
