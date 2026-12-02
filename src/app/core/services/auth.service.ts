import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RolUsuario, UsuarioSesion } from '../models/types';

const STORAGE_KEY = 'tc_sesion';

export const HOME_POR_ROL: Record<RolUsuario, string> = {
  ADMIN_SISTEMA: '/tiendas',
  ADMIN_TIENDA: '/dashboard',
  CLIENTE: '/mi-cuenta',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly _sesion = signal<UsuarioSesion | null>(this.leerStorage());
  private readonly _clienteActivoId = signal<number | null>(null);

  readonly sesion = this._sesion.asReadonly();
  readonly token = computed(() => this._sesion()?.token ?? null);
  readonly idTienda = computed(() => this._sesion()?.idTienda ?? null);
  readonly clientesSesion = computed(() => this._sesion()?.clientes ?? []);
  readonly idCliente = computed(() => {
    const lista = this.clientesSesion();
    if (!lista.length) return null;
    const sel = this._clienteActivoId();
    if (sel && lista.some((c) => c.idCliente === sel)) return sel;
    return lista[0].idCliente;
  });

  seleccionarCliente(idCliente: number): void {
    this._clienteActivoId.set(idCliente);
  }

  private leerStorage(): UsuarioSesion | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UsuarioSesion) : null;
    } catch {
      return null;
    }
  }

  guardar(u: UsuarioSesion): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    } catch {
      // ignore storage quota errors
    }
    this._clienteActivoId.set(u.clientes?.[0]?.idCliente ?? null);
    this._sesion.set(u);
  }

  salir(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    this._clienteActivoId.set(null);
    this._sesion.set(null);
    this.router.navigateByUrl('/login');
  }

  rutaInicio(): string {
    const rol = this._sesion()?.rol;
    return rol ? HOME_POR_ROL[rol] : '/login';
  }
}
