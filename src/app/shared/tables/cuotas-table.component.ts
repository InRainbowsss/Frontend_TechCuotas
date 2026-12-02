import { Component, input } from '@angular/core';
import { CuotaResumen } from '../../core/models/types';
import { fmt } from '../../core/services/ui.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-cuotas-table',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Cliente</th><th>Compra</th><th>Vence</th><th class="num">Cuota</th>
            @if (vencidas()) { <th class="num">Días mora</th> }
          </tr>
        </thead>
        <tbody>
          @if (lista().length) {
            @for (q of lista(); track $index) {
              <tr>
                <td class="strong">{{ q.nombres }} {{ q.apellidos }}</td>
                <td>#{{ q.idCompra }} · cuota {{ q.numeroCuota }}</td>
                <td>{{ fmt.fecha(q.fechaVencimiento) }}</td>
                <td class="num">{{ fmt.dinero(q.cuotaFija) }}</td>
                @if (vencidas()) {
                  <td class="num"><span class="badge b-bad">{{ q.diasMora }}</span></td>
                }
              </tr>
            }
          } @else {
            <tr>
              <td [attr.colspan]="vencidas() ? 5 : 4">
                <div class="empty"><app-icon name="inbox" />{{ vencidas() ? 'Sin cuotas vencidas. ¡Excelente!' : 'Sin cuotas próximas.' }}</div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class CuotasTableComponent {
  readonly lista = input.required<CuotaResumen[]>();
  readonly vencidas = input<boolean>(false);
  readonly fmt = fmt;
}
