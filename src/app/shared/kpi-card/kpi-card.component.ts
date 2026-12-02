import { Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="card kpi">
      <div class="lbl">
        <app-icon [name]="icono()" />{{ label() }}
        @if (tip()) {
          <span class="tip" [attr.data-tip]="tip()"><app-icon name="info" /></span>
        }
      </div>
      <div class="val">{{ valor() }}</div>
      @if (sub()) { <div class="sub">{{ sub() }}</div> }
      @if (barra() !== null) {
        <div class="bar"><i [class]="barClass()" [style.width.%]="pct()"></i></div>
      }
    </div>
  `,
})
export class KpiCardComponent {
  readonly icono = input.required<string>();
  readonly label = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly sub = input<string>('');
  readonly tip = input<string>('');
  readonly barra = input<number | null>(null);

  readonly pct = computed(() => {
    const b = this.barra();
    return b === null ? 0 : Math.max(0, Math.min(100, b));
  });

  readonly barClass = computed(() => {
    const p = this.pct();
    return p >= 90 ? 'bad' : p >= 75 ? 'warn' : '';
  });
}
