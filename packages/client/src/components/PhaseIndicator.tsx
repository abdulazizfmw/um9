import type { Phase } from '@maltakh/engine';

interface PhaseIndicatorProps {
  phase: Phase;
  totalPlaced: number;
}

const LABELS: Record<Phase, string> = {
  placement: 'مرحلة الوضع',
  movement: 'مرحلة التحريك',
  flying: '✈ مرحلة الطيران',
};

const PIECES_PER_PLAYER = 9;

export default function PhaseIndicator({ phase, totalPlaced }: PhaseIndicatorProps) {
  // Placement strictly alternates white-first, so this derives each side's
  // remaining reserve (still in hand, not yet placed) from the shared counter.
  const whiteRemaining = Math.max(0, PIECES_PER_PLAYER - Math.ceil(totalPlaced / 2));
  const blackRemaining = Math.max(0, PIECES_PER_PLAYER - Math.floor(totalPlaced / 2));

  return (
    <span className="phase-badge">
      {LABELS[phase]}
      {' · '}
      <span className="swatch player-white" style={{ width: '0.75rem', height: '0.75rem' }} /> {whiteRemaining}
      {'  '}
      <span className="swatch player-black" style={{ width: '0.75rem', height: '0.75rem' }} /> {blackRemaining}
    </span>
  );
}
