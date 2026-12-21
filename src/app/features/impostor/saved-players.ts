import { parseSavedNames } from './impostor-rules';

const SAVED_PLAYERS_KEY = 'impostor.participantes';

// Si el navegador no permite guardar (por ejemplo, en modo privado), la partida sigue funcionando
// y simplemente no se recuerda.

export function readSavedPlayerNames(): string[] | null {
  try {
    return parseSavedNames(JSON.parse(localStorage.getItem(SAVED_PLAYERS_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function savePlayerNames(names: readonly string[]): void {
  try {
    localStorage.setItem(SAVED_PLAYERS_KEY, JSON.stringify(names));
  } catch {
    // Sin almacenamiento disponible.
  }
}

export function forgetPlayerNames(): void {
  try {
    localStorage.removeItem(SAVED_PLAYERS_KEY);
  } catch {
    // Sin almacenamiento disponible.
  }
}
