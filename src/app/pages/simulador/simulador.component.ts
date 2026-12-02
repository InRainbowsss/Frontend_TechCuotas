import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PERIODOS, SimulacionResultado } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { CronogramaTableComponent } from '../../shared/cronograma-table/cronograma-table.component';

@Component({
  selector: 'app-simulador',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, CronogramaTableComponent],
  template: `
    <app-page-header
      crumb="Herramientas > Simulador"
      titulo="Simulador del método francés"
      sub="Resuelve un problema paso a paso. No guarda nada en la base de datos." />

    <div class="grid-2" style="grid-template-columns: 380px minmax(0,1fr)">
      <div class="card">
        <div class="card-head"><h3><span class="ico"><app-icon name="sliders-horizontal" /></span>Datos del problema</h3></div>
        <form class="card-body" (ngSubmit)="resolver()">
          <div class="form-grid">
            <div class="section-title">Operación</div>
            <div class="field"><label>Capital</label><input name="capital" type="number" step="0.01" [(ngModel)]="form.capital" required></div>
            <div class="field"><label>Moneda</label>
              <select name="moneda" [(ngModel)]="form.moneda"><option value="PEN">PEN</option><option value="USD">USD</option></select>
            </div>
            <div class="field full">
              <div class="radio-cards">
                <label><input type="radio" name="modalidadPago" value="CUOTAS" [(ngModel)]="form.modalidadPago"><b>Cuotas</b><small>Gracia total + francés</small></label>
                <label><input type="radio" name="modalidadPago" value="FIN_DE_MES" [(ngModel)]="form.modalidadPago"><b>Fin de mes</b><small>Pago único</small></label>
              </div>
            </div>
            @if (form.modalidadPago === 'CUOTAS') {
              <div class="field"><label>N.° de cuotas</label><input name="numeroCuotas" type="number" min="2" [(ngModel)]="form.numeroCuotas"></div>
            }
            <div class="field"><label>Fecha de compra</label><input name="fechaCompra" type="datetime-local" [(ngModel)]="form.fechaCompra"></div>

            <div class="section-title">Tasa</div>
            <div class="field"><label>Tipo</label>
              <select name="tipoTasa" [(ngModel)]="form.tipoTasa"><option value="NOMINAL">NOMINAL</option><option value="EFECTIVA">EFECTIVA</option></select>
            </div>
            <div class="field"><label>Tasa (%)</label><input name="tasa" type="number" step="0.0000001" [(ngModel)]="form.tasa" required></div>
            <div class="field"><label>Periodo</label>
              <select name="periodoTasa" [(ngModel)]="form.periodoTasa">
                @for (p of PERIODOS; track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
              </select>
            </div>
            @if (form.tipoTasa === 'NOMINAL') {
              <div class="field"><label>Capitalización</label>
                <select name="capitalizacionTasa" [(ngModel)]="form.capitalizacionTasa">
                  @for (p of PERIODOS.slice(1); track p) { <option [value]="p">{{ p.charAt(0) + p.slice(1).toLowerCase() }}</option> }
                </select>
              </div>
            }

            <div class="section-title">Ciclo</div>
            <div class="field"><label>Día de corte</label><input name="diaCorte" type="number" min="1" max="28" [(ngModel)]="form.diaCorte"></div>
            <div class="field"><label>Día de pago</label><input name="diaPago" type="number" min="1" max="28" [(ngModel)]="form.diaPago"></div>

            <div class="section-title">Mora (opcional)</div>
            <div class="field">
              <label>Tasa moratoria (%) <span class="tip" data-tip="TEA moratoria. Déjala vacía si no quieres calcular mora."><app-icon name="info" /></span></label>
              <input name="tasaMora" type="number" step="0.0000001" [(ngModel)]="form.tasaMora" placeholder="12">
            </div>
            <div class="field"><label>Fecha real de pago</label><input name="fechaPagoReal" type="datetime-local" [(ngModel)]="form.fechaPagoReal"></div>
          </div>
          <button class="btn btn-primary btn-block mt" type="submit" [disabled]="cargando()">
            @if (cargando()) {
              <app-icon name="loader-2" iconClass="spin" /> Calculando…
            } @else {
              <app-icon name="calculator" /> Resolver
            }
          </button>
        </form>
      </div>

      <div class="card">
        @if (res(); as r) {
          <div class="card-head">
            <h3><span class="ico"><app-icon name="sparkles" /></span>Solución</h3>
            <div class="grow"></div>
            <button type="button" class="btn btn-outline" (click)="imprimir()"><app-icon name="printer" /> Imprimir</button>
          </div>
          <div class="card-body">
            <div class="summary">
              <div><small>Fecha de corte</small><b>{{ fmt.fecha(r.fechaCorte) }}</b></div>
              <div><small>Fecha de pago</small><b>{{ fmt.fecha(r.fechaPago) }}</b></div>
              <div><small>Días de gracia</small><b>{{ r.diasGracia }}</b></div>
              <div><small>TEM</small><b>{{ fmt.pct(r.tem) }}</b></div>
              <div><small>TEA equivalente</small><b>{{ fmt.pct(r.tea) }}</b></div>
              <div><small>Tasa de gracia</small><b>{{ fmt.pct(r.tasaGracia) }}</b></div>
              @if (r.capitalCapitalizado) {
                <div><small>Capital capitalizado</small><b>{{ fmt.dinero(r.capitalCapitalizado, r.moneda) }}</b></div>
                <div class="gold"><small>Cuota fija</small><b>{{ fmt.dinero(r.cuotaFija, r.moneda) }}</b></div>
              } @else {
                <div><small>Interés compensatorio</small><b>{{ fmt.dinero(r.interesCompensatorio, r.moneda) }}</b></div>
                <div class="gold"><small>Total exigible</small><b>{{ fmt.dinero(r.totalExigible, r.moneda) }}</b></div>
              }
              <div><small>Total intereses</small><b>{{ fmt.dinero(r.totalIntereses, r.moneda) }}</b></div>
              <div class="gold"><small>Total pagado</small><b>{{ fmt.dinero(r.totalPagado, r.moneda) }}</b></div>
              <div><small>TCEA</small><b>{{ fmt.pct(r.tcea, 2) }}</b></div>
              @if (r.diasMora !== null && r.diasMora !== undefined) {
                <div><small>Días de mora</small><b>{{ r.diasMora }}</b></div>
                <div><small>Interés moratorio</small><b>{{ fmt.dinero(r.interesMoratorio, r.moneda) }}</b></div>
                <div class="gold"><small>Total con mora</small><b>{{ fmt.dinero(r.totalAPagarConMora, r.moneda) }}</b></div>
              }
            </div>
            <h3 class="mt" style="font-size:15px">Paso a paso</h3>
            <ol class="steps mt-s">
              @for (p of r.pasos; track $index) { <li>{{ p }}</li> }
            </ol>
            <h3 class="mt" style="font-size:15px">Cronograma</h3>
            <div class="mt-s"><app-cronograma-table [cuotas]="r.cronograma" [moneda]="r.moneda" /></div>
          </div>
        } @else {
          <div class="empty"><app-icon name="inbox" />Completa los datos y presiona Resolver. Los valores por defecto son el juego de prueba 2 del informe.</div>
        }
      </div>
    </div>
  `,
})
export class SimuladorComponent {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);
  readonly fmt = fmt;
  readonly PERIODOS = PERIODOS;

  readonly cargando = signal(false);
  readonly res = signal<SimulacionResultado | null>(null);

  form = {
    capital: 600,
    moneda: 'PEN' as 'PEN' | 'USD',
    modalidadPago: 'CUOTAS' as 'CUOTAS' | 'FIN_DE_MES',
    numeroCuotas: 3,
    fechaCompra: '2026-09-15T10:00',
    tipoTasa: 'NOMINAL' as 'NOMINAL' | 'EFECTIVA',
    tasa: 24,
    periodoTasa: 'ANUAL',
    capitalizacionTasa: 'MENSUAL',
    diaCorte: 20,
    diaPago: 26,
    tasaMora: null as number | null,
    fechaPagoReal: '',
  };

  async resolver(): Promise<void> {
    this.cargando.set(true);
    try {
      const d: Record<string, unknown> = {
        capital: Number(this.form.capital),
        moneda: this.form.moneda,
        modalidadPago: this.form.modalidadPago,
        numeroCuotas: this.form.modalidadPago === 'CUOTAS' ? Number(this.form.numeroCuotas) : null,
        fechaCompra: fmt.isoLocal(this.form.fechaCompra),
        tipoTasa: this.form.tipoTasa,
        tasa: Number(this.form.tasa) / 100,
        periodoTasa: this.form.periodoTasa,
        capitalizacionTasa: this.form.tipoTasa === 'NOMINAL' ? this.form.capitalizacionTasa : null,
        diaCorte: Number(this.form.diaCorte),
        diaPago: Number(this.form.diaPago),
        tasaMora: this.form.tasaMora !== null && String(this.form.tasaMora) !== '' ? Number(this.form.tasaMora) / 100 : null,
        fechaPagoReal: this.form.fechaPagoReal ? fmt.isoLocal(this.form.fechaPagoReal) : null,
      };
      if (d['tasaMora']) {
        d['tipoTasaMora'] = 'EFECTIVA';
        d['periodoTasaMora'] = 'ANUAL';
      }
      this.res.set(await this.api.post<SimulacionResultado>('/calculadora/simular', d));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error al simular', true);
    } finally {
      this.cargando.set(false);
    }
  }

  imprimir(): void {
    window.print();
  }
}
