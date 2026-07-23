import type { Player } from '@maltakh/engine';
import { PLAYER_LABEL } from '../lib/labels.js';

interface TurnIndicatorProps {
  turn: Player;
  label?: string;
}

export default function TurnIndicator({ turn, label }: TurnIndicatorProps) {
  return (
    <div className="turn-indicator">
      <span className={`swatch player-${turn}`} />
      <span>{label ?? `دور ${PLAYER_LABEL[turn]}`}</span>
    </div>
  );
}
