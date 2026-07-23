import type { Player } from '@maltakh/engine';

// Deterministic pseudo-random angle/scale per point so pieces don't all look
// like identical stamped copies of each other, without changing on re-render.
function hashAngle(seed: number, spread: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  const frac = x - Math.floor(x);
  return (frac - 0.5) * 2 * spread;
}

interface PieceProps {
  occupant: Player;
  cx: number;
  cy: number;
  pointId: number;
  selected?: boolean;
}

// A lumpy, rounded pebble outline (path is centered on the origin).
const STONE_PATH =
  'M -15,-2 C -17,-11 -9,-17 1,-16 C 11,-15 18,-8 16,2 C 14,12 4,18 -6,16 C -15,14 -17,7 -15,-2 Z';

// An elongated date-pit / seed outline, pointed at both ends (centered on the origin).
const PIT_PATH =
  'M 0,-18 C 7,-15 8,-4 7,4 C 6,12 3,17 0,18 C -3,17 -6,12 -7,4 C -8,-4 -7,-15 0,-18 Z';

export default function Piece({ occupant, cx, cy, pointId, selected }: PieceProps) {
  const rotation = occupant === 'white' ? hashAngle(pointId + 1, 25) : hashAngle(pointId + 100, 180);
  const scale = 1 + hashAngle(pointId + 50, 0.08);

  return (
    <g pointerEvents="none">
      {selected && <circle cx={cx} cy={cy} r={23} fill="none" stroke="var(--highlight)" strokeWidth={3} />}
      <g transform={`translate(${cx} ${cy}) rotate(${rotation}) scale(${scale})`}>
        {occupant === 'black' ? (
          <path d={STONE_PATH} fill="url(#stoneGradient)" stroke="#33383d" strokeWidth={1.5} strokeLinejoin="round" />
        ) : (
          <>
            <path d={PIT_PATH} fill="url(#pitGradient)" stroke="#4a2c0e" strokeWidth={1.5} strokeLinejoin="round" />
            <path d="M 0,-12 C 2,-4 2,4 0,12" fill="none" stroke="#e9c88a" strokeWidth={1.2} opacity={0.65} />
          </>
        )}
      </g>
    </g>
  );
}
