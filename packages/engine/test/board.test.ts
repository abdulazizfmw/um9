import { describe, expect, it } from 'vitest';
import { ADJACENCY, MILLS, MILLS_BY_POINT } from '../src/board.js';

describe('board topology', () => {
  it('has 24 points with symmetric adjacency', () => {
    expect(Object.keys(ADJACENCY)).toHaveLength(24);
    for (const [pointStr, neighbors] of Object.entries(ADJACENCY)) {
      const point = Number(pointStr);
      for (const neighbor of neighbors) {
        expect(ADJACENCY[neighbor]).toContain(point);
      }
    }
  });

  it('has no diagonal adjacencies (e.g. 0 is not adjacent to 3 or 4)', () => {
    expect(ADJACENCY[0]).not.toContain(3);
    expect(ADJACENCY[0]).not.toContain(4);
    expect(ADJACENCY[7]).not.toContain(16);
  });

  it('matches the expected degree of each point', () => {
    // corners of the outer/middle/inner squares: degree 2
    const degreeTwo = [0, 2, 3, 5, 6, 8, 15, 17, 18, 20, 21, 23];
    // T-junctions where a connector line meets the outer/inner square: degree 3
    const degreeThree = [1, 7, 9, 11, 12, 14, 16, 22];
    // cross points where a connector line meets the middle square: degree 4
    const degreeFour = [4, 10, 13, 19];

    for (const p of degreeTwo) expect(ADJACENCY[p]).toHaveLength(2);
    for (const p of degreeThree) expect(ADJACENCY[p]).toHaveLength(3);
    for (const p of degreeFour) expect(ADJACENCY[p]).toHaveLength(4);
  });

  it('has exactly 16 mill lines', () => {
    expect(MILLS).toHaveLength(16);
  });

  it('has no diagonal mill lines', () => {
    for (const mill of MILLS) {
      // every mill must be a run of collinear adjacent points, verified via ADJACENCY chaining
      const [a, b, c] = mill;
      expect(ADJACENCY[a]).toContain(b);
      expect(ADJACENCY[b]).toContain(c);
    }
  });

  it('places every point in exactly 2 mills', () => {
    for (let p = 0; p < 24; p++) {
      expect(MILLS_BY_POINT[p]).toHaveLength(2);
    }
  });
});
