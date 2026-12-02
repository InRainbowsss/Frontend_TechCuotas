import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export const API_URL = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  async request<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    if (cuerpo !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.auth.token();
    if (token && !ruta.startsWith('/auth/login')) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      return await firstValueFrom(
        this.http.request<T>(metodo, API_URL + ruta, {
          body: cuerpo,
          headers: Object.keys(headers).length ? headers : undefined,
        })
      );
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 0) {
          throw new Error('No se pudo conectar con el servidor backend. Verifica que el servicio esté activo.');
        }
        if (err.status === 401 && !ruta.startsWith('/auth/login')) {
          this.auth.salir();
        }
        const msg =
          (err.error && typeof err.error === 'object' && (err.error.mensaje || err.error.message)) ||
          'Error ' + err.status;
        throw new Error(msg);
      }
      throw err instanceof Error ? err : new Error('Error inesperado de red');
    }
  }

  get<T>(ruta: string): Promise<T> {
    return this.request<T>('GET', ruta);
  }

  post<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.request<T>('POST', ruta, cuerpo);
  }

  put<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.request<T>('PUT', ruta, cuerpo);
  }

  patch<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.request<T>('PATCH', ruta, cuerpo);
  }
}
