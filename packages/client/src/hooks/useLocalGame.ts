import {
  applyMove,
  createInitialState,
  getLegalPlacements,
  getLegalSlides,
  getPhase,
  getRemovablePieces,
  type GameState,
} from '@maltakh/engine';
import { useCallback, useMemo, useState } from 'react';

export function useLocalGame() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [selected, setSelected] = useState<number | null>(null);

  const phase = getPhase(state, state.turn);

  const legalTargets = useMemo(() => {
    if (state.winner || state.isDraw || state.pendingRemoval) return [];
    if (phase === 'placement') return getLegalPlacements(state);
    if (selected === null) return [];
    return getLegalSlides(state)
      .filter((m) => m.from === selected)
      .map((m) => m.to);
  }, [state, phase, selected]);

  const removableTargets = useMemo(() => {
    if (!state.pendingRemoval) return [];
    return getRemovablePieces(state);
  }, [state]);

  const ownSelectablePoints = useMemo(() => {
    if (phase === 'placement' || state.pendingRemoval || state.winner || state.isDraw) return new Set<number>();
    const set = new Set<number>();
    for (const move of getLegalSlides(state)) set.add(move.from);
    return set;
  }, [state, phase]);

  const handlePointClick = useCallback(
    (point: number) => {
      if (state.winner || state.isDraw) return;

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

      // movement / flying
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
    [state, phase, selected, legalTargets, removableTargets, ownSelectablePoints],
  );

  const reset = useCallback(() => {
    setState(createInitialState());
    setSelected(null);
  }, []);

  return { state, phase, selected, legalTargets, removableTargets, handlePointClick, reset };
}
