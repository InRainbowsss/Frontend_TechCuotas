import { Component, effect, inject, signal } from '@angular/core';
import { Compra } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { ComprasTableComponent } from '../../shared/tables/compras-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-mis-compras',
  standalone: true,
  imports: [PageHeaderComponent, ComprasTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Mi crédito > Mis compras"
      titulo="Mis compras"
      sub="Toca el ojo para ver tu cronograma." />
    <div class="card">
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-compras-table [lista]="lista()" />
      }
    </div>
  `,
})
export class MisComprasComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  readonly lista = signal<Compra[]>([]);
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
      this.lista.set(await this.api.get<Compra[]>(`/compras?idCliente=${id}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando compras', true);
    } finally {
      this.cargando.set(false);
    }
  }
}
