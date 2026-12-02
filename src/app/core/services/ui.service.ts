import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  msg: string;
  error: boolean;
}

export const fmt = {
  dinero(v: number | string | null | undefined, moneda: string = 'PEN'): string {
    if (v === null || v === undefined || v === '') return '—';
    const s = moneda === 'USD' ? 'US$' : 'S/';
    return s + ' ' + Number(v).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  pct(v: number | string | null | undefined, dec = 4): string {
    return v === null || v === undefined ? '—' : (Number(v) * 100).toFixed(dec) + ' %';
  },
  fecha(v: string | null | undefined): string {
    if (!v) return '—';
    const [a, m, d] = String(v).slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  },
  fechaHora(v: string | null | undefined): string {
    return v ? fmt.fecha(v) + ' ' + String(v).slice(11, 16) : '—';
  },
  ahoraLocal(): string {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  },
  isoLocal(v: string | null | undefined): string {
    return v && v.length === 16 ? v + ':00' : v || '';
  },
  hoy(): string {
    return fmt.ahoraLocal().slice(0, 10);
  },
  iniciales(n: string | null | undefined): string {
    return (n || '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  },
};

@Injectable({ providedIn: 'root' })
export class UiService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);
  readonly searchQuery = signal('');
  readonly compraModalId = signal<number | null>(null);
  readonly estadoModal = signal<{ id: number; puedeCobrar: boolean } | null>(null);

  toast(msg: string, error = false): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, msg, error }]);
    setTimeout(() => {
      this.toasts.update((list) => list.filter((t) => t.id !== id));
    }, error ? 6500 : 3500);
  }

  verCompra(id: number): void {
    this.compraModalId.set(id);
  }

  verEstado(id: number, puedeCobrar: boolean): void {
    this.estadoModal.set({ id, puedeCobrar });
  }

  cerrarModales(): void {
    this.compraModalId.set(null);
    this.estadoModal.set(null);
  }
}
