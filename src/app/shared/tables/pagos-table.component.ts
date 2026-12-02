import { Component, computed, inject, input } from '@angular/core';
import { Pago } from '../../core/models/types';
import { UiService, fmt } from '../../core/services/ui.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-pagos-table',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>N.°</th><th>Cliente</th><th>Fecha</th><th>Medio</th>
            <th class="num">Mora</th><th class="num">Interés</th><th class="num">Capital</th><th class="num">Monto</th>
          </tr>
        </thead>
        <tbody>
          @if (filtrados().length) {
            @for (p of filtrados(); track p.idPago) {
              <tr>
                <td>#{{ p.idPago }}<small>EC #{{ p.idEstadoCuenta }}</small></td>
                <td class="strong">{{ p.nombres }} {{ p.apellidos }}</td>
                <td>{{ fmt.fechaHora(p.fechaPagoReal) }}</td>
                <td>{{ p.medioPago }}@if (p.comprobante) { <small>{{ p.comprobante }}</small> }</td>
                <td class="num">{{ fmt.dinero(p.montoMora) }}</td>
                <td class="num">{{ fmt.dinero(p.montoCompensatorio) }}</td>
                <td class="num">{{ fmt.dinero(p.montoCapital) }}</td>
                <td class="num strong">{{ fmt.dinero(p.montoPagado) }}</td>
              </tr>
            }
          } @else {
            <tr><td colspan="8"><div class="empty"><app-icon name="inbox" />Aún no hay pagos.</div></td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class PagosTableComponent {
  readonly ui = inject(UiService);
  readonly lista = input.required<Pago[]>();
  readonly filtrable = input<boolean>(true);
  readonly fmt = fmt;

  readonly filtrados = computed(() => {
    const q = this.filtrable() ? this.ui.searchQuery().trim().toLowerCase() : '';
    const items = this.lista();
    if (!q) return items;
    return items.filter(
      (p) =>
        String(p.idPago).includes(q) ||
        `${p.nombres} ${p.apellidos}`.toLowerCase().includes(q) ||
        p.medioPago.toLowerCase().includes(q) ||
        (p.comprobante || '').toLowerCase().includes(q)
    );
  });
}
