import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LeaveGame } from './leave-game';

describe('LeaveGame', () => {
  const reload = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('solo pregunta mientras hay partida en curso', async () => {
    const service = TestBed.inject(LeaveGame);
    const playing = signal(false);
    TestBed.runInInjectionContext(() => service.confirmWhile(playing));
    TestBed.tick();
    expect(service.confirm()).toBe(true);
    expect(reload()).toBe(false);

    playing.set(true);
    TestBed.tick();
    expect(reload()).toBe(true);
    const stay = service.confirm();
    expect(service.asking()).toBe(true);
    service.answer(false);
    expect(await stay).toBe(false);
    expect(service.asking()).toBe(false);

    const leave = service.confirm();
    service.answer(true);
    expect(await leave).toBe(true);

    service.skipReloadWarning();
    expect(reload()).toBe(false);
  });
});
