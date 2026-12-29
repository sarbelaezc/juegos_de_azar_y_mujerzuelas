import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { RANDOM } from '../../shared/random/random';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  Player,
  SecretWord,
  WordEntry,
  dealRound,
  defaultPlayerName,
  describeOutcome,
  hasDuplicateNames,
  impostorCountFor,
  invalidNameIndexes,
  nextReviewIndex,
  normalizeName,
  votingOutcome,
} from './impostor-rules';
import WORDS from './impostor-words.json';
import { forgetPlayerNames, readSavedPlayerNames, savePlayerNames } from './saved-players';

export type { Player } from './impostor-rules';
export type GameStage = 'count' | 'names' | 'players' | 'reveal' | 'discussion' | 'voting' | 'results';

const WORD_BANK: readonly WordEntry[] = Object.entries(WORDS).flatMap(([category, entries]) =>
  entries.map((entry) => ({ ...entry, category })),
);

/** Estado de una partida de Impostor; coordina las reglas de impostor-rules con signals. */
@Injectable()
export class ImpostorGame {
  readonly minPlayers = MIN_PLAYERS;
  readonly maxPlayers = MAX_PLAYERS;
  readonly impostorCount = computed(() => impostorCountFor(this.playerCount()));
  readonly stage = signal<GameStage>('count');
  readonly playerCount = signal(4);
  readonly players = signal<Player[]>([]);
  readonly editingPlayerId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly roundNotice = signal('');
  readonly currentPlayerIndex = signal(0);
  readonly votes = signal<Record<number, number>>({});
  readonly cardRevealed = signal(false);
  readonly answerRevealed = signal(false);
  readonly secretWord = signal<SecretWord | null>(null);
  readonly impostorIds = signal<number[]>([]);
  private readonly reviewedPlayerIds = signal<ReadonlySet<number>>(new Set());
  readonly reviewTurn = computed(() => this.reviewedPlayerIds().size + 1);
  readonly isLastReview = computed(() => this.reviewTurn() >= this.players().length);
  readonly currentPlayer = computed(
    () => this.players()[this.currentPlayerIndex()] ?? null,
  );
  readonly impostorName = computed(
    () =>
      this.players()
        .filter((player) => this.impostorIds().includes(player.id))
        .map((player) => player.name)
        .join(', '),
  );
  readonly voteProgress = computed(() =>
    Object.values(this.votes()).reduce((total, count) => total + count, 0),
  );
  readonly voteTally = computed(() => {
    return this.players().map((player) => ({
      ...player,
      votes: this.votes()[player.id] ?? 0,
    }));
  });
  readonly outcome = computed(() =>
    votingOutcome(
      this.votes(),
      this.players().map((player) => player.id),
      this.impostorIds(),
    ),
  );
  readonly resultSummary = computed(() =>
    describeOutcome(this.outcome(), this.impostorIds().length > 1),
  );

  private readonly random = inject(RANDOM);
  private nextPlayerId = 1;
  private readonly unusedWordIndexes = signal<readonly number[]>([]);

  constructor() {
    const savedNames = readSavedPlayerNames();
    if (savedNames) {
      this.players.set(savedNames.map((name) => ({ id: this.nextPlayerId++, name })));
      this.playerCount.set(savedNames.length);
      this.stage.set('players');
    }

    effect(() => {
      const names = this.players().map((player) => player.name);
      if (names.length > 0) {
        savePlayerNames(names);
      }
    });
  }

  /** Olvida a los participantes guardados y vuelve a elegir la cantidad de jugadores. */
  startOver(): void {
    this.players.set([]);
    this.impostorIds.set([]);
    this.secretWord.set(null);
    this.votes.set({});
    this.editingPlayerId.set(null);
    this.errorMessage.set('');
    this.roundNotice.set('');
    this.stage.set('count');
    forgetPlayerNames();
  }

  decreasePlayerCount(): void {
    this.playerCount.update((count) => Math.max(MIN_PLAYERS, count - 1));
  }

  increasePlayerCount(): void {
    this.playerCount.update((count) => Math.min(MAX_PLAYERS, count + 1));
  }

  beginNameEntry(): void {
    this.errorMessage.set('');
    this.stage.set('names');
  }

  /** Valida los nombres escritos y, si son válidos, crea los participantes. */
  saveNames(drafts: readonly string[]): boolean {
    const names = drafts.map((name) => name.trim());
    if (names.some((name) => name.length === 0)) {
      this.errorMessage.set('Escribe el nombre de cada participante para continuar.');
      return false;
    }
    if (hasDuplicateNames(names)) {
      this.errorMessage.set('Cada participante debe tener un nombre diferente.');
      return false;
    }

    this.players.set(names.map((name) => ({ id: this.nextPlayerId++, name })));
    this.playerCount.set(names.length);
    this.errorMessage.set('');
    this.stage.set('players');
    return true;
  }

  /** Índices de los nombres vacíos o repetidos, para marcarlos como inválidos. */
  invalidNameIndexes(drafts: readonly string[]): ReadonlySet<number> {
    return invalidNameIndexes(drafts);
  }

  startEditing(player: Player): void {
    this.editingPlayerId.set(player.id);
    this.errorMessage.set('');
  }

  saveEditing(draft: string): boolean {
    const playerId = this.editingPlayerId();
    const name = draft.trim();
    if (playerId === null || name.length === 0) {
      this.errorMessage.set('El nombre no puede quedar vacío.');
      return false;
    }
    if (this.players().some((player) =>
      player.id !== playerId && normalizeName(player.name) === normalizeName(name),
    )) {
      this.errorMessage.set('Ya existe un participante con ese nombre.');
      return false;
    }

    this.players.update((players) =>
      players.map((player) => (player.id === playerId ? { ...player, name } : player)),
    );
    this.editingPlayerId.set(null);
    this.errorMessage.set('');
    return true;
  }

  cancelEditing(): void {
    this.editingPlayerId.set(null);
    this.errorMessage.set('');
  }

  movePlayer(index: number, offset: -1 | 1): void {
    const destination = index + offset;
    const players = [...this.players()];
    if (destination < 0 || destination >= players.length) {
      return;
    }

    const activePlayerId = this.currentPlayer()?.id;
    [players[index], players[destination]] = [players[destination], players[index]];
    this.players.set(players);
    if (activePlayerId !== undefined) {
      this.currentPlayerIndex.set(players.findIndex((player) => player.id === activePlayerId));
    }
  }

  removePlayer(playerId: number): void {
    if (this.players().length <= MIN_PLAYERS) {
      this.errorMessage.set(`La partida necesita al menos ${MIN_PLAYERS} participantes.`);
      return;
    }

    this.players.update((players) => players.filter((player) => player.id !== playerId));
    this.playerCount.set(this.players().length);
    if (this.stage() === 'reveal' || this.stage() === 'voting' || this.stage() === 'results') {
      this.stage.set('players');
      this.impostorIds.set([]);
      this.secretWord.set(null);
      this.votes.set({});
      this.answerRevealed.set(false);
      this.cardRevealed.set(false);
      this.roundNotice.set('Se eliminó un participante. Reparte los roles de nuevo para continuar.');
    }
    if (this.editingPlayerId() === playerId) {
      this.cancelEditing();
    }
    this.errorMessage.set('');
  }

  addPlayer(): void {
    if (this.players().length >= MAX_PLAYERS) {
      this.errorMessage.set(`La partida admite hasta ${MAX_PLAYERS} participantes.`);
      return;
    }

    const player: Player = {
      id: this.nextPlayerId++,
      name: defaultPlayerName(this.players()),
    };
    this.players.update((players) => [...players, player]);
    this.playerCount.set(this.players().length);
    this.startEditing(player);
  }

  startRound(): void {
    const players = this.players();
    if (players.length < MIN_PLAYERS || players.some((player) => player.name.trim().length === 0)) {
      this.errorMessage.set(`Necesitas al menos ${MIN_PLAYERS} participantes con nombre.`);
      return;
    }
    if (hasDuplicateNames(players.map((player) => player.name))) {
      this.errorMessage.set('Cada participante debe tener un nombre diferente.');
      return;
    }

    const round = dealRound(players, this.unusedWordIndexes(), WORD_BANK, this.random);
    this.unusedWordIndexes.set(round.remainingWordIndexes);
    this.impostorIds.set(round.impostorIds);
    this.secretWord.set(round.secretWord);
    this.currentPlayerIndex.set(0);
    this.reviewedPlayerIds.set(new Set());
    this.cardRevealed.set(false);
    this.answerRevealed.set(false);
    this.votes.set({});
    this.errorMessage.set('');
    this.roundNotice.set('');
    this.stage.set('reveal');
  }

  revealCard(): void {
    this.cardRevealed.set(true);
  }

  hideCard(): void {
    this.cardRevealed.set(false);
  }

  passToNextPlayer(): void {
    this.cardRevealed.set(false);
    const currentPlayerId = this.currentPlayer()?.id;
    const reviewed = new Set(this.reviewedPlayerIds());
    if (currentPlayerId !== undefined) {
      reviewed.add(currentPlayerId);
    }
    this.reviewedPlayerIds.set(reviewed);

    const nextIndex = nextReviewIndex(this.players(), reviewed);
    if (nextIndex === -1) {
      this.stage.set('discussion');
      return;
    }

    this.currentPlayerIndex.set(nextIndex);
  }

  revealAnswer(): void {
    this.answerRevealed.set(true);
  }

  startVoting(): void {
    this.votes.set(Object.fromEntries(this.players().map((player) => [player.id, 0])));
    this.answerRevealed.set(false);
    this.stage.set('voting');
  }

  changeVotes(playerId: number, amount: -1 | 1): void {
    if (!this.players().some((player) => player.id === playerId)) {
      return;
    }

    const currentVotes = this.votes();
    const playerVotes = currentVotes[playerId] ?? 0;
    const nextPlayerVotes = playerVotes + amount;
    if (nextPlayerVotes < 0 || this.voteProgress() + amount > this.players().length) {
      return;
    }

    this.votes.set({ ...currentVotes, [playerId]: nextPlayerVotes });
  }

  votesFor(playerId: number): number {
    return this.votes()[playerId] ?? 0;
  }

  finishVoting(): void {
    if (this.voteProgress() === 0 || this.voteProgress() > this.players().length) {
      return;
    }
    this.stage.set('results');
  }

  isVoteTotalValid(): boolean {
    return this.voteProgress() > 0 && this.voteProgress() <= this.players().length;
  }

  returnToPlayers(): void {
    this.stage.set('players');
    this.editingPlayerId.set(null);
    this.cardRevealed.set(false);
    this.answerRevealed.set(false);
    this.errorMessage.set('');
    this.roundNotice.set('');
  }

  isImpostor(player: Player): boolean {
    return this.impostorIds().includes(player.id);
  }

  hintFor(player: Player): string {
    return this.secretWord()?.hints[player.id] ?? '';
  }
}
