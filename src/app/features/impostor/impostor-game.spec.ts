import { TestBed } from '@angular/core/testing';
import { ImpostorGame } from './impostor-game';

describe('ImpostorGame', () => {
  let game: ImpostorGame;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [ImpostorGame] });
    game = TestBed.inject(ImpostorGame);
  });

  it('should not deal roles while two participants share a name', () => {
    game.saveNames(['Ana', 'Beto', 'Cami']);
    game.players.update((players) => [...players, { id: 99, name: ' ana ' }]);

    game.startRound();

    expect(game.stage()).toBe('players');
    expect(game.errorMessage()).toBe('Cada participante debe tener un nombre diferente.');
  });
});
