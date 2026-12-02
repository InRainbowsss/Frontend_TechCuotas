import { Component, effect, inject, signal } from '@angular/core';
import { EstadoCuenta } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { EstadosTableComponent } from '../../shared/tables/estados-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-mis-estados',
  standalone: true,
  imports: [PageHeaderComponent, EstadosTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Mi crédito > Mis estados de cuenta"
      titulo="Mis estados de cuenta"
      sub="Montos a pagar en cada fecha de pago." />
    <div class="card">
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-estados-table [lista]="lista()" [puedeCobrar]="false" />
      }
    </div>
  `,
})
export class MisEstadosComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  readonly lista = signal<EstadoCuenta[]>([]);
  readonly cargando = signal(true);

  constructor() {
    effect(() => {
      const id = this.auth.idCliente();
      void this.cargar(id);
    });
  }

  private async cargar(id: number | null): Promise<void> {
    if (!id) {
      this.lista.set([]);
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    try {
      this.lista.set(await this.api.get<EstadoCuenta[]>(`/estados-cuenta?idCliente=${id}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando estados', true);
    } finally {
      this.cargando.set(false);
    }
  }
}
