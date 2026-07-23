import type { Player, WinReason } from '@maltakh/engine';

export const PLAYER_LABEL: Record<Player, string> = { white: 'عبست تمر', black: 'حجر' };

export const REASON_LABEL: Record<WinReason, string> = {
  reduced: 'خصمه ما بقى عنده إلا قطعتين',
  blocked: 'خصمه ما عنده أي نقلة قانونية',
};
