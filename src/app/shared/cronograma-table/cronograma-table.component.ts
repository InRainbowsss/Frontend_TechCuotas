import { Component, computed, input } from '@angular/core';
import { Cuota } from '../../core/models/types';
import { fmt } from '../../core/services/ui.service';
import { EstadoBadgeComponent } from '../estado-badge/estado-badge.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-cronograma-table',
  standalone: true,
  imports: [EstadoBadgeComponent, IconComponent],
  template: `
    @if (cuotas().length) {
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>N.°</th>
              <th>Vence</th>
              <th class="num">Saldo inicial</th>
              <th class="num">Interés <span class="tip" data-tip="Interés compensatorio del mes sobre el saldo inicial (TEM)."><app-icon name="info" /></span></th>
              <th class="num">Amortización <span class="tip" data-tip="Parte de la cuota que reduce el capital adeudado."><app-icon name="info" /></span></th>
              <th class="num">Cuota <span class="tip" data-tip="Cuota constante del método francés (interés + amortización)."><app-icon name="info" /></span></th>
              <th class="num">Saldo final <span class="tip" data-tip="Saldo insoluto restante tras pagar la cuota; llega a 0.00 en la última."><app-icon name="info" /></span></th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            @for (q of cuotas(); track q.numeroCuota) {
              <tr>
                <td>{{ q.numeroCuota }}</td>
                <td>{{ fmt.fecha(q.fechaVencimiento) }}</td>
                <td class="num">{{ fmt.dinero(q.saldoInicial, moneda()) }}</td>
                <td class="num">{{ fmt.dinero(q.interes, moneda()) }}</td>
                <td class="num">{{ fmt.dinero(q.amortizacion, moneda()) }}</td>
                <td class="num strong">{{ fmt.dinero(q.cuotaFija, moneda()) }}</td>
                <td class="num">{{ fmt.dinero(q.saldoInsoluto, moneda()) }}</td>
                <td><app-estado-badge [estado]="q.estadoPago" /></td>
              </tr>
            }
            <tr class="total">
              <td colspan="3">Totales</td>
              <td class="num">{{ fmt.dinero(totales().interes, moneda()) }}</td>
              <td class="num">{{ fmt.dinero(totales().amortizacion, moneda()) }}</td>
              <td class="num">{{ fmt.dinero(totales().cuota, moneda()) }}</td>
              <td colspan="2"></td>
            </tr>
          </tbody>
        </table>
      </div>
    }
  `,
})
export class CronogramaTableComponent {
  readonly cuotas = input.required<Cuota[]>();
  readonly moneda = input<string>('PEN');
  readonly fmt = fmt;

  readonly totales = computed(() => {
    const list = this.cuotas();
    return {
      interes: list.reduce((s, q) => s + Number(q.interes), 0),
      amortizacion: list.reduce((s, q) => s + Number(q.amortizacion), 0),
      cuota: list.reduce((s, q) => s + Number(q.cuotaFija), 0),
    };
  });
}
