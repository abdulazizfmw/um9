import {
  getLegalPlacements,
  getLegalSlides,
  getPhase,
  getRemovablePieces,
  type GameState,
  type Move,
  type Player,
} from '@maltakh/engine';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearRoomSession, getSocket, loadRoomSession, saveRoomSession } from '../lib/socket.js';

export type OnlineStatus =
  | 'idle'
  | 'connecting'
  | 'waiting-for-opponent'
  | 'playing'
  | 'opponent-disconnected'
  | 'room-closed'
  | 'error';

export function useOnlineGame() {
  const [status, setStatus] = useState<OnlineStatus>('idle');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [color, setColor] = useState<Player | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const socket = useMemo(() => getSocket(), []);
  const roomCodeRef = useRef<string | null>(null);
  const colorRef = useRef<Player | null>(null);
  const hasConnectedOnceRef = useRef(false);

  useEffect(() => {
    function onRoomJoined(payload: { code: string; color: Player; engineState: GameState; isRejoin: boolean }) {
      setRoomCode(payload.code);
      roomCodeRef.current = payload.code;
      setColor(payload.color);
      colorRef.current = payload.color;
      setState(payload.engineState);
      setStatus(payload.isRejoin ? 'playing' : 'waiting-for-opponent');
      saveRoomSession({ code: payload.code, color: payload.color });
    }
    function onJoinError(payload: { reason: string }) {
      setStatus('error');
      setErrorMessage(payload.reason);
    }
    function onPlayerJoined() {
      // handled by the follow-up 'game-start' broadcast
    }
    function onGameStart(payload: { engineState: GameState }) {
      setState(payload.engineState);
      setStatus('playing');
    }
    function onStateUpdate(payload: { engineState: GameState }) {
      setState(payload.engineState);
    }
    function onActionError(payload: { reason: string }) {
      setActionError(payload.reason);
      setTimeout(() => setActionError(null), 2500);
    }
    function onOpponentDisconnected() {
      setStatus('opponent-disconnected');
    }
    function onOpponentReconnected() {
      setStatus('playing');
    }
    function onRoomClosed(payload: { reason: string }) {
      roomCodeRef.current = null;
      colorRef.current = null;
      setStatus('room-closed');
      setErrorMessage(payload.reason);
      clearRoomSession();
    }

    function handleConnect() {
      // The very first 'connect' also fires on initial mount — that case is a
      // fresh tab, so only auto-rejoin if a room was saved from an earlier
      // visit (e.g. a page refresh mid-game). Every OTHER 'connect' after this
      // one is a genuine reconnect following a dropped transport, and must
      // always re-announce our seat — roomCodeRef stays set across a drop, so
      // it can't be used to detect "already reconnected".
      if (!hasConnectedOnceRef.current) {
        hasConnectedOnceRef.current = true;
        const saved = loadRoomSession();
        if (saved && !roomCodeRef.current) {
          setStatus('connecting');
          socket.emit('join-room', { code: saved.code, rejoinAs: saved.color });
        }
        return;
      }
      if (roomCodeRef.current && colorRef.current) {
        socket.emit('join-room', { code: roomCodeRef.current, rejoinAs: colorRef.current });
      }
    }

    socket.on('connect', handleConnect);
    socket.on('room-joined', onRoomJoined);
    socket.on('join-error', onJoinError);
    socket.on('player-joined', onPlayerJoined);
    socket.on('game-start', onGameStart);
    socket.on('state-update', onStateUpdate);
    socket.on('action-error', onActionError);
    socket.on('opponent-disconnected', onOpponentDisconnected);
    socket.on('opponent-reconnected', onOpponentReconnected);
    socket.on('room-closed', onRoomClosed);

    if (socket.connected) handleConnect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('room-joined', onRoomJoined);
      socket.off('join-error', onJoinError);
      socket.off('player-joined', onPlayerJoined);
      socket.off('game-start', onGameStart);
      socket.off('state-update', onStateUpdate);
      socket.off('action-error', onActionError);
      socket.off('opponent-disconnected', onOpponentDisconnected);
      socket.off('opponent-reconnected', onOpponentReconnected);
      socket.off('room-closed', onRoomClosed);
    };
  }, [socket]);

  const createRoom = useCallback(() => {
    setStatus('connecting');
    socket.emit('create-room');
  }, [socket]);

  const joinRoom = useCallback(
    (code: string) => {
      setStatus('connecting');
      socket.emit('join-room', { code: code.toUpperCase() });
    },
    [socket],
  );

  const leaveRoom = useCallback(() => {
    if (roomCodeRef.current) socket.emit('leave-room', { code: roomCodeRef.current });
    roomCodeRef.current = null;
    colorRef.current = null;
    clearRoomSession();
    setStatus('idle');
    setRoomCode(null);
    setColor(null);
    setState(null);
    setSelected(null);
  }, [socket]);

  const isMyTurn = Boolean(
    state && color && !state.winner && !state.isDraw && (state.pendingRemoval ? state.pendingRemoval === color : state.turn === color),
  );

  const phase = state && color ? getPhase(state, color) : 'placement';

  const legalTargets = useMemo(() => {
    if (!state || !isMyTurn || state.pendingRemoval) return [];
    if (phase === 'placement') return getLegalPlacements(state);
    if (selected === null) return [];
    return getLegalSlides(state)
      .filter((m) => m.from === selected)
      .map((m) => m.to);
  }, [state, phase, selected, isMyTurn]);

  const removableTargets = useMemo(() => {
    if (!state || !state.pendingRemoval || state.pendingRemoval !== color) return [];
    return getRemovablePieces(state);
  }, [state, color]);

  const ownSelectablePoints = useMemo(() => {
    if (!state || !isMyTurn || phase === 'placement' || state.pendingRemoval) return new Set<number>();
    const set = new Set<number>();
    for (const move of getLegalSlides(state)) set.add(move.from);
    return set;
  }, [state, phase, isMyTurn]);

  const sendMove = useCallback(
    (move: Move) => {
      if (roomCodeRef.current) socket.emit('make-move', { code: roomCodeRef.current, move });
    },
    [socket],
  );

  const handlePointClick = useCallback(
    (point: number) => {
      if (!state || !isMyTurn) return;

      if (state.pendingRemoval) {
        if (removableTargets.includes(point)) sendMove({ type: 'remove', point });
        return;
      }

      if (phase === 'placement') {
        if (state.board[point] === null) sendMove({ type: 'place', point });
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
        sendMove({ type: 'move', from: selected, to: point });
        setSelected(null);
      }
    },
    [state, isMyTurn, phase, selected, legalTargets, removableTargets, ownSelectablePoints, sendMove],
  );

  return {
    status,
    roomCode,
    color,
    state,
    errorMessage,
    actionError,
    selected,
    phase,
    legalTargets,
    removableTargets,
    isMyTurn,
    createRoom,
    joinRoom,
    leaveRoom,
    handlePointClick,
  };
}
