import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoCuenta } from '../../core/models/types';
import { UiService, fmt } from '../../core/services/ui.service';
import { EstadoBadgeComponent } from '../estado-badge/estado-badge.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-estados-table',
  standalone: true,
  imports: [RouterLink, EstadoBadgeComponent, IconComponent],
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>N.°</th><th>Cliente</th><th>Corte</th><th>Pago</th>
            <th class="num">Exigible</th><th class="num">Mora</th><th class="num">Total hoy</th>
            <th>Estado</th><th></th>
          </tr>
        </thead>
        <tbody>
          @if (filtrados().length) {
            @for (e of filtrados(); track e.idEstadoCuenta) {
              <tr>
                <td>#{{ e.idEstadoCuenta }}</td>
                <td><span class="strong">{{ e.nombreCliente }}</span><small>DNI {{ e.dniCliente }}</small></td>
                <td>{{ fmt.fecha(e.fechaCorte) }}</td>
                <td>{{ fmt.fecha(e.fechaPago) }}</td>
                <td class="num">{{ fmt.dinero(e.totalExigible, e.moneda) }}</td>
                <td class="num">{{ fmt.dinero(e.interesMoratorio, e.moneda) }}</td>
                <td class="num strong">{{ fmt.dinero(e.totalAPagar, e.moneda) }}</td>
                <td><app-estado-badge [estado]="e.estado" /></td>
                <td>
                  <div class="actions">
                    <button class="icon-btn" title="Ver detalle" (click)="ui.verEstado(e.idEstadoCuenta, puedeCobrar())">
                      <app-icon name="eye" />
                    </button>
                    @if (puedeCobrar() && e.estado !== 'PAGADO') {
                      <a class="icon-btn" title="Cobrar" [routerLink]="['/pagos']" [queryParams]="{ ec: e.idEstadoCuenta }">
                        <app-icon name="wallet" />
                      </a>
                    }
                  </div>
                </td>
              </tr>
            }
          } @else {
            <tr><td colspan="9"><div class="empty"><app-icon name="inbox" />No hay estados de cuenta.</div></td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class EstadosTableComponent {
  readonly ui = inject(UiService);
  readonly lista = input.required<EstadoCuenta[]>();
  readonly puedeCobrar = input<boolean>(false);
  readonly filtrable = input<boolean>(true);
  readonly fmt = fmt;

  readonly filtrados = computed(() => {
    const q = this.filtrable() ? this.ui.searchQuery().trim().toLowerCase() : '';
    const items = this.lista();
    if (!q) return items;
    return items.filter(
      (e) =>
        String(e.idEstadoCuenta).includes(q) ||
        e.nombreCliente.toLowerCase().includes(q) ||
        (e.dniCliente || '').toLowerCase().includes(q) ||
        e.estado.toLowerCase().includes(q)
    );
  });
}
