import { Component, effect, inject, signal } from '@angular/core';
import { Pago } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PagosTableComponent } from '../../shared/tables/pagos-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-mis-pagos',
  standalone: true,
  imports: [PageHeaderComponent, PagosTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Mi crédito > Mis pagos"
      titulo="Mis pagos"
      sub="Historial y distribución de cada pago." />
    <div class="card">
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-pagos-table [lista]="lista()" />
      }
    </div>
  `,
})
export class MisPagosComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  readonly lista = signal<Pago[]>([]);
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
      this.lista.set(await this.api.get<Pago[]>(`/pagos?idCliente=${id}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando pagos', true);
    } finally {
      this.cargando.set(false);
    }
  }
}
