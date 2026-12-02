import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { UsuarioSesion } from '../../core/models/types';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="login">
      <section class="login-art">
        <div class="brand" style="border:none;padding:0">
          <div class="brand-mark"><app-icon name="store" /></div>
          <div>
            <div class="brand-name">Tech<span>Cuotas</span></div>
            <div class="brand-tag">Tu comercio más cerca de tus clientes</div>
          </div>
        </div>
        <div>
          <h1>El crédito de tu bodega, <em>ordenado</em> y transparente.</h1>
          <p class="mt">Registra ventas al crédito, genera cronogramas con el método francés, controla la mora y cobra con prelación, todo en un solo lugar.</p>
        </div>
        <div class="login-feats">
          <div><b>Método francés</b>Cuotas fijas con gracia total</div>
          <div><b>TCEA</b>Costo real del crédito</div>
          <div><b>Prelación</b>Mora → interés → capital</div>
        </div>
      </section>

      <section class="login-form">
        <form class="login-box" (ngSubmit)="submit()">
          <h2>Bienvenido</h2>
          <p class="muted">Ingresa con tu usuario para continuar.</p>
          <div class="field">
            <label for="username">Usuario</label>
            <input id="username" name="username" [(ngModel)]="username" autocomplete="username" required placeholder="admin_tienda1">
          </div>
          <div class="field">
            <label for="password">Contraseña</label>
            <div class="pass-wrap">
              <input id="password" name="password" [type]="showPass() ? 'text' : 'password'" [(ngModel)]="password" autocomplete="current-password" required placeholder="••••••••">
              <button type="button" class="pass-toggle" (click)="showPass.set(!showPass())" aria-label="Mostrar u ocultar contraseña" title="Mostrar/ocultar contraseña">
                <app-icon [name]="showPass() ? 'eye-off' : 'eye'" />
              </button>
            </div>
          </div>
          @if (error()) {
            <div class="notice bad mt">{{ error() }}</div>
          }
          <button class="btn btn-primary btn-block mt" type="submit" [disabled]="cargando()">
            @if (cargando()) {
              <app-icon name="loader-2" iconClass="spin" /> Ingresando…
            } @else {
              <app-icon name="log-in" /> Ingresar
            }
          </button>
          <div class="notice gold demo">
            <app-icon name="key-round" />
            <div>
              <b>Usuarios de prueba</b> (clic para completar)
              <div class="demo-pills">
                <button type="button" class="demo-pill" (click)="rellenar('admin_tienda1', 'admin123')">admin_tienda1</button>
                <button type="button" class="demo-pill" (click)="rellenar('admin_sistema', 'admin123')">admin_sistema</button>
              </div>
            </div>
          </div>
        </form>
      </section>
    </div>
  `,
})
export class LoginComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  readonly showPass = signal(false);
  readonly cargando = signal(false);
  readonly error = signal('');

  rellenar(u: string, p: string): void {
    this.username = u;
    this.password = p;
    this.error.set('');
  }

  async submit(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const u = await this.api.post<UsuarioSesion>('/auth/login', {
        username: this.username.trim(),
        password: this.password,
      });
      this.auth.guardar(u);
      await this.router.navigateByUrl(this.auth.rutaInicio());
    } catch (ex) {
      this.error.set(ex instanceof Error ? ex.message : 'Error al ingresar');
    } finally {
      this.cargando.set(false);
    }
  }
}
