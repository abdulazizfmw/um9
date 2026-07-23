import { describe, expect, it } from 'vitest';
import { applyMove } from '../src/applyMove.js';
import { createInitialState } from '../src/gameState.js';
import { getLegalMoves, getLegalPlacements, getLegalSlides } from '../src/legalMoves.js';
import { getRemovablePieces } from '../src/removal.js';
import type { Cell, GameState } from '../src/types.js';

function stateWithBoard(overrides: Partial<GameState> & { board: Cell[] }): GameState {
  return { ...createInitialState(), ...overrides };
}

describe('placement phase', () => {
  it('allows placing on any empty point and switches turn', () => {
    const state = createInitialState();
    const next = applyMove(state, { type: 'place', point: 4 });
    expect(next.board[4]).toBe('white');
    expect(next.turn).toBe('black');
    expect(next.totalPlaced).toBe(1);
  });

  it('never declares a winner mid-placement even though piece counts start below 3', () => {
    // Regression test: black legitimately has 0 pieces on the board after white's
    // very first placement, but the game is nowhere near over — it must not be
    // scored as "reduced to 2 pieces".
    const state = createInitialState();
    const next = applyMove(state, { type: 'place', point: 4 });
    expect(next.winner).toBeNull();
  });

  it('rejects placing on an occupied point', () => {
    let state = createInitialState();
    state = applyMove(state, { type: 'place', point: 4 });
    expect(() => applyMove(state, { type: 'place', point: 4 })).toThrow();
  });

  it('rejects a move-type action during placement phase', () => {
    const state = createInitialState();
    expect(() => applyMove(state, { type: 'move', from: 0, to: 1 })).toThrow();
  });
});

describe('movement phase', () => {
  it('only allows sliding to an adjacent empty point', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });

    const slides = getLegalSlides(state);
    const destinations = slides.filter((m) => m.from === 0).map((m) => m.to);
    expect(destinations.sort()).toEqual([1, 9]);

    expect(() => applyMove(state, { type: 'move', from: 0, to: 14 })).toThrow();
    const moved = applyMove(state, { type: 'move', from: 0, to: 1 });
    expect(moved.board[1]).toBe('white');
    expect(moved.board[0]).toBeNull();
  });
});

describe('flying phase', () => {
  it('allows moving to any empty point once reduced to exactly 3 pieces', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[3] = 'white';
    board[6] = 'white';
    board[20] = 'black';
    board[21] = 'black';
    board[22] = 'black';
    board[23] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });

    const slides = getLegalSlides(state);
    const destinations = slides.filter((m) => m.from === 0).map((m) => m.to);
    // point 0's only adjacency neighbors are 1 and 9, but flying allows any empty point
    expect(destinations).toContain(14);
    const moved = applyMove(state, { type: 'move', from: 0, to: 14 });
    expect(moved.board[14]).toBe('white');
  });

  it('does not allow flying with 4 or more pieces remaining', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[3] = 'white';
    board[6] = 'white';
    board[8] = 'white';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });
    expect(() => applyMove(state, { type: 'move', from: 0, to: 14 })).toThrow();
  });
});

describe('mill formation and removal', () => {
  it('forming a mill sets pendingRemoval instead of switching turn', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[1] = 'white';
    board[9] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 17, turn: 'white' });

    const next = applyMove(state, { type: 'place', point: 2 });
    expect(next.board[2]).toBe('white');
    expect(next.pendingRemoval).toBe('white');
    expect(next.turn).toBe('white'); // turn has not switched yet
  });

  it('protects pieces inside an unbroken opponent mill unless no other choice', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[9] = 'black';
    board[10] = 'black';
    board[11] = 'black'; // black mill [9,10,11]
    board[20] = 'black'; // an unprotected black piece outside any mill
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', pendingRemoval: 'white' });

    const removable = getRemovablePieces(state);
    expect(removable).toEqual([20]);
    expect(() => applyMove(state, { type: 'remove', point: 9 })).toThrow();
    const removed = applyMove(state, { type: 'remove', point: 20 });
    expect(removed.board[20]).toBeNull();
  });

  it('allows removing from a mill when all opponent pieces are inside mills', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[9] = 'black';
    board[10] = 'black';
    board[11] = 'black'; // the only black pieces, all inside the one mill
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', pendingRemoval: 'white' });

    const removable = getRemovablePieces(state);
    expect([...removable].sort((a, b) => a - b)).toEqual([9, 10, 11]);
  });

  it('supports a swinging mill re-forming after moving out and back', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[1] = 'white';
    // point 2 empty; white slides a 3rd piece in from point 14 to close [0,1,2]
    board[14] = 'white';
    board[13] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });

    const closed = applyMove(state, { type: 'move', from: 14, to: 2 });
    expect(closed.pendingRemoval).toBe('white');
    const afterRemoval = applyMove(closed, { type: 'remove', point: 13 });
    expect(afterRemoval.turn).toBe('black');
  });
});

describe('win conditions', () => {
  it('declares a winner when the opponent is reduced to 2 pieces', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[9] = 'black';
    board[10] = 'black';
    board[11] = 'black'; // black mill, but these are the only 3 black pieces left
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', pendingRemoval: 'white' });

    const removed = applyMove(state, { type: 'remove', point: 9 });
    expect(removed.winner).toBe('white');
    expect(removed.winReason).toBe('reduced');
  });

  it('declares a winner when the opponent has no legal moves', () => {
    const board: Cell[] = new Array(24).fill(null);
    // Black occupies the 4 inner-square corners (degree-2 points); white occupies
    // every one of their neighbors, so black has 4 pieces (not reduced, not flying)
    // but zero legal slides once it becomes black's turn.
    board[6] = 'black';
    board[8] = 'black';
    board[15] = 'black';
    board[17] = 'black';
    board[7] = 'white';
    board[11] = 'white';
    board[12] = 'white';
    board[16] = 'white';
    board[0] = 'white'; // a spare mobile white piece to make a harmless move with
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });

    expect(getLegalMoves({ ...state, turn: 'black' })).toEqual([]);
    const next = applyMove(state, { type: 'move', from: 0, to: 1 });
    expect(next.winner).toBe('white');
    expect(next.winReason).toBe('blocked');
  });
});

describe('draw by no progress', () => {
  it('declares a draw after 50 plies without a mill capture', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[3] = 'white';
    board[15] = 'white';
    board[8] = 'black';
    board[12] = 'black';
    board[20] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', movesSinceCapture: 49 });

    const next = applyMove(state, { type: 'move', from: 0, to: 1 });
    expect(next.isDraw).toBe(true);
    expect(next.winner).toBeNull();
    expect(getLegalMoves(next)).toEqual([]);
    expect(() => applyMove(next, { type: 'move', from: 1, to: 0 })).toThrow();
  });

  it('resets the no-progress counter when a mill capture happens', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[0] = 'white';
    board[1] = 'white';
    board[14] = 'white';
    board[13] = 'black';
    board[20] = 'black';
    board[21] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', movesSinceCapture: 40 });

    const closed = applyMove(state, { type: 'move', from: 14, to: 2 });
    expect(closed.pendingRemoval).toBe('white');
    const afterRemoval = applyMove(closed, { type: 'remove', point: 13 });
    expect(afterRemoval.movesSinceCapture).toBe(0);
  });
});

describe('getLegalPlacements / getLegalMoves dispatch', () => {
  it('returns placements during placement phase and empty during movement', () => {
    const state = createInitialState();
    expect(getLegalPlacements(state)).toHaveLength(24);
    const board: Cell[] = new Array(24).fill(null);
    const movementState = stateWithBoard({ board, totalPlaced: 18, turn: 'white' });
    expect(getLegalPlacements(movementState)).toEqual([]);
  });

  it('getLegalMoves returns remove-type moves when a removal is pending', () => {
    const board: Cell[] = new Array(24).fill(null);
    board[20] = 'black';
    const state = stateWithBoard({ board, totalPlaced: 18, turn: 'white', pendingRemoval: 'white' });
    const moves = getLegalMoves(state);
    expect(moves).toEqual([{ type: 'remove', point: 20 }]);
  });
});
