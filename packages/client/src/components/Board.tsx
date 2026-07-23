import { ADJACENCY, POINTS } from '@maltakh/engine';
import type { Cell } from '@maltakh/engine';
import { useMemo } from 'react';
import Piece from './Piece.js';

const UNIT = 80;
const PAD = 40;
const SIZE = 6 * UNIT + PAD * 2;

function px(coord: number): number {
  return PAD + coord * UNIT;
}

function buildLineSegments(): { a: number; b: number }[] {
  const seen = new Set<string>();
  const lines: { a: number; b: number }[] = [];
  for (const [pointStr, neighbors] of Object.entries(ADJACENCY)) {
    const a = Number(pointStr);
    for (const b of neighbors) {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push({ a: Math.min(a, b), b: Math.max(a, b) });
    }
  }
  return lines;
}

const LINE_SEGMENTS = buildLineSegments();

interface BoardProps {
  board: Cell[];
  selected: number | null;
  legalTargets: number[];
  removableTargets: number[];
  onPointClick: (point: number) => void;
  disabled?: boolean;
}

export default function Board({ board, selected, legalTargets, removableTargets, onPointClick, disabled }: BoardProps) {
  const legalSet = useMemo(() => new Set(legalTargets), [legalTargets]);
  const removableSet = useMemo(() => new Set(removableTargets), [removableTargets]);

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" height="100%" role="img" aria-label="لوح لعبة ملطاخ">
      <defs>
        <radialGradient id="stoneGradient" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#c9cdd2" />
          <stop offset="55%" stopColor="#8b9098" />
          <stop offset="100%" stopColor="#565b62" />
        </radialGradient>
        <radialGradient id="pitGradient" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#dfae6c" />
          <stop offset="55%" stopColor="#a86b34" />
          <stop offset="100%" stopColor="#6b4423" />
        </radialGradient>
      </defs>

      {LINE_SEGMENTS.map(({ a, b }) => {
        const pa = POINTS[a];
        const pb = POINTS[b];
        return (
          <line
            key={`${a}-${b}`}
            x1={px(pa.x)}
            y1={px(pa.y)}
            x2={px(pb.x)}
            y2={px(pb.y)}
            stroke="var(--line)"
            strokeWidth={3}
          />
        );
      })}

      {POINTS.map((point) => {
        const occupant = board[point.id];
        const isSelected = selected === point.id;
        const isLegal = legalSet.has(point.id);
        const isRemovable = removableSet.has(point.id);
        const cx = px(point.x);
        const cy = px(point.y);

        return (
          <g key={point.id}>
            {/* larger invisible hit-target for easier tapping */}
            <circle
              data-point-id={point.id}
              cx={cx}
              cy={cy}
              r={26}
              fill="transparent"
              onClick={() => !disabled && onPointClick(point.id)}
              style={{ cursor: disabled ? 'default' : 'pointer' }}
            />

            {/* Everything below is purely decorative — pointer-events disabled so
                clicks always fall through to the hit-target circle above. */}

            {isLegal && !occupant && (
              <circle cx={cx} cy={cy} r={12} fill="var(--highlight)" opacity={0.55} pointerEvents="none" />
            )}

            {occupant && <Piece occupant={occupant} cx={cx} cy={cy} pointId={point.id} selected={isSelected} />}

            {isRemovable && (
              <circle
                cx={cx}
                cy={cy}
                r={24}
                fill="none"
                stroke="var(--removable)"
                strokeWidth={3.5}
                strokeDasharray="6 5"
                pointerEvents="none"
              />
            )}

            {!occupant && (
              <circle cx={cx} cy={cy} r={7} fill="var(--line)" pointerEvents="none" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
