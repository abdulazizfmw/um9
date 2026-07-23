import { useState } from 'react';
import Board from '../components/Board.js';
import PhaseIndicator from '../components/PhaseIndicator.js';
import TurnIndicator from '../components/TurnIndicator.js';
import { useOnlineGame } from '../hooks/useOnlineGame.js';
import { PLAYER_LABEL, REASON_LABEL } from '../lib/labels.js';

interface OnlineScreenProps {
  onBack: () => void;
}

export default function OnlineScreen({ onBack }: OnlineScreenProps) {
  const game = useOnlineGame();
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!game.roomCode) return;
    navigator.clipboard?.writeText(game.roomCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const inLobby = game.status === 'idle' || game.status === 'connecting' || game.status === 'error' || game.status === 'room-closed';

  if (inLobby) {
    return (
      <>
        <button className="back-link" onClick={onBack}>
          → رجوع للرئيسية
        </button>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem', alignItems: 'center' }}>
          {game.status === 'connecting' && <div className="spinner" />}

          {(game.status === 'error' || game.status === 'room-closed') && game.errorMessage && (
            <div className="error-text">{game.errorMessage}</div>
          )}

          <button className="button-primary" onClick={game.createRoom} disabled={game.status === 'connecting'}>
            أنشئ غرفة جديدة
          </button>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'center' }}>
            <div className="field-label">أو انضم بكود غرفة</div>
            <input
              className="room-code-input"
              value={joinCodeInput}
              maxLength={4}
              placeholder="ABCD"
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            />
            <button
              className="button-secondary"
              disabled={joinCodeInput.length !== 4 || game.status === 'connecting'}
              onClick={() => game.joinRoom(joinCodeInput)}
            >
              انضم
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <button
        className="back-link"
        onClick={() => {
          game.leaveRoom();
          onBack();
        }}
      >
        → غادر ورجوع للرئيسية
      </button>

      {game.status === 'waiting-for-opponent' && game.roomCode && (
        <div className="overlay-card" style={{ boxShadow: 'none' }}>
          <div className="field-label">شارك هذا الكود مع صديقك</div>
          <div className="room-code">{game.roomCode}</div>
          <button className="button-secondary" onClick={handleCopyCode}>
            {copied ? 'تم النسخ ✓' : 'انسخ الكود'}
          </button>
          <div className="spinner" />
          <div className="field-label">بانتظار اللاعب الثاني...</div>
        </div>
      )}

      {game.state && game.status !== 'waiting-for-opponent' && (
        <>
          <div className="hud">
            <TurnIndicator turn={game.state.turn} label={game.isMyTurn ? 'دورك' : 'دور خصمك'} />
            <PhaseIndicator phase={game.phase} totalPlaced={game.state.totalPlaced} />
          </div>

          <div className="status-slot">
            {game.status === 'opponent-disconnected' && (
              <div className="status-banner warn">⚠ الخصم فصل الاتصال، بانتظار رجوعه...</div>
            )}

            {game.actionError && <div className="status-banner warn">{game.actionError}</div>}

            {game.state.pendingRemoval && game.state.pendingRemoval === game.color && !game.state.winner && (
              <div className="status-banner warn">اختر قطعة من خصمك عشان تسحبها 🎯</div>
            )}
          </div>

          <div className="board-wrap">
            <Board
              board={game.state.board}
              selected={game.selected}
              legalTargets={game.legalTargets}
              removableTargets={game.removableTargets}
              onPointClick={game.handlePointClick}
              disabled={!game.isMyTurn || Boolean(game.state.winner) || game.state.isDraw}
            />
          </div>

          {game.state.winner && (
            <div className="overlay">
              <div className="overlay-card">
                <div className="overlay-title">
                  {game.state.winner === game.color ? '🏆 فزت!' : `🏆 فاز ${PLAYER_LABEL[game.state.winner]}`}
                </div>
                <div>{game.state.winReason ? REASON_LABEL[game.state.winReason] : ''}</div>
                <button
                  className="button-primary"
                  onClick={() => {
                    game.leaveRoom();
                    onBack();
                  }}
                >
                  رجوع للرئيسية
                </button>
              </div>
            </div>
          )}

          {game.state.isDraw && (
            <div className="overlay">
              <div className="overlay-card">
                <div className="overlay-title">🤝 تعادل</div>
                <div>50 نقلة مرّت بدون أي ملطاخ</div>
                <button
                  className="button-primary"
                  onClick={() => {
                    game.leaveRoom();
                    onBack();
                  }}
                >
                  رجوع للرئيسية
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
