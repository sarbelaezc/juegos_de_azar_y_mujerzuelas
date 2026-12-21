import { RandomSource } from '../app/shared/random/random';

/** Fuente de azar que devuelve los valores dados en orden y luego repite el último. */
export function sequenceRandom(...values: number[]): RandomSource {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}
