import { Component, effect, inject, signal } from '@angular/core';
import { Compra } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { ModalComponent } from '../modal/modal.component';
import { EstadoBadgeComponent } from '../estado-badge/estado-badge.component';
import { ResumenCompraComponent } from '../resumen-compra/resumen-compra.component';
import { CronogramaTableComponent } from '../cronograma-table/cronograma-table.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-compra-modal',
  standalone: true,
  imports: [ModalComponent, EstadoBadgeComponent, ResumenCompraComponent, CronogramaTableComponent, IconComponent],
  template: `
    @if (ui.compraModalId(); as id) {
      <app-modal [titulo]="compra() ? 'Compra #' + compra()!.idCompra + ' · ' + compra()!.nombreCliente : 'Cargando compra…'" icono="receipt" (cerrar)="ui.compraModalId.set(null)">
        @if (cargando()) {
          <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando detalle…</div>
        } @else if (error()) {
          <div class="notice bad"><app-icon name="circle-alert" /><div>{{ error() }}</div></div>
        } @else if (compra(); as c) {
          <div class="toolbar">
            <app-estado-badge [estado]="c.estado || 'VIGENTE'" />
            <span class="badge b-gold">{{ c.modalidadPago === 'CUOTAS' ? c.numeroCuotas + ' cuotas' : 'Fin de mes' }}</span>
            <span class="muted">
              Comprada el {{ fmt.fechaHora(c.fechaCompra) }} · Tasa {{ c.tipoTasa?.toLowerCase() }} {{ c.periodoTasa?.toLowerCase() }} {{ fmt.pct(c.tasa, 2) }}{{ c.capitalizacionTasa ? ' cap. ' + c.capitalizacionTasa.toLowerCase() : '' }}
            </span>
          </div>
          <div class="mt"><app-resumen-compra [compra]="c" /></div>

          @if (c.detalles?.length) {
            <h3 class="mt" style="font-size:15px">Productos</h3>
            <div class="table-wrap mt-s">
              <table>
                <thead><tr><th>Código</th><th>Producto</th><th class="num">Cant.</th><th class="num">Precio crédito</th><th class="num">Subtotal</th></tr></thead>
                <tbody>
                  @for (d of c.detalles!; track $index) {
                    <tr>
                      <td>{{ d.codigo }}</td>
                      <td>{{ d.nombreProducto }}</td>
                      <td class="num">{{ d.cantidad }}</td>
                      <td class="num">{{ fmt.dinero(d.precioUnitario, c.moneda) }}</td>
                      <td class="num">{{ fmt.dinero(d.subtotal, c.moneda) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (c.cronograma?.length) {
            <h3 class="mt" style="font-size:15px">Cronograma de pagos (método francés)</h3>
            <div class="mt-s"><app-cronograma-table [cuotas]="c.cronograma!" [moneda]="c.moneda" /></div>
          }

          <div class="mt" style="text-align:right">
            <button class="btn btn-outline" (click)="imprimir()"><app-icon name="printer" /> Imprimir</button>
          </div>
        }
      </app-modal>
    }
  `,
})
export class CompraModalComponent {
  readonly ui = inject(UiService);
  private readonly api = inject(ApiService);
  readonly fmt = fmt;

  readonly compra = signal<Compra | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(async () => {
      const id = this.ui.compraModalId();
      if (!id) {
        this.compra.set(null);
        return;
      }
      this.cargando.set(true);
      this.error.set(null);
      try {
        const res = await this.api.get<Compra>(`/compras/${id}`);
        this.compra.set(res);
      } catch (e) {
        this.error.set(e instanceof Error ? e.message : 'Error al cargar la compra');
      } finally {
        this.cargando.set(false);
      }
    });
  }

  imprimir(): void {
    window.print();
  }
}
