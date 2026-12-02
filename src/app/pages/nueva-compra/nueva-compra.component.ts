import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Cliente, Compra, Producto } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge/estado-badge.component';
import { ResumenCompraComponent } from '../../shared/resumen-compra/resumen-compra.component';
import { CronogramaTableComponent } from '../../shared/cronograma-table/cronograma-table.component';

interface CartItem {
  p: Producto;
  cant: number;
}

@Component({
  selector: 'app-nueva-compra',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, EstadoBadgeComponent, ResumenCompraComponent, CronogramaTableComponent],
  template: `
    <app-page-header
      crumb="Transacciones > Nueva compra"
      titulo="Nueva compra al crédito"
      sub="Registra la venta y genera su cronograma con el método francés." />

    @if (cargandoInit()) {
      <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando clientes y productos…</div>
    } @else {
      <div class="grid-2">
        <div>
          <div class="card">
            <div class="card-head"><h3><span class="ico"><app-icon name="user-round" /></span>1. Cliente</h3></div>
            <div class="card-body">
              <div class="field">
                <select [ngModel]="clienteId()" (ngModelChange)="onClienteChange($event)">
                  <option [ngValue]="null">Selecciona un cliente</option>
                  @for (c of clientes(); track c.idCliente) {
                    <option [ngValue]="c.idCliente">{{ c.apellidos }}, {{ c.nombres }} · DNI {{ c.dni }}</option>
                  }
                </select>
              </div>
              @if (clienteSeleccionado(); as c) {
                <div class="summary mt-s">
                  <div class="gold"><small>Disponible</small><b>{{ fmt.dinero(c.creditoDisponible, c.moneda) }}</b></div>
                  <div><small>Tasa</small><b>{{ fmt.pct(c.tasaInteres, 2) }}</b></div>
                  <div><small>Corte / pago</small><b>{{ c.diaCorte }} / {{ c.diaPago }}</b></div>
                  <div><small>Plazo máx.</small><b>{{ c.plazoMaximoMeses }} m</b></div>
                </div>
              }
            </div>
          </div>

          <div class="card mt">
            <div class="card-head"><h3><span class="ico"><app-icon name="package" /></span>2. Productos</h3></div>
            <div class="card-body">
              <div class="cart-row">
                <div class="field">
                  <label>Producto</label>
                  <select [(ngModel)]="productoId">
                    @for (p of productos(); track p.idProducto) {
                      <option [ngValue]="p.idProducto">{{ p.nombre }} — {{ fmt.dinero(p.precioCredito) }}</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label>Cantidad</label>
                  <input type="number" min="1" step="1" inputmode="numeric"
                         [(ngModel)]="cantidad"
                         (keydown)="soloEnteros($event)"
                         (paste)="pegarSoloEnteros($event)">
                </div>
                <button class="btn btn-outline" type="button" (click)="agregar()"><app-icon name="plus" /> Agregar</button>
              </div>
              <div class="mt">
                @if (carrito().length) {
                  <div class="table-wrap">
                    <table>
                      <thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th><th></th></tr></thead>
                      <tbody>
                        @for (i of carrito(); track i.p.idProducto; let k = $index) {
                          <tr>
                            <td>{{ i.p.nombre }}</td>
                            <td class="num">{{ i.cant }}</td>
                            <td class="num">{{ fmt.dinero(i.p.precioCredito) }}</td>
                            <td class="num">{{ fmt.dinero(i.cant * i.p.precioCredito) }}</td>
                            <td><button class="icon-btn" type="button" (click)="quitar(k)"><app-icon name="trash-2" /></button></td>
                          </tr>
                        }
                        <tr class="total"><td colspan="3">Total</td><td class="num">{{ fmt.dinero(totalCarrito()) }}</td><td></td></tr>
                      </tbody>
                    </table>
                  </div>
                } @else {
                  <div class="empty"><app-icon name="inbox" />Agrega productos a la compra.</div>
                }
              </div>
            </div>
          </div>

          @if (errorSim()) {
            <div class="card mt"><div class="card-body"><div class="notice bad"><app-icon name="circle-alert" /><div>{{ errorSim() }}</div></div></div></div>
          } @else if (resultado(); as r) {
            <div class="card mt">
              <div class="card-head">
                <h3><span class="ico"><app-icon name="sparkles" /></span>Resultado</h3>
                <div class="grow"></div>
                <app-estado-badge estado="SIMULACION" />
              </div>
              <div class="card-body">
                <app-resumen-compra [compra]="r" />
                @if (r.cronograma?.length) {
                  <div class="mt"><app-cronograma-table [cuotas]="r.cronograma!" [moneda]="r.moneda" /></div>
                }
              </div>
            </div>
          }
        </div>

        <div class="card">
          <div class="card-head"><h3><span class="ico"><app-icon name="settings-2" /></span>3. Condiciones</h3></div>
          <div class="card-body">
            <div class="field">
              <label>
                Modalidad
                <span class="tip" data-tip="Fin de mes: un solo pago en la fecha de pago. Cuotas: gracia total hasta la fecha de pago y luego cuotas fijas mensuales.">
                  <app-icon name="info" />
                </span>
              </label>
              <div class="radio-cards">
                <label><input type="radio" name="mod" value="CUOTAS" [ngModel]="modalidad()" (ngModelChange)="onModalidad($event)"><b>Cuotas</b><small>Método francés</small></label>
                <label><input type="radio" name="mod" value="FIN_DE_MES" [ngModel]="modalidad()" (ngModelChange)="onModalidad($event)"><b>Fin de mes</b><small>Pago único</small></label>
              </div>
            </div>
            @if (modalidad() === 'CUOTAS') {
              <div class="field mt">
                <label>Número de cuotas</label>
                <input type="number" min="2" [ngModel]="numeroCuotas()" (ngModelChange)="numeroCuotas.set($event); invalidar()">
                @if (clienteSeleccionado(); as c) {
                  <div class="hint">Máximo {{ c.plazoMaximoMeses }} cuotas para este cliente.</div>
                }
              </div>
            }
            <div class="field mt">
              <label>
                Fecha y hora de compra
                <span class="tip" data-tip="Define el ciclo: si es posterior a la hora de corte, la compra pasa al siguiente corte.">
                  <app-icon name="info" />
                </span>
              </label>
              <input type="datetime-local" [ngModel]="fechaCompra()" (ngModelChange)="fechaCompra.set($event); invalidar()">
            </div>
            <button class="btn btn-outline btn-block mt" type="button" [disabled]="calculando() || registrando()" (click)="calcular()">
              @if (calculando()) {
                <app-icon name="loader-2" iconClass="spin" /> Calculando…
              } @else {
                <app-icon name="calculator" /> Calcular cronograma
              }
            </button>
            <button class="btn btn-primary btn-block mt-s" type="button" [disabled]="!resultado() || registrando()" (click)="registrar()">
              @if (registrando()) {
                <app-icon name="loader-2" iconClass="spin" /> Registrando…
              } @else {
                <app-icon name="check" /> Registrar compra
              }
            </button>
            <p class="hint muted mt-s">Primero calcula para revisar el cronograma; luego registra.</p>
          </div>
        </div>
      </div>
    }
  `,
})
export class NuevaCompraComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  readonly fmt = fmt;

  readonly cargandoInit = signal(true);
  readonly calculando = signal(false);
  readonly registrando = signal(false);
  readonly clientes = signal<Cliente[]>([]);
  readonly productos = signal<Producto[]>([]);
  readonly carrito = signal<CartItem[]>([]);
  readonly clienteId = signal<number | null>(null);
  readonly modalidad = signal<'CUOTAS' | 'FIN_DE_MES'>('CUOTAS');
  readonly numeroCuotas = signal(3);
  readonly fechaCompra = signal(fmt.ahoraLocal());
  readonly resultado = signal<Compra | null>(null);
  readonly errorSim = signal<string | null>(null);

  productoId: number | null = null;
  cantidad = 1;

  readonly clienteSeleccionado = computed(() =>
    this.clientes().find((c) => c.idCliente === this.clienteId()) ?? null
  );
  readonly totalCarrito = computed(() =>
    this.carrito().reduce((s, i) => s + i.cant * i.p.precioCredito, 0)
  );

  async ngOnInit(): Promise<void> {
    try {
      const [clis, prods] = await Promise.all([
        this.api.get<Cliente[]>(`/clientes?idTienda=${this.auth.idTienda()}`),
        this.api.get<Producto[]>(`/productos?idTienda=${this.auth.idTienda()}&soloActivos=true`),
      ]);
      this.clientes.set(clis.filter((c) => c.estado));
      this.productos.set(prods);
      if (prods.length) this.productoId = prods[0].idProducto;
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando datos', true);
    } finally {
      this.cargandoInit.set(false);
    }
  }

  invalidar(): void {
    this.resultado.set(null);
    this.errorSim.set(null);
  }

  onClienteChange(id: number | null): void {
    this.clienteId.set(id);
    this.invalidar();
  }

  onModalidad(mod: 'CUOTAS' | 'FIN_DE_MES'): void {
    this.modalidad.set(mod);
    this.invalidar();
  }

  /** Bloquea separadores decimales, notación científica y signos en el campo Cantidad. */
  soloEnteros(e: KeyboardEvent): void {
    if (['.', ',', 'e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  }

  /** Solo permite pegar texto compuesto únicamente por dígitos. */
  pegarSoloEnteros(e: ClipboardEvent): void {
    const texto = e.clipboardData?.getData('text') ?? '';
    if (!/^\d+$/.test(texto.trim())) {
      e.preventDefault();
    }
  }

  agregar(): void {
    const p = this.productos().find((x) => x.idProducto === this.productoId);
    const cant = Number(this.cantidad);
    if (!p) {
      this.ui.toast('Elige un producto.', true);
      return;
    }
    if (!Number.isInteger(cant) || cant < 1) {
      this.ui.toast('La cantidad debe ser un número entero mayor a 0.', true);
      return;
    }
    this.carrito.update((list) => {
      const idx = list.findIndex((i) => i.p.idProducto === p.idProducto);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = { ...copy[idx], cant: copy[idx].cant + cant };
        return copy;
      }
      return [...list, { p, cant }];
    });
    this.invalidar();
  }

  quitar(idx: number): void {
    this.carrito.update((list) => list.filter((_, i) => i !== idx));
    this.invalidar();
  }

  private dto() {
    return {
      idTienda: this.auth.idTienda(),
      idCliente: this.clienteId(),
      fechaCompra: fmt.isoLocal(this.fechaCompra()),
      modalidadPago: this.modalidad(),
      numeroCuotas: Number(this.numeroCuotas()),
      items: this.carrito().map((i) => ({ idProducto: i.p.idProducto, cantidad: i.cant })),
    };
  }

  async calcular(): Promise<void> {
    this.calculando.set(true);
    this.errorSim.set(null);
    try {
      this.resultado.set(await this.api.post<Compra>('/compras/previsualizar', this.dto()));
    } catch (e) {
      this.resultado.set(null);
      this.errorSim.set(e instanceof Error ? e.message : 'Error al calcular');
    } finally {
      this.calculando.set(false);
    }
  }

  async registrar(): Promise<void> {
    this.registrando.set(true);
    try {
      const r = await this.api.post<Compra>('/compras', this.dto());
      this.ui.toast(`Compra #${r.idCompra} registrada correctamente.`);
      await this.router.navigateByUrl('/compras');
      if (r.idCompra) setTimeout(() => this.ui.verCompra(r.idCompra!), 250);
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al registrar compra', true);
    } finally {
      this.registrando.set(false);
    }
  }
}
