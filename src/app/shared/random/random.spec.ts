import { TestBed } from '@angular/core/testing';
import { sequenceRandom } from '../../../testing/sequence-random';
import { RANDOM, drawRandom, shuffle } from './random';

describe('drawRandom', () => {
  it('should take the item chosen by the random source and leave the rest in order', () => {
    const { item, rest } = drawRandom(['a', 'b', 'c', 'd'], sequenceRandom(0.5));

    expect(item).toBe('c');
    expect(rest).toEqual(['a', 'b', 'd']);
  });

  it('should never pick past the end of the pool', () => {
    expect(drawRandom(['a', 'b'], sequenceRandom(0.999999)).item).toBe('b');
  });

  it('should not modify the original pool', () => {
    const pool = ['a', 'b', 'c'];
    drawRandom(pool, sequenceRandom(0));

    expect(pool).toEqual(['a', 'b', 'c']);
  });

  it('should reject an empty pool', () => {
    expect(() => drawRandom([], sequenceRandom(0))).toThrow();
  });
});

describe('shuffle', () => {
  it('should keep every item exactly once', () => {
    const shuffled = shuffle([1, 2, 3, 4, 5], sequenceRandom(0.3, 0.8, 0.1, 0.6));

    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('should be reproducible for the same random sequence', () => {
    const items = ['Ana', 'Beto', 'Cami', 'Diego'];

    expect(shuffle(items, sequenceRandom(0.2, 0.7, 0.4))).toEqual(
      shuffle(items, sequenceRandom(0.2, 0.7, 0.4)),
    );
  });

  it('should use one random value per position except the first (Fisher-Yates)', () => {
    const random = vi.fn(() => 0);
    shuffle([1, 2, 3, 4], random);

    expect(random).toHaveBeenCalledTimes(3);
  });
});

describe('RANDOM', () => {
  it('should read Math.random on every call by default', () => {
    const random = TestBed.inject(RANDOM);
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.25);

    try {
      expect(random()).toBe(0.25);
    } finally {
      spy.mockRestore();
    }
  });
});
