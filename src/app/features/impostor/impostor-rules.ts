// Reglas de Impostor como funciones puras: no dependen de Angular, del DOM ni del almacenamiento,
// y el azar se recibe como parámetro. ImpostorGame las coordina con el estado de la partida.
import { RandomSource, drawRandom, shuffle } from '../../shared/random/random';

export interface Player {
  id: number;
  name: string;
}

export interface WordEntry {
  word: string;
  category: string;
  hints: readonly string[];
}

export interface SecretWord {
  word: string;
  category: string;
  /** Pista de cada impostor, por id de participante. */
  hints: Record<number, string>;
}

export interface Round {
  impostorIds: number[];
  secretWord: SecretWord;
  /** Palabras que aún no han salido; se rellena al agotarse. */
  remainingWordIndexes: number[];
}

export type VotingOutcome = 'found' | 'partial' | 'tie' | 'escaped';

export interface ResultSummary {
  title: string;
  description: string;
}

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
const TWO_IMPOSTOR_THRESHOLD = 7;

export function impostorCountFor(playerCount: number): number {
  return playerCount >= TWO_IMPOSTOR_THRESHOLD ? 2 : 1;
}

/** Compara nombres sin distinguir mayúsculas, tildes compuestas ni espacios extra. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('es');
}

export function hasDuplicateNames(names: readonly string[]): boolean {
  const normalized = names.map(normalizeName);
  return new Set(normalized).size !== normalized.length;
}

/** Nombre provisional para un participante nuevo: "Jugador N", sin repetir uno en uso. */
export function defaultPlayerName(players: readonly Player[]): string {
  const used = new Set(players.map((player) => normalizeName(player.name)));
  let number = players.length + 1;
  while (used.has(normalizeName(`Jugador ${number}`))) {
    number += 1;
  }
  return `Jugador ${number}`;
}

/** Índices de los nombres vacíos o repetidos, para marcarlos como inválidos. */
export function invalidNameIndexes(drafts: readonly string[]): ReadonlySet<number> {
  const normalized = drafts.map(normalizeName);
  return new Set(
    normalized.flatMap((name, index) =>
      !name || normalized.filter((candidate) => candidate === name).length > 1 ? [index] : [],
    ),
  );
}

/**
 * Reparte una ronda: elige a los impostores, una palabra que no haya salido y una pista distinta
 * para cada impostor. Usa el azar en este orden: mezcla, palabra y pista inicial.
 */
export function dealRound(
  players: readonly Player[],
  unusedWordIndexes: readonly number[],
  bank: readonly WordEntry[],
  random: RandomSource,
): Round {
  const shuffledPlayers = shuffle(players, random);
  const pool = unusedWordIndexes.length > 0 ? unusedWordIndexes : bank.map((_, index) => index);
  const { item: wordIndex, rest } = drawRandom(pool, random);
  const entry = bank[wordIndex];
  const firstHintIndex = Math.floor(random() * entry.hints.length);
  const impostorIds = shuffledPlayers
    .slice(0, impostorCountFor(players.length))
    .map((player) => player.id);

  return {
    impostorIds,
    secretWord: {
      word: entry.word,
      category: entry.category,
      hints: Object.fromEntries(
        impostorIds.map((id, position) => [
          id,
          entry.hints[(firstHintIndex + position) % entry.hints.length],
        ]),
      ),
    },
    remainingWordIndexes: rest,
  };
}

/** Primer participante, en el orden actual, que todavía no revisó su rol; -1 si ya pasaron todos. */
export function nextReviewIndex(players: readonly Player[], reviewedIds: ReadonlySet<number>): number {
  return players.findIndex((player) => !reviewedIds.has(player.id));
}

export function votingOutcome(
  votes: Readonly<Record<number, number>>,
  playerIds: readonly number[],
  impostorIds: readonly number[],
): VotingOutcome {
  const highest = Math.max(0, ...playerIds.map((id) => votes[id] ?? 0));
  const leaders = playerIds.filter((id) => (votes[id] ?? 0) === highest);
  const isImpostor = (id: number) => impostorIds.includes(id);
  const onlyImpostorsLead = leaders.every(isImpostor);

  if (onlyImpostorsLead && impostorIds.every((id) => leaders.includes(id))) {
    return 'found';
  }
  if (onlyImpostorsLead) {
    return 'partial';
  }
  if (leaders.some(isImpostor)) {
    return 'tie';
  }
  return 'escaped';
}

export function describeOutcome(outcome: VotingOutcome, twoImpostors: boolean): ResultSummary {
  switch (outcome) {
    case 'found':
      return twoImpostors
        ? {
            title: '¡Encontraron a todos!',
            description: 'Los impostores recibieron los votos más altos.',
          }
        : {
            title: '¡Encontraron al impostor!',
            description: 'El impostor recibió la mayor cantidad de votos.',
          };
    case 'partial':
      return {
        title: 'Atraparon a uno de los impostores',
        description: 'Uno recibió la mayor cantidad de votos, pero el otro pasó desapercibido.',
      };
    case 'tie':
      return {
        title: 'La votación quedó empatada',
        description: twoImpostors
          ? 'No hubo un acuerdo claro para identificar a todos los impostores.'
          : 'No hubo un acuerdo claro para identificar al impostor.',
      };
    case 'escaped':
      return twoImpostors
        ? {
            title: 'Los impostores escaparon',
            description: 'El grupo no identificó a ninguno de los impostores.',
          }
        : { title: 'El impostor escapó', description: 'El grupo no identificó al impostor.' };
  }
}

/** Valida una lista de nombres guardada; devuelve null si no sirve para empezar una partida. */
export function parseSavedNames(value: unknown): string[] | null {
  if (
    !Array.isArray(value) ||
    value.length < MIN_PLAYERS ||
    value.length > MAX_PLAYERS ||
    !value.every((name) => typeof name === 'string' && name.trim().length > 0)
  ) {
    return null;
  }

  const names = value.map((name: string) => name.trim());
  return hasDuplicateNames(names) ? null : names;
}
