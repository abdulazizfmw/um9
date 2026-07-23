import { ADJACENCY } from './board.js';
import { getPhase, other } from './gameState.js';
import { getLegalPlacements, getLegalSlides } from './legalMoves.js';
import { formsMillAt } from './millDetection.js';
import { getRemovablePieces } from './removal.js';
import type { GameState, Move } from './types.js';
import { checkWinner } from './winCondition.js';

/**
 * Standard Nine Men's Morris anti-stalemate rule: without this, two evenly
 * matched players (or two AIs) can shuffle pieces in the movement/flying
 * phase forever without ever forming a mill, and the game never ends.
 */
const DRAW_NO_PROGRESS_LIMIT = 50;

function resolveAfterMove(state: GameState, movedTo: number): GameState {
  const player = state.turn;
  if (formsMillAt(state.board, movedTo, player)) {
    return { ...state, pendingRemoval: player };
  }
  let next: GameState = { ...state, turn: other(player) };
  if (next.movesSinceCapture >= DRAW_NO_PROGRESS_LIMIT) {
    return { ...next, isDraw: true };
  }
  const win = checkWinner(next);
  if (win) next = { ...next, winner: win.winner, winReason: win.reason };
  return next;
}

/** Pure reducer: validates `move` against `state` and returns the resulting state, or throws if illegal. */
export function applyMove(state: GameState, move: Move): GameState {
  if (state.winner || state.isDraw) throw new Error('Game is already over');

  if (state.pendingRemoval) {
    if (move.type !== 'remove') throw new Error('A mill was formed — must remove an opponent piece first');
    const removable = getRemovablePieces(state);
    if (!removable.includes(move.point)) throw new Error('Illegal removal: point is protected or not an opponent piece');

    const board = state.board.slice();
    board[move.point] = null;
    const remover = state.pendingRemoval;
    let next: GameState = { ...state, board, pendingRemoval: null, turn: other(remover), movesSinceCapture: 0 };
    const win = checkWinner(next);
    if (win) next = { ...next, winner: win.winner, winReason: win.reason };
    return next;
  }

  if (move.type === 'remove') throw new Error('No removal is pending');

  const player = state.turn;
  const phase = getPhase(state, player);

  if (move.type === 'place') {
    if (phase !== 'placement') throw new Error('Not in placement phase');
    if (!getLegalPlacements(state).includes(move.point)) throw new Error('Illegal placement: point is occupied');
    const board = state.board.slice();
    board[move.point] = player;
    const placed: GameState = {
      ...state,
      board,
      totalPlaced: state.totalPlaced + 1,
      movesSinceCapture: state.movesSinceCapture + 1,
    };
    return resolveAfterMove(placed, move.point);
  }

  // move.type === 'move'
  if (phase === 'placement') throw new Error('Still in placement phase');
  if (state.board[move.from] !== player) throw new Error('No piece of yours at the source point');
  if (state.board[move.to] !== null) throw new Error('Destination point is occupied');
  if (phase === 'movement' && !ADJACENCY[move.from].includes(move.to)) {
    throw new Error('Illegal move: destination is not adjacent');
  }
  const legal = getLegalSlides(state).some((m) => m.from === move.from && m.to === move.to);
  if (!legal) throw new Error('Illegal move');

  const board = state.board.slice();
  board[move.from] = null;
  board[move.to] = player;
  const moved: GameState = { ...state, board, movesSinceCapture: state.movesSinceCapture + 1 };
  return resolveAfterMove(moved, move.to);
}
