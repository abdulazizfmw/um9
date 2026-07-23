import type { Difficulty } from '@maltakh/ai';
import type { Player } from '@maltakh/engine';
import { useState } from 'react';
import Board from '../components/Board.js';
import PhaseIndicator from '../components/PhaseIndicator.js';
import TurnIndicator from '../components/TurnIndicator.js';
import { useAiGame } from '../hooks/useAiGame.js';
import { PLAYER_LABEL, REASON_LABEL } from '../lib/labels.js';

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

interface VsAiScreenProps {
  onBack: () => void;
}

function SetupCard({ onStart }: { onStart: (difficulty: Difficulty, humanColor: Player) => void }) {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [humanColor, setHumanColor] = useState<Player>('white');

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', alignItems: 'center' }}>
      <div>
        <div className="field-label">مستوى الصعوبة</div>
        <div className="difficulty-row">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              className={`difficulty-chip ${difficulty === d ? 'active' : ''}`}
              onClick={() => setDifficulty(d)}
            >
              {DIFFICULTY_LABEL[d]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="field-label">تلعب بأي لون؟</div>
        <div className="difficulty-row">
          <button
            className={`difficulty-chip ${humanColor === 'white' ? 'active' : ''}`}
            onClick={() => setHumanColor('white')}
          >
            {PLAYER_LABEL.white} (يبدأ أول)
          </button>
          <button
            className={`difficulty-chip ${humanColor === 'black' ? 'active' : ''}`}
            onClick={() => setHumanColor('black')}
          >
            {PLAYER_LABEL.black}
          </button>
        </div>
      </div>

      <button className="button-primary" onClick={() => onStart(difficulty, humanColor)}>
        ابدأ اللعب
      </button>
    </div>
  );
}

function AiGameBoard({
  difficulty,
  humanColor,
  onBack,
  onRestart,
}: {
  difficulty: Difficulty;
  humanColor: Player;
  onBack: () => void;
  onRestart: () => void;
}) {
  const { state, phase, selected, legalTargets, removableTargets, isThinking, isHumanTurn, handlePointClick, reset } =
    useAiGame(difficulty, humanColor);

  return (
    <>
      <button className="back-link" onClick={onBack}>
        → رجوع للرئيسية
      </button>

      <div className="hud">
        <TurnIndicator turn={state.turn} label={isHumanTurn ? 'دورك' : 'دور الكمبيوتر'} />
        <PhaseIndicator phase={phase} totalPlaced={state.totalPlaced} />
      </div>

      <div className="status-slot">
        {isThinking && !state.winner && !state.isDraw && (
          <div className="status-banner info">🤖 الكمبيوتر يفكر...</div>
        )}

        {state.pendingRemoval && isHumanTurn && !state.winner && (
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
          disabled={!isHumanTurn || Boolean(state.winner) || state.isDraw}
        />
      </div>

      {state.winner && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="overlay-title">
              {state.winner === humanColor ? '🏆 فزت!' : '🤖 فاز الكمبيوتر'}
            </div>
            <div>{state.winReason ? REASON_LABEL[state.winReason] : ''}</div>
            <button className="button-primary" onClick={onRestart}>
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
            <button className="button-primary" onClick={onRestart}>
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

export default function VsAiScreen({ onBack }: VsAiScreenProps) {
  const [config, setConfig] = useState<{ difficulty: Difficulty; humanColor: Player } | null>(null);

  if (!config) {
    return (
      <>
        <button className="back-link" onClick={onBack}>
          → رجوع للرئيسية
        </button>
        <SetupCard onStart={(difficulty, humanColor) => setConfig({ difficulty, humanColor })} />
      </>
    );
  }

  return (
    <AiGameBoard
      difficulty={config.difficulty}
      humanColor={config.humanColor}
      onBack={onBack}
      onRestart={() => setConfig(null)}
    />
  );
}
