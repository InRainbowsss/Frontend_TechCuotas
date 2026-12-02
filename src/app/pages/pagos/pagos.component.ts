import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EstadoCuenta, Liquidacion, MEDIOS, Pago } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PagosTableComponent } from '../../shared/tables/pagos-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-pagos',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, PagosTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Transacciones > Pagos"
      titulo="Registrar pago"
      sub="Solo se acepta el pago total exacto; se imputa por prelación." />

    <div class="grid-2">
      <div class="card">
        @if (liq(); as l) {
          <div class="card-head"><h3><span class="ico"><app-icon name="scale" /></span>Liquidación del estado #{{ l.idEstadoCuenta }}</h3></div>
          <div class="card-body">
            <div class="summary">
              <div><small>Fecha de pago pactada</small><b>{{ fmt.fecha(l.fechaPagoPactada) }}</b></div>
              <div><small>Días de mora</small><b>{{ l.diasMora }}</b></div>
              <div><small>Total exigible</small><b>{{ fmt.dinero(l.totalExigible) }}</b></div>
              <div><small>Interés moratorio</small><b>{{ fmt.dinero(l.interesMoratorio) }}</b></div>
              <div class="gold"><small>Total a pagar</small><b>{{ fmt.dinero(l.totalAPagar) }}</b></div>
            </div>
            <h3 class="mt" style="font-size:15px">
              Prelación del pago
              <span class="tip" data-tip="Orden de imputación: 1.° interés moratorio, 2.° interés compensatorio, 3.° capital.">
                <app-icon name="info" />
              </span>
            </h3>
            <div class="table-wrap mt-s">
              <table>
                <thead><tr><th>Concepto</th><th class="num">1.° Mora</th><th class="num">2.° Interés</th><th class="num">3.° Capital</th><th class="num">Total</th></tr></thead>
                <tbody>
                  @for (p of l.prelacion; track $index) {
                    <tr>
                      <td>Compra #{{ p.idCompra }}{{ p.numeroCuota ? ' · cuota ' + p.numeroCuota : ' · fin de mes' }}</td>
                      <td class="num">{{ fmt.dinero(p.montoMora) }}</td>
                      <td class="num">{{ fmt.dinero(p.montoCompensatorio) }}</td>
                      <td class="num">{{ fmt.dinero(p.montoCapital) }}</td>
                      <td class="num strong">{{ fmt.dinero(p.total) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <div class="empty"><app-icon name="inbox" />Elige un estado de cuenta y calcula el total a pagar.</div>
        }
      </div>

      <div class="card">
        <div class="card-head"><h3><span class="ico"><app-icon name="wallet" /></span>Datos del pago</h3></div>
        <form class="card-body" (ngSubmit)="registrarPago()">
          <div class="field">
            <label>Estado de cuenta</label>
            <select name="ec" [ngModel]="ecId()" (ngModelChange)="onSelectEc($event)" required>
              <option [ngValue]="null">Selecciona…</option>
              @for (e of porCobrar(); track e.idEstadoCuenta) {
                <option [ngValue]="e.idEstadoCuenta">
                  #{{ e.idEstadoCuenta }} · {{ e.nombreCliente }} · {{ fmt.dinero(e.totalExigible) }} ({{ e.estado.toLowerCase() }})
                </option>
              }
            </select>
          </div>
          <div class="field mt">
            <label>
              Fecha y hora del pago
              <span class="tip" data-tip="Si es posterior a la fecha de pago, se cobra interés moratorio por los días de atraso.">
                <app-icon name="info" />
              </span>
            </label>
            <input name="fpago" type="datetime-local" [min]="minFechaPago()" [max]="maxFechaPago()" [ngModel]="fpago()" (ngModelChange)="fpago.set($event); reset()">
          </div>
          <button type="button" class="btn btn-outline btn-block mt" [disabled]="calculando()" (click)="calcular()">
            @if (calculando()) {
              <app-icon name="loader-2" iconClass="spin" /> Calculando…
            } @else {
              <app-icon name="calculator" /> Calcular total a pagar
            }
          </button>
          <div class="field mt">
            <label>Monto a pagar</label>
            <input readonly [value]="liq() ? fmt.dinero(liq()!.totalAPagar) : ''" placeholder="Se completa al calcular">
          </div>
          <div class="form-grid mt">
            <div class="field">
              <label>Medio de pago</label>
              <select name="medio" [(ngModel)]="medio">
                @for (m of MEDIOS; track m) { <option [value]="m">{{ m.charAt(0) + m.slice(1).toLowerCase() }}</option> }
              </select>
            </div>
            <div class="field">
              <label>Comprobante</label>
              <input name="comp" [(ngModel)]="comprobante" placeholder="N.° operación / boleta">
            </div>
          </div>
          <button class="btn btn-gold btn-block mt" type="submit" [disabled]="!liq() || pagando()">
            @if (pagando()) {
              <app-icon name="loader-2" iconClass="spin" /> Registrando…
            } @else {
              <app-icon name="badge-check" /> Registrar pago
            }
          </button>
        </form>
      </div>
    </div>

    <div class="card mt">
      <div class="card-head"><h3><span class="ico"><app-icon name="history" /></span>Historial de pagos</h3></div>
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-pagos-table [lista]="historial()" />
      }
    </div>
  `,
})
export class PagosComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly route = inject(ActivatedRoute);
  readonly fmt = fmt;
  readonly MEDIOS = MEDIOS;

  readonly porCobrar = signal<EstadoCuenta[]>([]);
  readonly historial = signal<Pago[]>([]);
  readonly liq = signal<Liquidacion | null>(null);
  readonly cargando = signal(true);
  readonly calculando = signal(false);
  readonly pagando = signal(false);

  readonly ecId = signal<number | null>(null);
  readonly fpago = signal(fmt.ahoraLocal());
  medio = 'EFECTIVO';
  comprobante = '';

  async ngOnInit(): Promise<void> {
    const pre = Number(this.route.snapshot.queryParamMap.get('ec'));
    await this.cargar();
    if (pre) {
      this.onSelectEc(pre);
      await this.calcular();
    }
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const [estados, hist] = await Promise.all([
        this.api.get<EstadoCuenta[]>(`/estados-cuenta?idTienda=${this.auth.idTienda()}`),
        this.api.get<Pago[]>(`/pagos?idTienda=${this.auth.idTienda()}`),
      ]);
      this.porCobrar.set(estados.filter((e) => e.estado !== 'PAGADO'));
      this.historial.set(hist);
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando pagos', true);
    } finally {
      this.cargando.set(false);
    }
  }

  onSelectEc(id: number | null): void {
    this.ecId.set(id);
    this.reset();
    const ec = this.porCobrar().find((e) => e.idEstadoCuenta === id);
    if (ec && ec.fechaCorte > fmt.hoy()) {
      this.fpago.set(`${ec.fechaPago}T10:00`);
    }
  }

  minFechaPago(): string {
    const ec = this.porCobrar().find((e) => e.idEstadoCuenta === this.ecId());
    return ec?.fechaCorte ? `${ec.fechaCorte}T00:00` : '';
  }

  maxFechaPago(): string {
    const ec = this.porCobrar().find((e) => e.idEstadoCuenta === this.ecId());
    if (!ec?.fechaPago) return '';
    const d = new Date(`${ec.fechaPago}T00:00:00`);
    d.setDate(d.getDate() + 365);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}T23:59`;
  }

  reset(): void {
    this.liq.set(null);
  }

  async calcular(): Promise<void> {
    const id = this.ecId();
    if (!id) {
      this.ui.toast('Selecciona un estado de cuenta.', true);
      return;
    }
    this.calculando.set(true);
    try {
      const l = await this.api.get<Liquidacion>(
        `/estados-cuenta/${id}/liquidacion?fechaPagoReal=${fmt.isoLocal(this.fpago())}`
      );
      this.liq.set(l);
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al calcular liquidación', true);
    } finally {
      this.calculando.set(false);
    }
  }

  async registrarPago(): Promise<void> {
    const l = this.liq();
    if (!l || !this.ecId()) return;
    this.pagando.set(true);
    try {
      const r = await this.api.post<Pago>('/pagos', {
        idEstadoCuenta: this.ecId(),
        fechaPagoReal: fmt.isoLocal(this.fpago()),
        montoPagado: l.totalAPagar,
        medioPago: this.medio,
        comprobante: this.comprobante || null,
      });
      this.ui.toast(`Pago #${r.idPago} registrado. Estado de cuenta ${(r.estadoCuenta || '').toLowerCase()}.`);
      this.ecId.set(null);
      this.comprobante = '';
      this.liq.set(null);
      await this.cargar();
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al registrar pago', true);
    } finally {
      this.pagando.set(false);
    }
  }
}
