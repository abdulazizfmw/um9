import { applyMove, getLegalMoves, getPhase } from '@maltakh/engine';
import type { GameState, Move, Player } from '@maltakh/engine';
import { evaluate } from './evaluate.js';

interface SearchResult {
  score: number;
  move: Move | null;
}

function minimax(state: GameState, depth: number, alpha: number, beta: number, rootPlayer: Player): SearchResult {
  if (depth === 0 || state.winner || state.isDraw) {
    return { score: evaluate(state, rootPlayer), move: null };
  }

  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    return { score: evaluate(state, rootPlayer), move: null };
  }

  const maximizing = state.turn === rootPlayer;
  let best = maximizing ? -Infinity : Infinity;
  let bestMove: Move = moves[0];

  for (const move of moves) {
    const child = applyMove(state, move);
    const { score } = minimax(child, depth - 1, alpha, beta, rootPlayer);
    if (maximizing) {
      if (score > best) {
        best = score;
        bestMove = move;
      }
      alpha = Math.max(alpha, best);
    } else {
      if (score < best) {
        best = score;
        bestMove = move;
      }
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }

  return { score: best, move: bestMove };
}

export type Difficulty = 'easy' | 'medium' | 'hard';

interface DifficultyConfig {
  depth: number;
  randomness: number;
}

const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: { depth: 2, randomness: 0.35 },
  medium: { depth: 3, randomness: 0 },
  hard: { depth: 5, randomness: 0 },
};

// Which opponent piece to remove after a mill is a much shallower decision than a
// full move — searching it at full difficulty depth doubles the AI's "thinking" time
// on every capture for no real gain in play strength.
const REMOVAL_DEPTH = 2;

/** Picks the AI's move for `state.turn` (or the pending removal, if any) at the given difficulty. */
export function getBestMove(state: GameState, difficulty: Difficulty): Move | null {
  const moves = getLegalMoves(state);
  if (moves.length === 0) return null;

  const { depth, randomness } = DIFFICULTIES[difficulty];
  if (randomness > 0 && Math.random() < randomness) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  let effectiveDepth = depth;
  if (state.pendingRemoval) {
    effectiveDepth = Math.min(depth, REMOVAL_DEPTH);
  } else if (getPhase(state, state.turn) === 'flying') {
    // Flying-phase branching (any empty point is a legal destination) explodes
    // combinatorially, so it needs a steeper cut than the other phases.
    effectiveDepth = Math.min(depth, 3);
  }

  const { move } = minimax(state, effectiveDepth, -Infinity, Infinity, state.turn);
  return move ?? moves[0];
}
