import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GIROS, Tienda, Usuario } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge/estado-badge.component';

@Component({
  selector: 'app-tiendas',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, EstadoBadgeComponent],
  template: `
    <app-page-header
      crumb="Administración > Gestión de tiendas"
      titulo="Gestión de tiendas"
      sub="Administra los establecimientos registrados en la plataforma." />

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="store" /></span>Listado de tiendas</h3>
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
              <tr><th>RUC</th><th>Razón social</th><th>Nombre comercial</th><th>Giro</th><th>Administrador</th><th>Estado</th><th>Registro</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              @if (cargando()) {
                <tr><td colspan="8"><div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div></td></tr>
              } @else if (filtradas().length) {
                @for (t of filtradas(); track t.idTienda) {
                  <tr [class.editing]="editId() === t.idTienda">
                    <td>{{ t.ruc }}</td>
                    <td>{{ t.razonSocial }}</td>
                    <td><span class="strong">{{ t.nombreComercial }}</span></td>
                    <td>{{ t.giroNegocio }}</td>
                    <td>{{ t.nombreAdmin }}</td>
                    <td><app-estado-badge [estado]="t.estado" /></td>
                    <td>{{ fmt.fecha(t.fechaRegistro) }}</td>
                    <td>
                      <div class="actions">
                        <button class="icon-btn" title="Editar" (click)="editar(t)"><app-icon name="pencil" /></button>
                        <button class="icon-btn" [title]="t.estado ? 'Desactivar' : 'Activar'" (click)="toggleEstado(t)">
                          <app-icon [name]="t.estado ? 'toggle-right' : 'toggle-left'" />
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              } @else {
                <tr><td colspan="8"><div class="empty"><app-icon name="inbox" />No hay registros todavía.</div></td></tr>
              }
            </tbody>
          </table>
        </div>
        <div class="card-foot"><span>Mostrando {{ filtradas().length }} de {{ tiendas().length }} registro(s)</span></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="store" /></span>{{ editId() ? 'Editar tienda' : 'Nueva tienda' }}</h3>
        </div>
        <form class="card-body" (ngSubmit)="guardar()">
          <div class="form-grid">
            <div class="field full">
              <label>RUC <span class="tip" data-tip="Registro Único de Contribuyente: 11 dígitos."><app-icon name="info" /></span></label>
              <input name="ruc" [(ngModel)]="form.ruc" maxlength="11" placeholder="Ingresa el RUC de la tienda" required>
            </div>
            <div class="field full">
              <label>Razón social</label>
              <input name="razonSocial" [(ngModel)]="form.razonSocial" placeholder="Ingresa la razón social" required>
            </div>
            <div class="field full">
              <label>Nombre comercial</label>
              <input name="nombreComercial" [(ngModel)]="form.nombreComercial" placeholder="Nombre con el que operará la tienda" required>
            </div>
            <div class="field full">
              <label>Giro del negocio <span class="tip" data-tip="Rubro principal: bodega, botica, ferretería…"><app-icon name="info" /></span></label>
              <select name="giroNegocio" [(ngModel)]="form.giroNegocio">
                @for (g of GIROS; track g) { <option [value]="g">{{ g }}</option> }
              </select>
            </div>
            <div class="field full">
              <label>Dirección</label>
              <input name="direccion" [(ngModel)]="form.direccion" placeholder="Ingresa la dirección del establecimiento" required>
            </div>
            <div class="field">
              <label>Teléfono</label>
              <div class="input-group"><span>+51</span><input name="telefono" [(ngModel)]="form.telefono" placeholder="987 654 321"></div>
            </div>
            <div class="field">
              <label>Administrador <span class="tip" data-tip="Usuario con rol ADMIN_TIENDA que gestionará la tienda."><app-icon name="info" /></span></label>
              <select name="idUsuarioAdmin" [(ngModel)]="form.idUsuarioAdmin" required>
                <option [ngValue]="null">Selecciona un administrador</option>
                @for (a of admins(); track a.idUsuario) {
                  <option [ngValue]="a.idUsuario">{{ a.nombresCompletos }}</option>
                }
              </select>
            </div>
            <div class="field full">
              <label>Estado</label>
              <select name="estado" [(ngModel)]="form.estado">
                <option [ngValue]="true">Activa</option>
                <option [ngValue]="false">Inactiva</option>
              </select>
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
export class TiendasComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);
  readonly fmt = fmt;
  readonly GIROS = GIROS;

  readonly tiendas = signal<Tienda[]>([]);
  readonly admins = signal<Usuario[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly editId = signal<number | null>(null);
  readonly filtro = signal('');

  form = this.vacio();

  readonly filtradas = computed(() => {
    const q = (this.filtro() || this.ui.searchQuery()).trim().toLowerCase();
    const list = this.tiendas();
    if (!q) return list;
    return list.filter((t) =>
      [t.ruc, t.razonSocial, t.nombreComercial, t.giroNegocio, t.nombreAdmin].some((v) =>
        (v || '').toLowerCase().includes(q)
      )
    );
  });

  private vacio() {
    return {
      ruc: '',
      razonSocial: '',
      nombreComercial: '',
      giroNegocio: 'Bodega',
      direccion: '',
      telefono: '',
      idUsuarioAdmin: null as number | null,
      estado: true,
    };
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.cargar(), this.cargarAdmins()]);
  }

  async cargarAdmins(): Promise<void> {
    try {
      const list = await this.api.get<Usuario[]>('/usuarios?rol=ADMIN_TIENDA');
      this.admins.set(list.filter((u) => u.estado));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando administradores', true);
    }
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.tiendas.set(await this.api.get<Tienda[]>('/tiendas'));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando tiendas', true);
    } finally {
      this.cargando.set(false);
    }
  }

  editar(t: Tienda): void {
    this.editId.set(t.idTienda);
    this.form = {
      ruc: t.ruc,
      razonSocial: t.razonSocial,
      nombreComercial: t.nombreComercial,
      giroNegocio: t.giroNegocio,
      direccion: t.direccion,
      telefono: t.telefono || '',
      idUsuarioAdmin: t.idUsuarioAdmin,
      estado: t.estado,
    };
  }

  limpiar(): void {
    this.editId.set(null);
    this.form = this.vacio();
  }

  async toggleEstado(t: Tienda): Promise<void> {
    try {
      await this.api.patch(`/tiendas/${t.idTienda}/estado`, { estado: !t.estado });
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
      const dto = { ...this.form, telefono: this.form.telefono || null };
      if (id) await this.api.put(`/tiendas/${id}`, dto);
      else await this.api.post('/tiendas', dto);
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
