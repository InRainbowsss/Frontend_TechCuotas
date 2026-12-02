import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RolUsuario, Usuario } from '../../core/models/types';
import { ApiService } from '../../core/services/api.service';
import { UiService, fmt } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge/estado-badge.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, IconComponent, EstadoBadgeComponent],
  template: `
    <app-page-header
      crumb="Administración > Usuarios"
      titulo="Usuarios"
      sub="Cuentas de acceso del sistema y sus roles." />

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="users" /></span>Listado de usuarios</h3>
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
              <tr><th>Usuario</th><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th>Creación</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              @if (cargando()) {
                <tr><td colspan="7"><div class="empty"><app-icon name="loader-2" iconClass="spin" />Cargando…</div></td></tr>
              } @else if (filtrados().length) {
                @for (u of filtrados(); track u.idUsuario) {
                  <tr [class.editing]="editId() === u.idUsuario">
                    <td><span class="strong">{{ u.username }}</span></td>
                    <td>{{ u.nombresCompletos }}</td>
                    <td>{{ u.email }}</td>
                    <td><span class="badge b-gold">{{ u.rol }}</span></td>
                    <td><app-estado-badge [estado]="u.estado" /></td>
                    <td>{{ fmt.fecha(u.fechaCreacion) }}</td>
                    <td>
                      <div class="actions">
                        <button class="icon-btn" title="Editar" (click)="editar(u)"><app-icon name="pencil" /></button>
                        <button class="icon-btn" [title]="u.estado ? 'Desactivar' : 'Activar'" (click)="toggleEstado(u)">
                          <app-icon [name]="u.estado ? 'toggle-right' : 'toggle-left'" />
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
        <div class="card-foot"><span>Mostrando {{ filtrados().length }} de {{ usuarios().length }} registro(s)</span></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3><span class="ico"><app-icon name="user-plus" /></span>{{ editId() ? 'Editar usuario' : 'Nuevo usuario' }}</h3>
        </div>
        <form class="card-body" (ngSubmit)="guardar()">
          <div class="form-grid">
            <div class="field full">
              <label>Nombre de usuario</label>
              <input name="username" [(ngModel)]="form.username" [readOnly]="!!editId()" required>
            </div>
            <div class="field full">
              <label>Nombres completos</label>
              <input name="nombresCompletos" [(ngModel)]="form.nombresCompletos" required>
            </div>
            <div class="field full">
              <label>Email</label>
              <input name="email" type="email" [(ngModel)]="form.email" required>
            </div>
            <div class="field">
              <label>Rol</label>
              <select name="rol" [(ngModel)]="form.rol">
                <option value="ADMIN_TIENDA">Admin_tienda</option>
                <option value="ADMIN_SISTEMA">Admin_sistema</option>
                <option value="CLIENTE">Cliente</option>
              </select>
            </div>
            <div class="field">
              <label>Estado</label>
              <select name="estado" [(ngModel)]="form.estado">
                <option [ngValue]="true">Activa</option>
                <option [ngValue]="false">Inactiva</option>
              </select>
            </div>
            @if (!editId()) {
              <div class="field full">
                <label>Contraseña <span class="tip" data-tip="Mínimo 6 caracteres. Se guarda cifrada (PBKDF2)."><app-icon name="info" /></span></label>
                <input name="password" type="password" [(ngModel)]="form.password">
              </div>
            }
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
export class UsuariosComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);
  readonly fmt = fmt;

  readonly usuarios = signal<Usuario[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly editId = signal<number | null>(null);
  readonly filtro = signal('');

  form = this.vacio();

  readonly filtrados = computed(() => {
    const q = (this.filtro() || this.ui.searchQuery()).trim().toLowerCase();
    const list = this.usuarios();
    if (!q) return list;
    return list.filter((u) =>
      [u.username, u.nombresCompletos, u.email, u.rol].some((v) => (v || '').toLowerCase().includes(q))
    );
  });

  private vacio() {
    return {
      username: '',
      nombresCompletos: '',
      email: '',
      rol: 'ADMIN_TIENDA' as RolUsuario,
      estado: true,
      password: '',
    };
  }

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.usuarios.set(await this.api.get<Usuario[]>('/usuarios'));
    } catch (e) {
      this.ui.toast(e instanceof Error ? e.message : 'Error cargando usuarios', true);
    } finally {
      this.cargando.set(false);
    }
  }

  editar(u: Usuario): void {
    this.editId.set(u.idUsuario);
    this.form = {
      username: u.username,
      nombresCompletos: u.nombresCompletos,
      email: u.email,
      rol: u.rol,
      estado: u.estado,
      password: '',
    };
  }

  limpiar(): void {
    this.editId.set(null);
    this.form = this.vacio();
  }

  async toggleEstado(u: Usuario): Promise<void> {
    try {
      await this.api.patch(`/usuarios/${u.idUsuario}/estado`, { estado: !u.estado });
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
      const dto: Record<string, unknown> = {
        username: this.form.username.trim(),
        nombresCompletos: this.form.nombresCompletos.trim(),
        email: this.form.email.trim(),
        rol: this.form.rol,
        estado: this.form.estado,
      };
      if (!id && this.form.password) dto['password'] = this.form.password;
      if (id) await this.api.put(`/usuarios/${id}`, dto);
      else await this.api.post('/usuarios', dto);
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
