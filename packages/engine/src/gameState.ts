import { BOARD_SIZE } from './board.js';
import type { Cell, GameState, Phase, Player } from './types.js';

export function other(player: Player): Player {
  return player === 'white' ? 'black' : 'white';
}

export function countPieces(board: Cell[], player: Player): number {
  let n = 0;
  for (const cell of board) if (cell === player) n++;
  return n;
}

export function getPhase(state: GameState, player: Player): Phase {
  if (state.totalPlaced < 18) return 'placement';
  return countPieces(state.board, player) === 3 ? 'flying' : 'movement';
}

export function createInitialState(): GameState {
  return {
    board: new Array<Cell>(BOARD_SIZE).fill(null),
    turn: 'white',
    totalPlaced: 0,
    pendingRemoval: null,
    winner: null,
    winReason: null,
    movesSinceCapture: 0,
    isDraw: false,
  };
}
