import { getBestMove, type Difficulty } from '@maltakh/ai';
import type { GameState, Move } from '@maltakh/engine';

export interface AiWorkerRequest {
  state: GameState;
  difficulty: Difficulty;
}

export interface AiWorkerResponse {
  move: Move | null;
}

self.onmessage = (event: MessageEvent<AiWorkerRequest>) => {
  const { state, difficulty } = event.data;
  const move = getBestMove(state, difficulty);
  const response: AiWorkerResponse = { move };
  (self as unknown as Worker).postMessage(response);
};
