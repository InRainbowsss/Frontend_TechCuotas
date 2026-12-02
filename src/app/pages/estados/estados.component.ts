import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, EstadoCuenta } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { EstadosTableComponent } from '../../shared/tables/estados-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-estados',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, EstadosTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Transacciones > Estados de cuenta"
      titulo="Estados de cuenta"
      sub="Se generan en la fecha de corte de cada cliente." />

    <div class="grid-half">
      <div class="card">
        <div class="card-head"><h3><span class="ico"><app-icon name="wand-sparkles" /></span>Generar cortes pendientes</h3></div>
        <div class="card-body">
          <div class="field">
            <label>
              Fecha de referencia
              <span class="tip" data-tip="Genera todos los estados de cuenta cuyo corte sea anterior o igual a esta fecha.">
                <app-icon name="info" />
              </span>
            </label>
            <input type="date" [(ngModel)]="fref">
          </div>
          <button class="btn btn-primary btn-block mt" [disabled]="genPend()" (click)="generarPendientes()">
            @if (genPend()) {
              <app-icon name="loader-2" iconClass="spin" /> Generando…
            } @else {
              <app-icon name="play" /> Generar todos
            }
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3><span class="ico"><app-icon name="file-plus" /></span>Generar corte de un cliente</h3></div>
        <div class="card-body">
          <div class="form-grid">
            <div class="field">
              <label>Cliente</label>
              <select [ngModel]="clienteId" (ngModelChange)="onClienteChange($event)">
                @for (c of clientes(); track c.idCliente) {
                  <option [ngValue]="c.idCliente">{{ c.apellidos }}, {{ c.nombres }}</option>
                }
              </select>
            </div>
            <div class="field"><label>Fecha de corte</label><input type="date" [(ngModel)]="gfc"></div>
          </div>
          @if (clienteActual(); as cl) {
            <p class="hint muted mt-s">Corte día {{ cl.diaCorte }} · Pago día {{ cl.diaPago }}. En compras en cuotas, la 1.ª cuota se factura en el corte del mes siguiente tras el período de gracia.</p>
          }
          <button class="btn btn-outline btn-block mt" [disabled]="genUno()" (click)="generarUno()">
            @if (genUno()) {
              <app-icon name="loader-2" iconClass="spin" /> Generando…
            } @else {
              <app-icon name="file-plus" /> Generar
            }
          </button>
        </div>
      </div>
    </div>

    <div class="card mt">
      <div class="card-head"><h3><span class="ico"><app-icon name="file-text" /></span>Listado</h3></div>
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-estados-table [lista]="lista()" [puedeCobrar]="true" />
      }
    </div>
  `,
})
export class EstadosComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  readonly lista = signal<EstadoCuenta[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly cargando = signal(true);
  readonly genPend = signal(false);
  readonly genUno = signal(false);

  fref = fmt.hoy();
  gfc = fmt.hoy();
  clienteId: number | null = null;

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const [est, clis] = await Promise.all([
        this.api.get<EstadoCuenta[]>(`/estados-cuenta?idTienda=${this.auth.idTienda()}`),
        this.api.get<Cliente[]>(`/clientes?idTienda=${this.auth.idTienda()}`),
      ]);
      this.lista.set(est);
      this.clientes.set(clis);
      if (!this.clienteId && clis.length) {
        this.onClienteChange(clis[0].idCliente);
      }
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando estados de cuenta', true);
    } finally {
      this.cargando.set(false);
    }
  }

  clienteActual(): Cliente | null {
    return this.clientes().find((c) => c.idCliente === this.clienteId) ?? null;
  }

  onClienteChange(id: number | null): void {
    this.clienteId = id;
    const cl = this.clienteActual();
    if (cl?.diaCorte) {
      const hoy = new Date();
      const y = hoy.getFullYear();
      const m = String(hoy.getMonth() + 1).padStart(2, '0');
      const d = String(cl.diaCorte).padStart(2, '0');
      this.gfc = `${y}-${m}-${d}`;
    }
  }

  async generarPendientes(): Promise<void> {
    this.genPend.set(true);
    try {
      const r = await this.api.post<EstadoCuenta[]>('/estados-cuenta/generar-pendientes', {
        idTienda: this.auth.idTienda(),
        fechaReferencia: this.fref,
      });
      this.ui.toast(r.length ? `${r.length} estado(s) de cuenta generado(s).` : 'No había cortes pendientes.');
      await this.cargar();
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al generar cortes', true);
    } finally {
      this.genPend.set(false);
    }
  }

  async generarUno(): Promise<void> {
    this.genUno.set(true);
    try {
      const r = await this.api.post<EstadoCuenta>('/estados-cuenta/generar', {
        idTienda: this.auth.idTienda(),
        idCliente: this.clienteId,
        fechaCorte: this.gfc,
      });
      this.ui.toast(`Estado de cuenta #${r.idEstadoCuenta} listo.`);
      await this.cargar();
      this.ui.verEstado(r.idEstadoCuenta, true);
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al generar estado', true);
    } finally {
      this.genUno.set(false);
    }
  }
}
