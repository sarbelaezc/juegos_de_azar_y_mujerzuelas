// Reglas de Charadas como funciones puras, sin Angular. CharadasGame las coordina con signals.
import { CHARADES_WORDS, CharadesDifficulty } from './charades-words';

export type { CharadesDifficulty } from './charades-words';

export interface DifficultyOption {
  value: CharadesDifficulty;
  label: string;
  description: string;
}

export const DIFFICULTIES: readonly DifficultyOption[] = [
  { value: 'facil', label: 'Fácil', description: 'Ideas cotidianas para entrar en calor.' },
  {
    value: 'intermedio',
    label: 'Intermedio',
    description: 'Personajes, acciones y situaciones conocidas.',
  },
  { value: 'dificil', label: 'Difícil', description: 'Conceptos y retos para expertos.' },
];

export function isDifficulty(value: string): value is CharadesDifficulty {
  return DIFFICULTIES.some((option) => option.value === value);
}

export function difficultyLabel(difficulty: CharadesDifficulty): string {
  return DIFFICULTIES.find((option) => option.value === difficulty)?.label ?? difficulty;
}

/** Copia del banco de una dificultad, para sacar palabras sin repetir. */
export function wordsFor(difficulty: CharadesDifficulty): string[] {
  return [...CHARADES_WORDS[difficulty]];
}
