/**
 * Board layout (points 0-23), classic three-nested-squares + 4 midpoint connectors:
 *
 * 0-----------1-----------2
 * |           |           |
 * |   3-------4-------5   |
 * |   |       |       |   |
 * |   |   6---7---8   |   |
 * |   |   |       |   |   |
 * 9---10--11      12--13--14
 * |   |   |       |   |   |
 * |   |   15--16--17  |   |
 * |   |       |       |   |
 * |   18------19------20  |
 * |           |           |
 * 21----------22----------23
 */

export const POINTS: { id: number; x: number; y: number }[] = [
  { id: 0, x: 0, y: 0 }, { id: 1, x: 3, y: 0 }, { id: 2, x: 6, y: 0 },
  { id: 3, x: 1, y: 1 }, { id: 4, x: 3, y: 1 }, { id: 5, x: 5, y: 1 },
  { id: 6, x: 2, y: 2 }, { id: 7, x: 3, y: 2 }, { id: 8, x: 4, y: 2 },
  { id: 9, x: 0, y: 3 }, { id: 10, x: 1, y: 3 }, { id: 11, x: 2, y: 3 },
  { id: 12, x: 4, y: 3 }, { id: 13, x: 5, y: 3 }, { id: 14, x: 6, y: 3 },
  { id: 15, x: 2, y: 4 }, { id: 16, x: 3, y: 4 }, { id: 17, x: 4, y: 4 },
  { id: 18, x: 1, y: 5 }, { id: 19, x: 3, y: 5 }, { id: 20, x: 5, y: 5 },
  { id: 21, x: 0, y: 6 }, { id: 22, x: 3, y: 6 }, { id: 23, x: 6, y: 6 },
];

export const ADJACENCY: Readonly<Record<number, number[]>> = {
  0: [1, 9], 1: [0, 2, 4], 2: [1, 14],
  3: [4, 10], 4: [1, 3, 5, 7], 5: [4, 13],
  6: [7, 11], 7: [4, 6, 8], 8: [7, 12],
  9: [0, 10, 21], 10: [3, 9, 11, 18], 11: [6, 10, 15],
  12: [8, 13, 17], 13: [5, 12, 14, 20], 14: [2, 13, 23],
  15: [11, 16], 16: [15, 17, 19], 17: [12, 16],
  18: [10, 19], 19: [16, 18, 20, 22], 20: [13, 19],
  21: [9, 22], 22: [19, 21, 23], 23: [14, 22],
};

export const MILLS: readonly (readonly [number, number, number])[] = [
  // "horizontal" — square-side + connector rows
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [9, 10, 11], [12, 13, 14],
  [15, 16, 17], [18, 19, 20], [21, 22, 23],
  // "vertical" — square-side + connector columns
  [0, 9, 21], [3, 10, 18], [6, 11, 15],
  [1, 4, 7], [16, 19, 22],
  [8, 12, 17], [5, 13, 20], [2, 14, 23],
];

function buildMillsByPoint(): Readonly<Record<number, readonly (readonly [number, number, number])[]>> {
  const map: Record<number, (readonly [number, number, number])[]> = {};
  for (let i = 0; i < 24; i++) map[i] = [];
  for (const mill of MILLS) {
    for (const p of mill) map[p].push(mill);
  }
  return map;
}

export const MILLS_BY_POINT = buildMillsByPoint();

export const BOARD_SIZE = 24;
