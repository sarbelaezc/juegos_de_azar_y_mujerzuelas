import { Injectable, computed, inject, signal } from '@angular/core';
import { RANDOM, drawRandom } from '../../shared/random/random';
import { CharadesDifficulty, DIFFICULTIES, difficultyLabel, isDifficulty, wordsFor } from './charadas-rules';
import { CHARADES_WORDS } from './charades-words';

export type CharadasStage = 'setup' | 'playing' | 'finished';

/** Estado de una partida de Charadas; coordina las reglas de charadas-rules con signals. */
@Injectable()
export class CharadasGame {
  private readonly random = inject(RANDOM);

  readonly difficulties = DIFFICULTIES;
  readonly difficulty = signal<CharadesDifficulty>('facil');
  readonly started = signal(false);
  readonly currentWord = signal<string | null>(null);
  readonly revealed = signal(false);
  readonly currentWordWasRevealed = signal(false);
  /** Alterna en cada palabra para reiniciar la animación de cambio de tarjeta. */
  readonly wordAnimation = signal(false);
  private readonly wordsLeft = signal<readonly string[]>([]);

  readonly stage = computed<CharadasStage>(() => {
    if (!this.started()) {
      return 'setup';
    }
    return this.currentWord() ? 'playing' : 'finished';
  });
  readonly remainingCount = computed(() => this.wordsLeft().length);
  readonly bankSize = computed(() => CHARADES_WORDS[this.difficulty()].length);
  readonly difficultyLabel = computed(() => difficultyLabel(this.difficulty()));
  readonly difficultyDescription = computed(
    () => DIFFICULTIES.find((option) => option.value === this.difficulty())?.description ?? '',
  );

  setDifficulty(value: string): void {
    if (isDifficulty(value)) {
      this.difficulty.set(value);
    }
  }

  startGame(): void {
    this.started.set(true);
    this.wordsLeft.set(wordsFor(this.difficulty()));
    this.drawWord();
  }

  revealWord(): void {
    if (this.currentWord()) {
      this.revealed.set(true);
      this.currentWordWasRevealed.set(true);
    }
  }

  hideWord(): void {
    this.revealed.set(false);
  }

  nextWord(): void {
    if (this.currentWordWasRevealed()) {
      this.drawWord();
    }
  }

  restartGame(): void {
    this.startGame();
  }

  backToSetup(): void {
    this.started.set(false);
    this.currentWord.set(null);
    this.revealed.set(false);
    this.currentWordWasRevealed.set(false);
    this.wordsLeft.set([]);
  }

  private drawWord(): void {
    this.revealed.set(false);
    this.currentWordWasRevealed.set(false);
    const words = this.wordsLeft();
    if (words.length === 0) {
      this.currentWord.set(null);
      return;
    }

    const { item, rest } = drawRandom(words, this.random);
    this.currentWord.set(item);
    this.wordAnimation.update((animated) => !animated);
    this.wordsLeft.set(rest);
  }
}
