import { DIFFICULTIES, difficultyLabel, isDifficulty, wordsFor } from './charadas-rules';
import { CHARADES_WORDS } from './charadas-words';

describe('Charadas rules', () => {
  it('should offer the three difficulties in order with their labels', () => {
    expect(DIFFICULTIES.map(({ value }) => value)).toEqual(['facil', 'intermedio', 'dificil']);
    expect(difficultyLabel('intermedio')).toBe('Intermedio');
  });

  it('should only accept known difficulties', () => {
    expect(isDifficulty('dificil')).toBe(true);
    expect(isDifficulty('imposible')).toBe(false);
  });

  it('should give a fresh copy of the word bank for a difficulty', () => {
    const words = wordsFor('facil');
    words.pop();

    expect(wordsFor('facil')).toEqual([...CHARADES_WORDS.facil]);
  });
});
