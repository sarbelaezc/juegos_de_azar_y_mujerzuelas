import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-setup',
  imports: [ReactiveFormsModule],
  templateUrl: './impostor-setup.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorSetup {
  protected readonly game = inject(ImpostorGame);
  protected readonly names = new FormArray<FormControl<string>>([]);
  protected readonly form = new FormGroup({ names: this.names });
  protected readonly invalidIndexes = signal<ReadonlySet<number>>(new Set());

  protected beginNameEntry(): void {
    this.names.clear();
    for (let index = 0; index < this.game.playerCount(); index += 1) {
      this.names.push(new FormControl('', { nonNullable: true }));
    }
    this.invalidIndexes.set(new Set());
    this.game.beginNameEntry();
  }

  protected saveNames(): void {
    const drafts = this.names.getRawValue();
    if (!this.game.saveNames(drafts)) {
      this.invalidIndexes.set(this.game.invalidNameIndexes(drafts));
    }
  }

  protected clearErrors(): void {
    this.invalidIndexes.set(new Set());
    this.game.errorMessage.set('');
  }
}
