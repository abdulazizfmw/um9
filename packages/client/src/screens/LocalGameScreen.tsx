import Board from '../components/Board.js';
import PhaseIndicator from '../components/PhaseIndicator.js';
import TurnIndicator from '../components/TurnIndicator.js';
import { useLocalGame } from '../hooks/useLocalGame.js';
import { PLAYER_LABEL, REASON_LABEL } from '../lib/labels.js';

interface LocalGameScreenProps {
  onBack: () => void;
}

export default function LocalGameScreen({ onBack }: LocalGameScreenProps) {
  const { state, phase, selected, legalTargets, removableTargets, handlePointClick, reset } = useLocalGame();

  return (
    <>
      <button className="back-link" onClick={onBack}>
        → رجوع للرئيسية
      </button>

      <div className="hud">
        <TurnIndicator turn={state.turn} />
        <PhaseIndicator phase={phase} totalPlaced={state.totalPlaced} />
      </div>

      <div className="status-slot">
        {state.pendingRemoval && !state.winner && (
          <div className="status-banner warn">اختر قطعة من خصمك عشان تسحبها 🎯</div>
        )}
      </div>

      <div className="board-wrap">
        <Board
          board={state.board}
          selected={selected}
          legalTargets={legalTargets}
          removableTargets={removableTargets}
          onPointClick={handlePointClick}
          disabled={Boolean(state.winner) || state.isDraw}
        />
      </div>

      {state.winner && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="overlay-title">🏆 فاز {PLAYER_LABEL[state.winner]}!</div>
            <div>{state.winReason ? REASON_LABEL[state.winReason] : ''}</div>
            <button className="button-primary" onClick={reset}>
              لعبة جديدة
            </button>
          </div>
        </div>
      )}

      {state.isDraw && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="overlay-title">🤝 تعادل</div>
            <div>50 نقلة مرّت بدون أي ملطاخ</div>
            <button className="button-primary" onClick={reset}>
              لعبة جديدة
            </button>
          </div>
        </div>
      )}

      {!state.winner && !state.isDraw && (
        <button className="button-secondary" onClick={reset}>
          إعادة البدء
        </button>
      )}
    </>
  );
}
