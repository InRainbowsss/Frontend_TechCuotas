import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login/login.component';
import { TiendasComponent } from './pages/tiendas/tiendas.component';
import { UsuariosComponent } from './pages/usuarios/usuarios.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ClientesComponent } from './pages/clientes/clientes.component';
import { ProductosComponent } from './pages/productos/productos.component';
import { NuevaCompraComponent } from './pages/nueva-compra/nueva-compra.component';
import { ComprasComponent } from './pages/compras/compras.component';
import { EstadosComponent } from './pages/estados/estados.component';
import { PagosComponent } from './pages/pagos/pagos.component';
import { SimuladorComponent } from './pages/simulador/simulador.component';
import { MiCuentaComponent } from './pages/mi-cuenta/mi-cuenta.component';
import { MisComprasComponent } from './pages/mis-compras/mis-compras.component';
import { MisEstadosComponent } from './pages/mis-estados/mis-estados.component';
import { MisPagosComponent } from './pages/mis-pagos/mis-pagos.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'tiendas', component: TiendasComponent, canActivate: [roleGuard(['ADMIN_SISTEMA'])] },
      { path: 'usuarios', component: UsuariosComponent, canActivate: [roleGuard(['ADMIN_SISTEMA'])] },

      { path: 'dashboard', component: DashboardComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'clientes', component: ClientesComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'productos', component: ProductosComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'nueva-compra', component: NuevaCompraComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'compras', component: ComprasComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'estados', component: EstadosComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },
      { path: 'pagos', component: PagosComponent, canActivate: [roleGuard(['ADMIN_TIENDA'])] },

      { path: 'mi-cuenta', component: MiCuentaComponent, canActivate: [roleGuard(['CLIENTE'])] },
      { path: 'mis-compras', component: MisComprasComponent, canActivate: [roleGuard(['CLIENTE'])] },
      { path: 'mis-estados', component: MisEstadosComponent, canActivate: [roleGuard(['CLIENTE'])] },
      { path: 'mis-pagos', component: MisPagosComponent, canActivate: [roleGuard(['CLIENTE'])] },

      { path: 'simulador', component: SimuladorComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
