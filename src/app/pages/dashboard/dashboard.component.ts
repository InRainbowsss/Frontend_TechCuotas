import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardTienda } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { KpiCardComponent } from '../../shared/kpi-card/kpi-card.component';
import { EstadosTableComponent } from '../../shared/tables/estados-table.component';
import { CuotasTableComponent } from '../../shared/tables/cuotas-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, KpiCardComponent, EstadosTableComponent, CuotasTableComponent, IconComponent],
  template: `
    @if (cargando()) {
      <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
    } @else if (error()) {
      <div class="notice bad"><app-icon name="circle-alert" /><div>{{ error() }}</div></div>
    } @else if (d(); as data) {
      <app-page-header
        crumb="Principal > Dashboard"
        [titulo]="'Hola, ' + primerNombre()"
        [sub]="'Resumen de ' + data.nombreTienda + ' al ' + fmt.fecha(data.fecha) + '.'">
        <a class="btn btn-gold" routerLink="/nueva-compra"><app-icon name="shopping-cart" /> Nueva compra</a>
      </app-page-header>

      <div class="grid-cols">
        <app-kpi-card icono="trending-up" label="Ventas al crédito del mes" [valor]="fmt.dinero(data.ventasMes)" [sub]="data.comprasVigentes + ' compras vigentes'" tip="Suma de compras a crédito registradas en el mes actual (sin anuladas)." />
        <app-kpi-card icono="hand-coins" label="Cobrado en el mes" [valor]="fmt.dinero(data.cobradoMes)" [sub]="data.estadosPagados + ' estados pagados'" tip="Total de pagos recibidos en el mes (incluye capital, intereses y mora)." />
        <app-kpi-card icono="credit-card" label="Crédito utilizado" [valor]="fmt.dinero(data.creditoUtilizado)" [sub]="'de ' + fmt.dinero(data.lineaOtorgada) + ' otorgados'" [barra]="uso()" tip="Capital pendiente de pago respecto al límite total otorgado a tus clientes." />
        <app-kpi-card icono="users" label="Clientes activos" [valor]="data.clientesActivos" [sub]="data.estadosVencidos + ' estado(s) vencido(s)'" tip="Clientes habilitados para comprar al crédito y estados de cuenta vencidos." />
      </div>

      <div class="card mt">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="file-text" /></span>Estados de cuenta por cobrar</h3>
          <div class="grow"></div>
          <a class="btn btn-outline" routerLink="/estados">Ver todos</a>
        </div>
        <app-estados-table [lista]="data.estadosPorCobrar" [puedeCobrar]="true" />
      </div>

      <div class="grid-half mt">
        <div class="card">
          <div class="card-head"><h3><span class="ico"><app-icon name="calendar-clock" /></span>Próximas cuotas</h3></div>
          <app-cuotas-table [lista]="data.proximasCuotas" [vencidas]="false" />
        </div>
        <div class="card">
          <div class="card-head"><h3><span class="ico"><app-icon name="alarm-clock" /></span>Cuotas vencidas</h3></div>
          <app-cuotas-table [lista]="data.cuotasVencidas" [vencidas]="true" />
        </div>
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly ui = inject(UiService);
  readonly fmt = fmt;

  readonly d = signal<DashboardTienda | null>(null);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly primerNombre = computed(() => (this.auth.sesion()?.nombresCompletos || '').split(' ')[0]);
  readonly uso = computed(() => {
    const data = this.d();
    if (!data || data.lineaOtorgada <= 0) return 0;
    return (data.creditoUtilizado / data.lineaOtorgada) * 100;
  });

  async ngOnInit(): Promise<void> {
    this.cargando.set(true);
    try {
      this.d.set(await this.api.get<DashboardTienda>(`/dashboard/tienda/${this.auth.idTienda()}`));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Error cargando dashboard');
    } finally {
      this.cargando.set(false);
    }
  }
}
