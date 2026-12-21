import { InjectionToken } from '@angular/core';

/** Devuelve un número en [0, 1), como Math.random. */
export type RandomSource = () => number;

/**
 * Fuente de azar de los juegos. Por defecto usa Math.random en cada llamada; las pruebas pueden
 * proveer una secuencia fija para que el reparto o la palabra elegida sean predecibles.
 */
export const RANDOM = new InjectionToken<RandomSource>('RANDOM', {
  providedIn: 'root',
  factory: () => () => Math.random(),
});

/** Saca un elemento al azar sin modificar el arreglo original: devuelve el elegido y el resto. */
export function drawRandom<T>(pool: readonly T[], random: RandomSource): { item: T; rest: T[] } {
  if (pool.length === 0) {
    throw new Error('No se puede sacar un elemento de un conjunto vacío.');
  }

  const index = Math.floor(random() * pool.length);
  return { item: pool[index], rest: pool.filter((_, position) => position !== index) };
}

/** Mezcla con Fisher-Yates sin modificar el arreglo original. */
export function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}
