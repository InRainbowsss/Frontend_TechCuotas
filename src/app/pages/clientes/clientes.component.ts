import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, PERIODOS } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge/estado-badge.component';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, EstadoBadgeComponent],
  template: `
    <app-page-header
      crumb="Principal > Clientes"
      titulo="Clientes"
      sub="Vecinos con línea de crédito y sus condiciones." />

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="users" /></span>Cartera de clientes</h3>
          <div class="grow"></div>
          <div class="toolbar">
            <div class="search-sm">
              <app-icon name="search" />
              <input [value]="filtro()" (input)="filtro.set($any($event.target).value)" placeholder="Buscar…">
            </div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Cliente</th><th class="num">Límite</th><th>Disponible</th><th>Tasa</th><th>Ciclo</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              @if (cargando()) {
                <tr><td colspan="7"><div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div></td></tr>
              } @else if (filtrados().length) {
                @for (c of filtrados(); track c.idCliente) {
                  <tr [class.editing]="editId() === c.idCliente">
                    <td>
                      <span class="strong">{{ c.nombres }} {{ c.apellidos }}</span>
                      <small>DNI {{ c.dni }}{{ c.username ? ' · @' + c.username : '' }}</small>
                    </td>
                    <td class="num">{{ fmt.dinero(c.limiteCredito, c.moneda) }}</td>
                    <td>
                      <b class="tnum">{{ fmt.dinero(c.creditoDisponible, c.moneda) }}</b>
                      <div class="bar" style="width:120px"><i [style.width.%]="c.limiteCredito ? (c.creditoUtilizado / c.limiteCredito) * 100 : 0"></i></div>
                    </td>
                    <td>
                      {{ c.tipoTasa === 'NOMINAL' ? 'TN' : 'TE' }} {{ c.periodoTasa.slice(0, 1) + c.periodoTasa.slice(1).toLowerCase() }} {{ fmt.pct(c.tasaInteres, 2) }}
                      <small>Mora {{ fmt.pct(c.tasaMora, 2) }}</small>
                    </td>
                    <td>Corte {{ c.diaCorte }} · Pago {{ c.diaPago }}<small>Máx. {{ c.plazoMaximoMeses }} meses</small></td>
                    <td><app-estado-badge [estado]="c.estado" /></td>
                    <td>
                      <div class="actions">
                        <button class="icon-btn" title="Editar" (click)="editar(c)"><app-icon name="pencil" /></button>
                        <button class="icon-btn" [title]="c.estado ? 'Desactivar' : 'Activar'" (click)="toggleEstado(c)">
                          <app-icon [name]="c.estado ? 'toggle-right' : 'toggle-left'" />
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              } @else {
                <tr><td colspan="7"><div class="empty"><app-icon name="inbox" />No hay registros todavía.</div></td></tr>
              }
            </tbody>
          </table>
        </div>
        <div class="card-foot"><span>Mostrando {{ filtrados().length }} de {{ clientes().length }} registro(s)</span></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="user-plus" /></span>{{ editId() ? 'Editar cliente' : 'Nuevo cliente' }}</h3>
        </div>
        <form class="card-body" (ngSubmit)="guardar()">
          <div class="form-grid">
            <div class="section-title">Datos personales</div>
            <div class="field"><label>DNI</label><input name="dni" maxlength="8" [(ngModel)]="form.dni" required></div>
            <div class="field"><label>Teléfono</label><input name="telefono" [(ngModel)]="form.telefono"></div>
            <div class="field"><label>Nombres</label><input name="nombres" [(ngModel)]="form.nombres" required></div>
            <div class="field"><label>Apellidos</label><input name="apellidos" [(ngModel)]="form.apellidos" required></div>
            <div class="field full"><label>Dirección</label><input name="direccion" [(ngModel)]="form.direccion"></div>

            <div class="section-title">Línea de crédito</div>
            <div class="field"><label>Moneda</label>
              <select name="moneda" [(ngModel)]="form.moneda"><option value="PEN">Soles (PEN)</option><option value="USD">Dólares (USD)</option></select>
            </div>
            <div class="field">
              <label>Límite de crédito <span class="tip" data-tip="Monto máximo que el cliente puede deber a la vez."><app-icon name="info" /></span></label>
              <input name="limiteCredito" type="number" step="0.01" min="1" [(ngModel)]="form.limiteCredito" required>
            </div>

            <div class="section-title">Tasa compensatoria</div>
            <div class="field">
              <label>Tipo de tasa <span class="tip" data-tip="EFECTIVA: ya incluye la capitalización. NOMINAL: requiere indicar cada cuánto se capitaliza."><app-icon name="info" /></span></label>
              <select name="tipoTasa" [(ngModel)]="form.tipoTasa"><option value="EFECTIVA">Efectiva</option><option value="NOMINAL">Nominal</option></select>
            </div>
            <div class="field">
              <label>Tasa (%) <span class="tip" data-tip="Escríbela en porcentaje. Ej.: 24 = 24 %."><app-icon name="info" /></span></label>
              <input name="tasaInteres" type="number" step="0.0000001" min="0" [(ngModel)]="form.tasaInteres" required>
            </div>
            <div class="field"><label>Periodo</label>
              <select name="periodoTasa" [(ngModel)]="form.periodoTasa">
                @for (p of PERIODOS; track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
              </select>
            </div>
            @if (form.tipoTasa === 'NOMINAL') {
              <div class="field">
                <label>Capitalización <span class="tip" data-tip="Solo para tasas nominales: periodo en que se capitalizan los intereses."><app-icon name="info" /></span></label>
                <select name="capitalizacionTasa" [(ngModel)]="form.capitalizacionTasa">
                  <option value="">—</option>
                  @for (p of PERIODOS.slice(1); track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
                </select>
              </div>
            }

            <div class="section-title">Tasa moratoria</div>
            <div class="field"><label>Tipo de tasa</label>
              <select name="tipoTasaMora" [(ngModel)]="form.tipoTasaMora"><option value="EFECTIVA">Efectiva</option><option value="NOMINAL">Nominal</option></select>
            </div>
            <div class="field"><label>Tasa moratoria (%)</label><input name="tasaMora" type="number" step="0.0000001" min="0" [(ngModel)]="form.tasaMora"></div>
            <div class="field"><label>Periodo</label>
              <select name="periodoTasaMora" [(ngModel)]="form.periodoTasaMora">
                @for (p of PERIODOS; track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
              </select>
            </div>
            @if (form.tipoTasaMora === 'NOMINAL') {
              <div class="field"><label>Capitalización</label>
                <select name="capitalizacionMora" [(ngModel)]="form.capitalizacionMora">
                  <option value="">—</option>
                  @for (p of PERIODOS.slice(1); track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
                </select>
              </div>
            }

            <div class="section-title">Ciclo de facturación</div>
            <div class="field">
              <label>Día de corte <span class="tip" data-tip="Día del mes en que se cierra el ciclo y se genera el estado de cuenta (1–28)."><app-icon name="info" /></span></label>
              <input name="diaCorte" type="number" min="1" max="28" [(ngModel)]="form.diaCorte" required>
            </div>
            <div class="field">
              <label>Hora de corte <span class="tip" data-tip="Compras después de esta hora pasan al ciclo siguiente."><app-icon name="info" /></span></label>
              <input name="horaCorte" type="time" step="1" [(ngModel)]="form.horaCorte">
            </div>
            <div class="field">
              <label>Día de pago <span class="tip" data-tip="Si es mayor que el día de corte, se paga el mismo mes; si no, el mes siguiente."><app-icon name="info" /></span></label>
              <input name="diaPago" type="number" min="1" max="28" [(ngModel)]="form.diaPago" required>
            </div>
            <div class="field">
              <label>Plazo máximo (meses) <span class="tip" data-tip="Número máximo de cuotas permitido."><app-icon name="info" /></span></label>
              <input name="plazoMaximoMeses" type="number" min="1" max="360" [(ngModel)]="form.plazoMaximoMeses" required>
            </div>

            <div class="section-title">Cuenta de acceso (opcional)</div>
            <div class="field"><label>Usuario</label><input name="username" [(ngModel)]="form.username" placeholder="Para que vea 'Mi cuenta'"></div>
            <div class="field"><label>Contraseña</label><input name="password" type="password" [(ngModel)]="form.password"></div>
            <div class="field full"><label>Email</label><input name="email" type="email" [(ngModel)]="form.email"></div>
            <div class="field full"><label>Estado</label>
              <select name="estado" [(ngModel)]="form.estado"><option [ngValue]="true">Activa</option><option [ngValue]="false">Inactiva</option></select>
            </div>
          </div>
          <button class="btn btn-primary btn-block mt" type="submit" [disabled]="guardando()">
            @if (guardando()) {
              <app-icon name="loader-2" iconClass="spin" /> Procesando…
            } @else {
              <app-icon name="save" /> {{ editId() ? 'Actualizar' : 'Guardar' }}
            }
          </button>
          <div class="btn-row">
            <button type="button" class="btn btn-outline" (click)="limpiar()">Cancelar</button>
            <button type="button" class="btn btn-ghost-bad" (click)="limpiar()"><app-icon name="eraser" /> Limpiar</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ClientesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  readonly fmt = fmt;
  readonly PERIODOS = PERIODOS;

  readonly clientes = signal<Cliente[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly editId = signal<number | null>(null);
  readonly filtro = signal('');

  form = this.vacio();

  readonly filtrados = computed(() => {
    const q = (this.filtro() || this.ui.searchQuery()).trim().toLowerCase();
    const list = this.clientes();
    if (!q) return list;
    return list.filter((c) =>
      [c.dni, c.nombres, c.apellidos, c.username].some((v) => (v || '').toLowerCase().includes(q))
    );
  });

  private vacio() {
    return {
      dni: '',
      telefono: '',
      nombres: '',
      apellidos: '',
      direccion: '',
      moneda: 'PEN' as 'PEN' | 'USD',
      limiteCredito: null as number | null,
      tipoTasa: 'EFECTIVA' as 'EFECTIVA' | 'NOMINAL',
      tasaInteres: null as number | null,
      periodoTasa: 'ANUAL',
      capitalizacionTasa: '',
      tipoTasaMora: 'EFECTIVA' as 'EFECTIVA' | 'NOMINAL',
      tasaMora: null as number | null,
      periodoTasaMora: 'ANUAL',
      capitalizacionMora: '',
      diaCorte: null as number | null,
      horaCorte: '23:59:59',
      diaPago: null as number | null,
      plazoMaximoMeses: null as number | null,
      username: '',
      password: '',
      email: '',
      estado: true,
    };
  }

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.clientes.set(await this.api.get<Cliente[]>(`/clientes?idTienda=${this.auth.idTienda()}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando clientes', true);
    } finally {
      this.cargando.set(false);
    }
  }

  editar(c: Cliente): void {
    this.editId.set(c.idCliente);
    this.form = {
      dni: c.dni,
      telefono: c.telefono || '',
      nombres: c.nombres,
      apellidos: c.apellidos,
      direccion: c.direccion || '',
      moneda: c.moneda,
      limiteCredito: c.limiteCredito,
      tipoTasa: c.tipoTasa,
      tasaInteres: +(Number(c.tasaInteres) * 100).toFixed(7),
      periodoTasa: c.periodoTasa,
      capitalizacionTasa: c.capitalizacionTasa || '',
      tipoTasaMora: c.tipoTasaMora,
      tasaMora: c.tasaMora !== null && c.tasaMora !== undefined ? +(Number(c.tasaMora) * 100).toFixed(7) : null,
      periodoTasaMora: c.periodoTasaMora,
      capitalizacionMora: c.capitalizacionMora || '',
      diaCorte: c.diaCorte,
      horaCorte: c.horaCorte || '23:59:59',
      diaPago: c.diaPago,
      plazoMaximoMeses: c.plazoMaximoMeses,
      username: c.username || '',
      password: '',
      email: c.email || '',
      estado: c.estado,
    };
  }

  limpiar(): void {
    this.editId.set(null);
    this.form = this.vacio();
  }

  async toggleEstado(c: Cliente): Promise<void> {
    try {
      await this.api.patch(`/clientes/${c.idCliente}/estado`, { estado: !c.estado });
      this.ui.toast('Estado actualizado.');
      await this.cargar();
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al actualizar estado', true);
    }
  }

  async guardar(): Promise<void> {
    this.guardando.set(true);
    try {
      const id = this.editId();
      const hc = this.form.horaCorte;
      const dto = {
        idTienda: this.auth.idTienda(),
        dni: this.form.dni.trim(),
        telefono: this.form.telefono || null,
        nombres: this.form.nombres.trim(),
        apellidos: this.form.apellidos.trim(),
        direccion: this.form.direccion || null,
        moneda: this.form.moneda,
        limiteCredito: Number(this.form.limiteCredito),
        tipoTasa: this.form.tipoTasa,
        tasaInteres: Number(this.form.tasaInteres) / 100,
        periodoTasa: this.form.periodoTasa,
        capitalizacionTasa: this.form.tipoTasa === 'NOMINAL' && this.form.capitalizacionTasa ? this.form.capitalizacionTasa : null,
        tipoTasaMora: this.form.tipoTasaMora,
        tasaMora: this.form.tasaMora !== null && String(this.form.tasaMora) !== '' ? Number(this.form.tasaMora) / 100 : null,
        periodoTasaMora: this.form.periodoTasaMora,
        capitalizacionMora: this.form.tipoTasaMora === 'NOMINAL' && this.form.capitalizacionMora ? this.form.capitalizacionMora : null,
        diaCorte: Number(this.form.diaCorte),
        horaCorte: hc && hc.length === 5 ? hc + ':00' : hc || null,
        diaPago: Number(this.form.diaPago),
        plazoMaximoMeses: Number(this.form.plazoMaximoMeses),
        username: this.form.username || null,
        password: this.form.password || null,
        email: this.form.email || null,
        estado: this.form.estado,
      };
      if (id) await this.api.put(`/clientes/${id}`, dto);
      else await this.api.post('/clientes', dto);
      this.ui.toast(id ? 'Registro actualizado.' : 'Registro creado.');
      this.limpiar();
      await this.cargar();
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al guardar', true);
    } finally {
      this.guardando.set(false);
    }
  }
}
