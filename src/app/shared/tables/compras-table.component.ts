import { Component, computed, inject, input } from '@angular/core';
import { Compra } from '../../core/models/types';
import { UiService, fmt } from '../../core/services/ui.service';
import { EstadoBadgeComponent } from '../estado-badge/estado-badge.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-compras-table',
  standalone: true,
  imports: [EstadoBadgeComponent, IconComponent],
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>N.°</th><th>Cliente</th><th>Fecha</th><th>Modalidad</th>
            <th class="num">Monto</th><th>Pago / 1.ª cuota</th><th>Estado</th><th></th>
          </tr>
        </thead>
        <tbody>
          @if (filtrados().length) {
            @for (c of filtrados(); track c.idCompra) {
              <tr>
                <td>#{{ c.idCompra }}</td>
                <td class="strong">{{ c.nombreCliente }}</td>
                <td>{{ fmt.fechaHora(c.fechaCompra) }}</td>
                <td>
                  @if (c.modalidadPago === 'CUOTAS') {
                    <span class="badge b-gold">{{ c.numeroCuotas }} cuotas</span>
                  } @else {
                    <span class="badge b-info">Fin de mes</span>
                  }
                </td>
                <td class="num">{{ fmt.dinero(c.montoTotal, c.moneda) }}</td>
                <td>{{ fmt.fecha(c.fechaPagoCorrespondiente) }}</td>
                <td><app-estado-badge [estado]="c.estado || 'VIGENTE'" /></td>
                <td>
                  <button class="icon-btn" title="Ver detalle" (click)="ui.verCompra(c.idCompra!)">
                    <app-icon name="eye" />
                  </button>
                </td>
              </tr>
            }
          } @else {
            <tr><td colspan="8"><div class="empty"><app-icon name="inbox" />No hay compras registradas.</div></td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class ComprasTableComponent {
  readonly ui = inject(UiService);
  readonly lista = input.required<Compra[]>();
  readonly fmt = fmt;

  readonly filtrados = computed(() => {
    const q = this.ui.searchQuery().trim().toLowerCase();
    const items = this.lista();
    if (!q) return items;
    return items.filter(
      (c) =>
        String(c.idCompra).includes(q) ||
        (c.nombreCliente || '').toLowerCase().includes(q) ||
        (c.estado || '').toLowerCase().includes(q)
    );
  });
}
