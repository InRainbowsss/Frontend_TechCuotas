import { Component, computed, effect, inject, signal } from '@angular/core';
import { DashboardCliente } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { KpiCardComponent } from '../../shared/kpi-card/kpi-card.component';
import { EstadosTableComponent } from '../../shared/tables/estados-table.component';
import { CuotasTableComponent } from '../../shared/tables/cuotas-table.component';
import { PagosTableComponent } from '../../shared/tables/pagos-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-mi-cuenta',
  standalone: true,
  imports: [PageHeaderComponent, KpiCardComponent, EstadosTableComponent, CuotasTableComponent, PagosTableComponent, IconComponent],
  template: `
    @if (!auth.idCliente()) {
      <div class="empty"><app-icon name="inbox" />Tu usuario aún no está vinculado a una tienda.</div>
    } @else if (cargando()) {
      <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
    } @else if (error()) {
      <div class="notice bad"><app-icon name="circle-alert" /><div>{{ error() }}</div></div>
    } @else if (r(); as data) {
      <app-page-header
        crumb="Mi crédito > Mi cuenta"
        [titulo]="'Hola, ' + data.nombreCliente.split(' ')[0]"
        [sub]="'Tu línea de crédito en ' + data.nombreTienda + '.'" />

      <div class="grid-cols">
        <app-kpi-card icono="wallet" label="Crédito disponible" [valor]="fmt.dinero(data.creditoDisponible, data.moneda)" [sub]="'Línea de ' + fmt.dinero(data.limiteCredito, data.moneda)" [barra]="100 - uso()" tip="Monto que aún puedes usar en nuevas compras al crédito en esta tienda." />
        <app-kpi-card icono="credit-card" label="Crédito utilizado" [valor]="fmt.dinero(data.creditoUtilizado, data.moneda)" [sub]="uso().toFixed(0) + ' % de tu línea'" tip="Capital pendiente de tus compras vigentes a fin de mes y en cuotas." />
        <app-kpi-card icono="calendar" label="Próxima fecha de pago" [valor]="fmt.fecha(data.proximaFechaPago)" sub="Paga a tiempo y evita la mora" tip="Fecha pactada para cancelar tu estado de cuenta o próxima cuota sin mora." />
        <app-kpi-card icono="shopping-bag" label="Compras activas" [valor]="data.comprasActivas" tip="Cantidad de compras vigentes o vencidas con saldo pendiente." />
      </div>

      <div class="card mt">
        <div class="card-head"><h3><span class="ico"><app-icon name="file-text" /></span>Por pagar</h3></div>
        <app-estados-table [lista]="data.estadosPorPagar" [puedeCobrar]="false" />
      </div>

      <div class="grid-half mt">
        <div class="card">
          <div class="card-head"><h3><span class="ico"><app-icon name="calendar-clock" /></span>Próximas cuotas</h3></div>
          <app-cuotas-table [lista]="data.proximasCuotas" [vencidas]="false" />
        </div>
        <div class="card">
          <div class="card-head"><h3><span class="ico"><app-icon name="history" /></span>Últimos pagos</h3></div>
          <app-pagos-table [lista]="data.ultimosPagos" [filtrable]="false" />
        </div>
      </div>
    }
  `,
})
export class MiCuentaComponent {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly fmt = fmt;

  readonly r = signal<DashboardCliente | null>(null);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly uso = computed(() => {
    const data = this.r();
    return data && data.limiteCredito ? (data.creditoUtilizado / data.limiteCredito) * 100 : 0;
  });

  constructor() {
    effect(() => {
      const id = this.auth.idCliente();
      void this.cargar(id);
    });
  }

  private async cargar(id: number | null): Promise<void> {
    if (!id) {
      this.r.set(null);
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    try {
      this.r.set(await this.api.get<DashboardCliente>(`/dashboard/cliente/${id}`));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Error cargando cuenta');
    } finally {
      this.cargando.set(false);
    }
  }
}
