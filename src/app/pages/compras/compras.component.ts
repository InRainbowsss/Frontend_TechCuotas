import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Compra } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { ComprasTableComponent } from '../../shared/tables/compras-table.component';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ComprasTableComponent, IconComponent],
  template: `
    <app-page-header
      crumb="Transacciones > Compras"
      titulo="Compras al crédito"
      sub="Historial de ventas con su cronograma.">
      <a class="btn btn-gold" routerLink="/nueva-compra"><app-icon name="plus" /> Nueva compra</a>
    </app-page-header>

    <div class="card">
      @if (cargando()) {
        <div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div>
      } @else {
        <app-compras-table [lista]="lista()" />
        <div class="card-foot">Mostrando {{ lista().length }} compra(s)</div>
      }
    </div>
  `,
})
export class ComprasComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  readonly lista = signal<Compra[]>([]);
  readonly cargando = signal(true);

  async ngOnInit(): Promise<void> {
    try {
      this.lista.set(await this.api.get<Compra[]>(`/compras?idTienda=${this.auth.idTienda()}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando compras', true);
    } finally {
      this.cargando.set(false);
    }
  }
}
