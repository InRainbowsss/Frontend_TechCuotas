import { Component, HostListener, OnDestroy, OnInit, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="modal-bg" role="dialog" aria-modal="true" (click)="onBackdrop($event)">
      <div class="modal">
        <div class="card-head">
          <h3><span class="ico"><app-icon [name]="icono()" /></span>{{ titulo() }}</h3>
          <div class="grow"></div>
          <button class="icon-btn" title="Cerrar (Esc)" aria-label="Cerrar" (click)="cerrar.emit()">
            <app-icon name="x" />
          </button>
        </div>
        <div class="card-body">
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class ModalComponent implements OnInit, OnDestroy {
  readonly titulo = input.required<string>();
  readonly icono = input<string>('info');
  readonly cerrar = output<void>();

  ngOnInit(): void {
    document.body.style.overflow = 'hidden';
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  @HostListener('window:keydown.escape')
  onEsc(): void {
    this.cerrar.emit();
  }

  onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) {
      this.cerrar.emit();
    }
  }
}
