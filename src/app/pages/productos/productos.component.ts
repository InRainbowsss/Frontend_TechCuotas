import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Producto } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge/estado-badge.component';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, EstadoBadgeComponent],
  template: `
    <app-page-header
      crumb="Principal > Productos y servicios"
      titulo="Productos y servicios"
      sub="Catálogo con precio al contado y precio de crédito." />

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="package" /></span>Catálogo</h3>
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
              <tr><th>Código</th><th>Producto</th><th class="num">Contado</th><th class="num">Crédito</th><th>Modalidades</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              @if (cargando()) {
                <tr><td colspan="7"><div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div></td></tr>
              } @else if (filtrados().length) {
                @for (p of filtrados(); track p.idProducto) {
                  <tr [class.editing]="editId() === p.idProducto">
                    <td>{{ p.codigo }}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px">
                        @if (p.imagenUrl) {
                          <img [src]="p.imagenUrl" [alt]="p.nombre" (error)="$any($event.target).style.display='none'" style="width:36px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0;border:1px solid var(--border)">
                        }
                        <div><span class="strong">{{ p.nombre }}</span><small>{{ p.marca || '' }} {{ p.unidadMedida }}</small></div>
                      </div>
                    </td>
                    <td class="num">{{ fmt.dinero(p.precioContado) }}</td>
                    <td class="num"><b>{{ fmt.dinero(p.precioCredito) }}</b></td>
                    <td>
                      @if (p.permiteFinMes) { <span class="badge b-info">Fin de mes</span> }
                      @if (p.permiteCuotas) { <span class="badge b-gold">Cuotas</span> }
                    </td>
                    <td><app-estado-badge [estado]="p.estado" /></td>
                    <td>
                      <div class="actions">
                        <button class="icon-btn" title="Editar" (click)="editar(p)"><app-icon name="pencil" /></button>
                        <button class="icon-btn" [title]="p.estado ? 'Desactivar' : 'Activar'" (click)="toggleEstado(p)">
                          <app-icon [name]="p.estado ? 'toggle-right' : 'toggle-left'" />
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
        <div class="card-foot"><span>Mostrando {{ filtrados().length }} de {{ productos().length }} registro(s)</span></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="package-plus" /></span>{{ editId() ? 'Editar producto' : 'Nuevo producto' }}</h3>
        </div>
        <form class="card-body" (ngSubmit)="guardar()">
          <div class="form-grid">
            <div class="field"><label>Código</label><input name="codigo" [(ngModel)]="form.codigo" required></div>
            <div class="field"><label>Unidad</label>
              <select name="unidadMedida" [(ngModel)]="form.unidadMedida">
                @for (u of unidades; track u) { <option [value]="u">{{ u.charAt(0) + u.slice(1).toLowerCase() }}</option> }
              </select>
            </div>
            <div class="field full"><label>Nombre</label><input name="nombre" [(ngModel)]="form.nombre" required></div>
            <div class="field full"><label>Descripción</label><input name="descripcion" [(ngModel)]="form.descripcion" required></div>
            <div class="field"><label>Marca</label><input name="marca" [(ngModel)]="form.marca"></div>
            <div class="field"><label>Proveedor</label><input name="proveedor" [(ngModel)]="form.proveedor"></div>
            <div class="field"><label>Precio contado</label><input name="precioContado" type="number" step="0.01" min="0.01" [(ngModel)]="form.precioContado" required></div>
            <div class="field">
              <label>Precio crédito <span class="tip" data-tip="Precio que se cobra al vender al crédito."><app-icon name="info" /></span></label>
              <input name="precioCredito" type="number" step="0.01" min="0.01" [(ngModel)]="form.precioCredito" required>
            </div>
            <label class="check"><input type="checkbox" name="permiteFinMes" [(ngModel)]="form.permiteFinMes"> Permite fin de mes</label>
            <label class="check"><input type="checkbox" name="permiteCuotas" [(ngModel)]="form.permiteCuotas"> Permite cuotas</label>
            <div class="field full"><label>URL de imagen</label><input name="imagenUrl" [(ngModel)]="form.imagenUrl" placeholder="https://…"></div>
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
export class ProductosComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  readonly fmt = fmt;
  readonly unidades = ['UNIDAD', 'KG', 'LITRO', 'PAQUETE', 'CAJA', 'SERVICIO'];

  readonly productos = signal<Producto[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly editId = signal<number | null>(null);
  readonly filtro = signal('');

  form = this.vacio();

  readonly filtrados = computed(() => {
    const q = (this.filtro() || this.ui.searchQuery()).trim().toLowerCase();
    const list = this.productos();
    if (!q) return list;
    return list.filter((p) =>
      [p.codigo, p.nombre, p.marca, p.unidadMedida].some((v) => (v || '').toLowerCase().includes(q))
    );
  });

  private vacio() {
    return {
      codigo: '',
      unidadMedida: 'UNIDAD',
      nombre: '',
      descripcion: '',
      marca: '',
      proveedor: '',
      precioContado: null as number | null,
      precioCredito: null as number | null,
      permiteFinMes: true,
      permiteCuotas: true,
      imagenUrl: '',
      estado: true,
    };
  }

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.productos.set(await this.api.get<Producto[]>(`/productos?idTienda=${this.auth.idTienda()}`));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando productos', true);
    } finally {
      this.cargando.set(false);
    }
  }

  editar(p: Producto): void {
    this.editId.set(p.idProducto);
    this.form = {
      codigo: p.codigo,
      unidadMedida: p.unidadMedida,
      nombre: p.nombre,
      descripcion: p.descripcion,
      marca: p.marca || '',
      proveedor: p.proveedor || '',
      precioContado: p.precioContado,
      precioCredito: p.precioCredito,
      permiteFinMes: p.permiteFinMes,
      permiteCuotas: p.permiteCuotas,
      imagenUrl: p.imagenUrl || '',
      estado: p.estado,
    };
  }

  limpiar(): void {
    this.editId.set(null);
    this.form = this.vacio();
  }

  async toggleEstado(p: Producto): Promise<void> {
    try {
      await this.api.patch(`/productos/${p.idProducto}/estado`, { estado: !p.estado });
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
      const dto = {
        ...this.form,
        idTienda: this.auth.idTienda(),
        marca: this.form.marca || null,
        proveedor: this.form.proveedor || null,
        imagenUrl: this.form.imagenUrl || null,
        precioContado: Number(this.form.precioContado),
        precioCredito: Number(this.form.precioCredito),
      };
      if (id) await this.api.put(`/productos/${id}`, dto);
      else await this.api.post('/productos', dto);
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
