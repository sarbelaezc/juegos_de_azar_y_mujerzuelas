import { Injectable, computed, effect, signal } from '@angular/core';
import WORDS from './impostor-words.json';

export interface Player {
  id: number;
  name: string;
}

interface SecretWord {
  word: string;
  category: string;
  hints: Record<number, string>;
}

interface WordEntry {
  word: string;
  hints: readonly string[];
}

export type GameStage = 'count' | 'names' | 'players' | 'reveal' | 'discussion' | 'voting' | 'results';
type VotingOutcome = 'found' | 'partial' | 'tie' | 'escaped';

interface ResultSummary {
  title: string;
  description: string;
}

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
const SAVED_PLAYERS_KEY = 'impostor.participantes';
const TWO_IMPOSTOR_THRESHOLD = 7;
const WORD_BANK = Object.entries(WORDS).flatMap(([category, entries]) =>
  (entries as WordEntry[]).map((entry) => ({ ...entry, category })),
);

/** Estado y reglas de una partida de Impostor; se provee por cada pantalla de juego. */
@Injectable()
export class ImpostorGame {
  readonly minPlayers = MIN_PLAYERS;
  readonly maxPlayers = MAX_PLAYERS;
  readonly impostorCount = computed(() => this.getImpostorCount(this.playerCount()));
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
  readonly voteLeaders = computed(() => {
    const tally = this.voteTally();
    const highestVoteCount = Math.max(0, ...tally.map((entry) => entry.votes));
    return tally.filter((entry) => entry.votes === highestVoteCount);
  });
  readonly votingOutcome = computed<VotingOutcome>(() => {
    const leaders = this.voteLeaders();
    const allImpostorsFound = this.impostorIds().every((id) =>
      leaders.some((leader) => leader.id === id),
    );
    const onlyImpostorsLead = leaders.every((leader) => this.impostorIds().includes(leader.id));

    if (allImpostorsFound && onlyImpostorsLead) {
      return 'found';
    }
    if (onlyImpostorsLead) {
      return 'partial';
    }
    if (leaders.some((leader) => this.impostorIds().includes(leader.id)) &&
      leaders.some((leader) => !this.impostorIds().includes(leader.id))) {
      return 'tie';
    }
    return 'escaped';
  });
  readonly resultSummary = computed(() =>
    this.describeOutcome(this.votingOutcome(), this.impostorIds().length > 1),
  );

  private nextPlayerId = 1;
  private readonly unusedWordIndexes = signal<readonly number[]>([]);

  constructor() {
    const savedNames = this.readSavedNames();
    if (savedNames) {
      this.players.set(savedNames.map((name) => ({ id: this.nextPlayerId++, name })));
      this.playerCount.set(savedNames.length);
      this.stage.set('players');
    }

    effect(() => {
      const names = this.players().map((player) => player.name);
      if (names.length > 0) {
        this.writeSavedNames(names);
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
    try {
      localStorage.removeItem(SAVED_PLAYERS_KEY);
    } catch {
      // Sin almacenamiento disponible (modo privado): no hay nada que borrar.
    }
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
    if (this.hasDuplicateNames(names)) {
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
    const normalized = drafts.map((name) => this.normalizeName(name));
    return new Set(
      normalized.flatMap((name, index) =>
        !name || normalized.filter((candidate) => candidate === name).length > 1 ? [index] : [],
      ),
    );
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
      player.id !== playerId && this.normalizeName(player.name) === this.normalizeName(name),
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
      name: `Jugador ${this.players().length + 1}`,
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

    const shuffledPlayers = [...players];
    for (let index = shuffledPlayers.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffledPlayers[index], shuffledPlayers[swapIndex]] = [
        shuffledPlayers[swapIndex],
        shuffledPlayers[index],
      ];
    }
    const selectedWord = WORD_BANK[this.drawWordIndex()];
    const firstHintIndex = Math.floor(Math.random() * selectedWord.hints.length);
    const impostorIds = shuffledPlayers
      .slice(0, this.getImpostorCount(players.length))
      .map((player) => player.id);
    this.impostorIds.set(impostorIds);
    this.secretWord.set({
      word: selectedWord.word,
      category: selectedWord.category,
      hints: Object.fromEntries(
        impostorIds.map((id, position) => [
          id,
          selectedWord.hints[(firstHintIndex + position) % selectedWord.hints.length],
        ]),
      ),
    });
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

    const nextIndex = this.players().findIndex((player) => !reviewed.has(player.id));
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

  private drawWordIndex(): number {
    const available =
      this.unusedWordIndexes().length > 0
        ? this.unusedWordIndexes()
        : WORD_BANK.map((_, index) => index);
    const position = Math.floor(Math.random() * available.length);
    this.unusedWordIndexes.set(available.filter((_, index) => index !== position));
    return available[position];
  }

  private describeOutcome(outcome: VotingOutcome, twoImpostors: boolean): ResultSummary {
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

  private readSavedNames(): string[] | null {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(SAVED_PLAYERS_KEY) ?? 'null');
      if (
        !Array.isArray(value) ||
        value.length < MIN_PLAYERS ||
        value.length > MAX_PLAYERS ||
        !value.every((name) => typeof name === 'string' && name.trim().length > 0)
      ) {
        return null;
      }
      const names = value.map((name: string) => name.trim());
      return this.hasDuplicateNames(names) ? null : names;
    } catch {
      return null;
    }
  }

  private writeSavedNames(names: readonly string[]): void {
    try {
      localStorage.setItem(SAVED_PLAYERS_KEY, JSON.stringify(names));
    } catch {
      // Sin almacenamiento disponible: la partida sigue, solo que no se recordará.
    }
  }

  private getImpostorCount(playerCount: number): number {
    return playerCount >= TWO_IMPOSTOR_THRESHOLD ? 2 : 1;
  }

  private hasDuplicateNames(names: readonly string[]): boolean {
    const normalizedNames = names.map((name) => this.normalizeName(name));
    return new Set(normalizedNames).size !== normalizedNames.length;
  }

  private normalizeName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('es');
  }
}
