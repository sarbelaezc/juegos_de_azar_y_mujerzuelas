import { sequenceRandom } from '../../../testing/sequence-random';
import {
  dealRound,
  defaultPlayerName,
  describeOutcome,
  impostorCountFor,
  invalidNameIndexes,
  nextReviewIndex,
  parseSavedNames,
  votingOutcome,
} from './impostor-rules';

const players = [
  { id: 1, name: 'Ana' },
  { id: 2, name: 'Beto' },
  { id: 3, name: 'Cami' },
];
const bank = [
  { word: 'Playa', category: 'Lugares', hints: ['Arena', 'Olas'] },
  { word: 'Tren', category: 'Transporte', hints: ['Rieles', 'Vagones'] },
];

describe('impostorCountFor', () => {
  it('should use one impostor up to six players and two from seven', () => {
    expect([3, 6, 7, 12].map(impostorCountFor)).toEqual([1, 1, 2, 2]);
  });
});

describe('invalidNameIndexes', () => {
  it('should flag empty names and names repeated ignoring case and spaces', () => {
    expect([...invalidNameIndexes(['Ana', ' ana ', '', 'Beto'])].sort()).toEqual([0, 1, 2]);
  });
});

describe('dealRound', () => {
  it('should pick impostors, the secret word and a different hint for each impostor', () => {
    const sevenPlayers = Array.from({ length: 7 }, (_, index) => ({ id: index + 1, name: `P${index}` }));
    const round = dealRound(sevenPlayers, [0, 1], bank, sequenceRandom(0));

    expect(round.impostorIds).toHaveLength(2);
    expect(round.secretWord.word).toBe('Playa');
    expect(new Set(Object.values(round.secretWord.hints))).toEqual(new Set(['Arena', 'Olas']));
    expect(Object.keys(round.secretWord.hints).map(Number).sort()).toEqual(
      [...round.impostorIds].sort(),
    );
  });

  it('should not repeat a word until the pool is exhausted, then refill it', () => {
    const first = dealRound(players, [], bank, sequenceRandom(0));
    const second = dealRound(players, first.remainingWordIndexes, bank, sequenceRandom(0));
    const third = dealRound(players, second.remainingWordIndexes, bank, sequenceRandom(0));

    expect([first, second].map((round) => round.secretWord.word).sort()).toEqual(['Playa', 'Tren']);
    expect(second.remainingWordIndexes).toEqual([]);
    expect(third.remainingWordIndexes).toHaveLength(1);
  });
});

describe('nextReviewIndex', () => {
  it('should return the first participant who has not reviewed their role', () => {
    expect(nextReviewIndex(players, new Set([1, 3]))).toBe(1);
    expect(nextReviewIndex(players, new Set([1, 2, 3]))).toBe(-1);
  });
});

describe('votingOutcome', () => {
  it('should report found, partial, tie or escaped from the vote leaders', () => {
    expect(votingOutcome({ 1: 2, 2: 1 }, [1, 2, 3], [1])).toBe('found');
    expect(votingOutcome({ 1: 2 }, [1, 2, 3], [1, 2])).toBe('partial');
    expect(votingOutcome({ 1: 1, 2: 1 }, [1, 2, 3], [1])).toBe('tie');
    expect(votingOutcome({ 2: 2 }, [1, 2, 3], [1])).toBe('escaped');
  });
});

describe('describeOutcome', () => {
  it('should use singular or plural wording', () => {
    expect(describeOutcome('found', false).title).toBe('¡Encontraron al impostor!');
    expect(describeOutcome('escaped', true).title).toBe('Los impostores escaparon');
  });
});

describe('parseSavedNames', () => {
  it('should accept a valid saved list and reject anything else', () => {
    expect(parseSavedNames(['Ana', ' Beto ', 'Cami'])).toEqual(['Ana', 'Beto', 'Cami']);
    expect(parseSavedNames(['Ana', ' ana ', 'Beto'])).toBeNull();
    expect(parseSavedNames(['Ana', 'Beto'])).toBeNull();
    expect(parseSavedNames('Ana')).toBeNull();
    expect(parseSavedNames(null)).toBeNull();
  });
});

describe('defaultPlayerName', () => {
  it('should number the new participant after the current ones', () => {
    expect(defaultPlayerName(players)).toBe('Jugador 4');
  });

  it('should skip numbers already used, ignoring case and spaces', () => {
    const withDefaults = [
      { id: 1, name: 'Beto' },
      { id: 2, name: 'Cami' },
      { id: 3, name: ' jugador 4 ' },
    ];

    expect(defaultPlayerName(withDefaults)).toBe('Jugador 5');
  });
});
