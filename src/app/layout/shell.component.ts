import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { RolUsuario } from '../core/models/types';
import { AuthService } from '../core/services/auth.service';
import { UiService, fmt } from '../core/services/ui.service';
import { IconComponent } from '../shared/icon/icon.component';

type MenuItem = { label: string } | { ruta: string; icono: string; texto: string };

const MENUS: Record<RolUsuario, MenuItem[]> = {
  ADMIN_SISTEMA: [
    { label: 'Administración' },
    { ruta: '/tiendas', icono: 'store', texto: 'Tiendas' },
    { ruta: '/usuarios', icono: 'users', texto: 'Usuarios' },
    { label: 'Herramientas' },
    { ruta: '/simulador', icono: 'calculator', texto: 'Simulador' },
  ],
  ADMIN_TIENDA: [
    { label: 'Principal' },
    { ruta: '/dashboard', icono: 'layout-dashboard', texto: 'Dashboard' },
    { ruta: '/clientes', icono: 'users', texto: 'Clientes' },
    { ruta: '/productos', icono: 'package', texto: 'Productos y servicios' },
    { label: 'Transacciones' },
    { ruta: '/nueva-compra', icono: 'shopping-cart', texto: 'Nueva compra' },
    { ruta: '/compras', icono: 'receipt', texto: 'Compras' },
    { ruta: '/estados', icono: 'file-text', texto: 'Estados de cuenta' },
    { ruta: '/pagos', icono: 'wallet', texto: 'Pagos' },
    { label: 'Herramientas' },
    { ruta: '/simulador', icono: 'calculator', texto: 'Simulador' },
  ],
  CLIENTE: [
    { label: 'Mi crédito' },
    { ruta: '/mi-cuenta', icono: 'user-round', texto: 'Mi cuenta' },
    { ruta: '/mis-compras', icono: 'receipt', texto: 'Mis compras' },
    { ruta: '/mis-estados', icono: 'file-text', texto: 'Mis estados de cuenta' },
    { ruta: '/mis-pagos', icono: 'wallet', texto: 'Mis pagos' },
    { label: 'Herramientas' },
    { ruta: '/simulador', icono: 'calculator', texto: 'Simulador' },
  ],
};

const ROL_TXT: Record<RolUsuario, string> = {
  ADMIN_SISTEMA: 'Administrador del sistema',
  ADMIN_TIENDA: 'Administrador de tienda',
  CLIENTE: 'Cliente',
};

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="app">
      <aside class="sidebar" [class.open]="sidebarOpen()">
        <div class="brand">
          <div class="brand-mark"><app-icon name="store" /></div>
          <div>
            <div class="brand-name">Tech<span>Cuotas</span></div>
            <div class="brand-tag">Tu comercio más cerca de tus clientes</div>
          </div>
        </div>
        <nav class="nav">
          @for (it of menuItems(); track $index) {
            @if ('label' in it) {
              <div class="nav-label">{{ it.label }}</div>
            } @else {
              <a [routerLink]="it.ruta" routerLinkActive="active" (click)="sidebarOpen.set(false)">
                <app-icon [name]="it.icono" />{{ it.texto }}
              </a>
            }
          }
        </nav>
        <div class="help-card">
          <strong>¿Necesitas ayuda?</strong>
          Pasa el cursor por los íconos <app-icon name="info" style="width:13px;vertical-align:-2px" /> para ver qué significa cada dato.
          <a routerLink="/simulador" (click)="sidebarOpen.set(false)"><app-icon name="calculator" style="width:15px" /> Ir al simulador</a>
        </div>
      </aside>

      <div class="sidebar-backdrop" [class.open]="sidebarOpen()" (click)="sidebarOpen.set(false)"></div>

      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-btn" aria-label="Abrir menú" (click)="sidebarOpen.set(!sidebarOpen())">
            <app-icon name="menu" />
          </button>
          <div class="search">
            <app-icon name="search" />
            <input #searchInp [value]="ui.searchQuery()" (input)="ui.searchQuery.set(searchInp.value)" placeholder="Buscar en la tabla actual… ( / )" aria-label="Buscar en la tabla actual">
          </div>
          <div class="spacer"></div>
          @if (auth.clientesSesion().length > 1) {
            <div class="field" style="margin:0;min-width:190px">
              <select aria-label="Tienda activa" [value]="auth.idCliente()" (change)="auth.seleccionarCliente(+$any($event.target).value)">
                @for (c of auth.clientesSesion(); track c.idCliente) {
                  <option [value]="c.idCliente" [selected]="c.idCliente === auth.idCliente()">
                    {{ c.nombreTienda || ('Tienda #' + c.idTienda) }}
                  </option>
                }
              </select>
            </div>
          }
          @if (auth.sesion(); as s) {
            <div class="user-chip">
              <div class="avatar">{{ fmt.iniciales(s.nombresCompletos) }}</div>
              <div class="who">
                <b>{{ s.nombresCompletos }}</b>
                <small>{{ rolTexto() }}</small>
              </div>
              <button class="icon-btn" title="Cerrar sesión" (click)="auth.salir()">
                <app-icon name="log-out" />
              </button>
            </div>
          }
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly ui = inject(UiService);
  private readonly router = inject(Router);
  readonly fmt = fmt;

  readonly sidebarOpen = signal(false);
  readonly searchInp = viewChild<ElementRef<HTMLInputElement>>('searchInp');

  readonly menuItems = computed(() => {
    const rol = this.auth.sesion()?.rol;
    return rol ? MENUS[rol] : [];
  });

  readonly rolTexto = computed(() => {
    const s = this.auth.sesion();
    if (!s) return '';
    return (ROL_TXT[s.rol] || s.rol) + (s.nombreTienda ? ' · ' + s.nombreTienda : '');
  });

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.sidebarOpen.set(false);
      this.ui.searchQuery.set('');
      window.scrollTo(0, 0);
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
      const inp = this.searchInp()?.nativeElement;
      if (inp && inp.offsetParent !== null) {
        e.preventDefault();
        inp.focus();
      }
    }
  }
}
