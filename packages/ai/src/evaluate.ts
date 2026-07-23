import { MILLS, countPieces, getLegalMoves, getPhase, other } from '@maltakh/engine';
import type { GameState, Player } from '@maltakh/engine';

function countOpenThreats(board: (Player | null)[], player: Player): number {
  let count = 0;
  for (const line of MILLS) {
    let mine = 0;
    let empty = 0;
    for (const p of line) {
      if (board[p] === player) mine++;
      else if (board[p] === null) empty++;
    }
    if (mine === 2 && empty === 1) count++;
  }
  return count;
}

const WIN_SCORE = 1_000_000;

/** Positive scores favor `forPlayer`. */
export function evaluate(state: GameState, forPlayer: Player): number {
  if (state.winner === forPlayer) return WIN_SCORE;
  if (state.winner) return -WIN_SCORE;
  if (state.isDraw) return 0;

  const opponent = other(forPlayer);
  const phase = getPhase(state, forPlayer);

  const pieceDiff = countPieces(state.board, forPlayer) - countPieces(state.board, opponent);
  const openThreatDiff = countOpenThreats(state.board, forPlayer) - countOpenThreats(state.board, opponent);
  const mobilityMine = getLegalMoves({ ...state, turn: forPlayer, pendingRemoval: null }).length;
  const mobilityTheirs = getLegalMoves({ ...state, turn: opponent, pendingRemoval: null }).length;
  const mobilityDiff = mobilityMine - mobilityTheirs;

  const pieceWeight = phase === 'placement' ? 5 : 15;
  const mobilityWeight = phase === 'placement' ? 2 : 4;
  const threatWeight = phase === 'placement' ? 8 : 6;

  return pieceDiff * pieceWeight + mobilityDiff * mobilityWeight + openThreatDiff * threatWeight;
}
