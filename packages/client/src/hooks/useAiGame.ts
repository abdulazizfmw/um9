import {
  applyMove,
  createInitialState,
  getLegalPlacements,
  getLegalSlides,
  getPhase,
  getRemovablePieces,
  other,
  type GameState,
  type Player,
} from '@maltakh/engine';
import type { Difficulty } from '@maltakh/ai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AiWorkerRequest, AiWorkerResponse } from '../workers/aiWorker.js';

const THINK_DELAY_MS = 150;

function isTurnOf(state: GameState, player: Player): boolean {
  if (state.winner || state.isDraw) return false;
  return state.pendingRemoval ? state.pendingRemoval === player : state.turn === player;
}

export function useAiGame(difficulty: Difficulty, humanColor: Player) {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [selected, setSelected] = useState<number | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);

  const aiColor = other(humanColor);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/aiWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  useEffect(() => {
    if (!isTurnOf(state, aiColor)) return;
    const worker = workerRef.current;
    if (!worker) return;

    const myId = ++requestIdRef.current;
    setIsThinking(true);

    const timer = setTimeout(() => {
      const handleMessage = (event: MessageEvent<AiWorkerResponse>) => {
        worker.removeEventListener('message', handleMessage);
        if (requestIdRef.current !== myId) return; // superseded by a newer request
        setIsThinking(false);
        const { move } = event.data;
        if (!move) return;
        setState((s) => {
          try {
            return applyMove(s, move);
          } catch {
            return s;
          }
        });
      };
      worker.addEventListener('message', handleMessage);
      const request: AiWorkerRequest = { state, difficulty };
      worker.postMessage(request);
    }, THINK_DELAY_MS);

    return () => clearTimeout(timer);
  }, [state, difficulty, aiColor]);

  const phase = getPhase(state, state.turn);
  const isHumanTurn = isTurnOf(state, humanColor);

  const legalTargets = useMemo(() => {
    if (!isHumanTurn || state.pendingRemoval) return [];
    if (phase === 'placement') return getLegalPlacements(state);
    if (selected === null) return [];
    return getLegalSlides(state)
      .filter((m) => m.from === selected)
      .map((m) => m.to);
  }, [state, phase, selected, isHumanTurn]);

  const removableTargets = useMemo(() => {
    if (!state.pendingRemoval || state.pendingRemoval !== humanColor) return [];
    return getRemovablePieces(state);
  }, [state, humanColor]);

  const ownSelectablePoints = useMemo(() => {
    if (!isHumanTurn || phase === 'placement' || state.pendingRemoval) return new Set<number>();
    const set = new Set<number>();
    for (const move of getLegalSlides(state)) set.add(move.from);
    return set;
  }, [state, phase, isHumanTurn]);

  const handlePointClick = useCallback(
    (point: number) => {
      if (!isHumanTurn) return;

      if (state.pendingRemoval) {
        if (removableTargets.includes(point)) {
          setState((s) => applyMove(s, { type: 'remove', point }));
        }
        return;
      }

      if (phase === 'placement') {
        if (state.board[point] === null) {
          setState((s) => applyMove(s, { type: 'place', point }));
        }
        return;
      }

      if (selected === null) {
        if (ownSelectablePoints.has(point)) setSelected(point);
        return;
      }

      if (point === selected) {
        setSelected(null);
        return;
      }

      if (ownSelectablePoints.has(point)) {
        setSelected(point);
        return;
      }

      if (legalTargets.includes(point)) {
        setState((s) => applyMove(s, { type: 'move', from: selected, to: point }));
        setSelected(null);
      }
    },
    [state, phase, selected, legalTargets, removableTargets, ownSelectablePoints, isHumanTurn],
  );

  const reset = useCallback(() => {
    setState(createInitialState());
    setSelected(null);
  }, []);

  return {
    state,
    phase,
    selected,
    legalTargets,
    removableTargets,
    isThinking,
    isHumanTurn,
    aiColor,
    handlePointClick,
    reset,
  };
}
