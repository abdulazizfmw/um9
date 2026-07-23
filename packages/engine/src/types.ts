export type Player = 'white' | 'black';
export type Cell = Player | null;
export type Phase = 'placement' | 'movement' | 'flying';
export type WinReason = 'reduced' | 'blocked';

export interface GameState {
  board: Cell[];
  turn: Player;
  totalPlaced: number;
  pendingRemoval: Player | null;
  winner: Player | null;
  winReason: WinReason | null;
  /** Plies (placements + slides, not removals) since the last mill capture. */
  movesSinceCapture: number;
  /** True once no mill has been formed for DRAW_NO_PROGRESS_LIMIT plies in a row. */
  isDraw: boolean;
}

export type Move =
  | { type: 'place'; point: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'remove'; point: number };
