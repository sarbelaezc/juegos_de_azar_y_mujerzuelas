import { ChangeDetectionStrategy, Component, DestroyRef, Injector, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { focusPageHeading } from './shared/focus/focus';
import { LeaveGameDialog } from './shared/leave-game/leave-game-dialog';
import { UpdateNotice } from './shared/update-notice/update-notice';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, UpdateNotice, LeaveGameDialog],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    const injector = inject(Injector);
    let firstNavigation = true;
    const subscription = inject(Router).events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }
      // La carga inicial no mueve el foco; las navegaciones siguientes lo llevan al título.
      if (firstNavigation) {
        firstNavigation = false;
        return;
      }
      focusPageHeading(injector);
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }
}
