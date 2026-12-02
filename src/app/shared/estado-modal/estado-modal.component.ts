import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoCuenta } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { ModalComponent } from '../modal/modal.component';
import { EstadoBadgeComponent } from '../estado-badge/estado-badge.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-estado-modal',
  standalone: true,
  imports: [RouterLink, ModalComponent, EstadoBadgeComponent, IconComponent],
  template: `
    @if (ui.estadoModal(); as cfg) {
      <app-modal [titulo]="estado() ? 'Estado de cuenta #' + estado()!.idEstadoCuenta + ' · ' + estado()!.nombreCliente : 'Cargando estado de cuenta…'" icono="file-text" (cerrar)="ui.estadoModal.set(null)">
        @if (cargando()) {
          <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando detalle…</div>
        } @else if (error()) {
          <div class="notice bad"><app-icon name="circle-alert" /><div>{{ error() }}</div></div>
        } @else if (estado(); as e) {
          <div class="toolbar">
            <app-estado-badge [estado]="e.estado" />
            <span class="muted">Corte {{ fmt.fecha(e.fechaCorte) }} · Pago {{ fmt.fecha(e.fechaPago) }} · {{ e.nombreTienda }}</span>
          </div>
          <div class="summary mt">
            <div><small>Capital</small><b>{{ fmt.dinero(e.totalCapital, e.moneda) }}</b></div>
            <div><small>Interés compensatorio <span class="tip" data-tip="Interés regular acumulado desde la compra hasta la fecha de pago pactada."><app-icon name="info" /></span></small><b>{{ fmt.dinero(e.totalInteresCompensatorio, e.moneda) }}</b></div>
            <div><small>Total exigible <span class="tip" data-tip="Capital + interés compensatorio exigible en la fecha de pago pactada."><app-icon name="info" /></span></small><b>{{ fmt.dinero(e.totalExigible, e.moneda) }}</b></div>
            <div><small>Días de mora al {{ fmt.fecha(e.fechaConsulta) }}</small><b>{{ e.diasMora }}</b></div>
            <div><small>Interés moratorio <span class="tip" data-tip="Interés adicional por los días de atraso tras la fecha de pago pactada."><app-icon name="info" /></span></small><b>{{ fmt.dinero(e.interesMoratorio, e.moneda) }}</b></div>
            <div class="gold"><small>{{ e.idPago ? 'Total pagado' : 'Total a pagar hoy' }}</small><b>{{ fmt.dinero(e.totalAPagar, e.moneda) }}</b></div>
          </div>

          @if (e.lineas?.length) {
            <div class="table-wrap mt">
              <table>
                <thead><tr><th>Concepto</th><th class="num">Capital</th><th class="num">Interés comp.</th><th class="num">Total línea</th><th class="num">Mora</th></tr></thead>
                <tbody>
                  @for (l of e.lineas!; track $index) {
                    <tr>
                      <td>{{ l.descripcion }}<small>Compra del {{ fmt.fecha(l.fechaCompra) }}</small></td>
                      <td class="num">{{ fmt.dinero(l.capitalExigible, e.moneda) }}</td>
                      <td class="num">{{ fmt.dinero(l.interesCompensatorio, e.moneda) }}</td>
                      <td class="num">{{ fmt.dinero(l.totalLinea, e.moneda) }}</td>
                      <td class="num">{{ fmt.dinero(l.interesMoratorio, e.moneda) }}</td>
                    </tr>
                  }
                  @if ((e.diasMora ?? 0) > 0 && (e.interesMoratorio ?? 0) > 0) {
                    <tr class="total">
                      <td>Intereses por mora<small>{{ e.diasMora }} día(s) de atraso desde {{ fmt.fecha(e.fechaPago) }}</small></td>
                      <td class="num">—</td>
                      <td class="num">—</td>
                      <td class="num">—</td>
                      <td class="num">{{ fmt.dinero(e.interesMoratorio, e.moneda) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <div class="mt toolbar" style="justify-content:flex-end">
            <button class="btn btn-outline" (click)="imprimir()"><app-icon name="printer" /> Imprimir</button>
            @if (cfg.puedeCobrar && !e.idPago) {
              <a class="btn btn-gold" [routerLink]="['/pagos']" [queryParams]="{ ec: e.idEstadoCuenta }" (click)="ui.estadoModal.set(null)">
                <app-icon name="wallet" /> Cobrar este estado de cuenta
              </a>
            }
          </div>
        }
      </app-modal>
    }
  `,
})
export class EstadoModalComponent {
  readonly ui = inject(UiService);
  private readonly api = inject(ApiService);
  readonly fmt = fmt;

  readonly estado = signal<EstadoCuenta | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(async () => {
      const cfg = this.ui.estadoModal();
      if (!cfg) {
        this.estado.set(null);
        return;
      }
      this.cargando.set(true);
      this.error.set(null);
      try {
        const res = await this.api.get<EstadoCuenta>(`/estados-cuenta/${cfg.id}`);
        this.estado.set(res);
      } catch (e) {
        this.error.set(e instanceof Error ? e.message : 'Error al cargar el estado de cuenta');
      } finally {
        this.cargando.set(false);
      }
    });
  }

  imprimir(): void {
    window.print();
  }
}
