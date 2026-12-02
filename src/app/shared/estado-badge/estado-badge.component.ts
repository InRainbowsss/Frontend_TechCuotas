import { Component, computed, input } from '@angular/core';

const MAPA_ESTADOS: Record<string, [string, string]> = {
  true: ['Activa', 'b-ok'],
  false: ['Inactiva', 'b-bad'],
  VIGENTE: ['Vigente', 'b-info'],
  PENDIENTE: ['Pendiente', 'b-warn'],
  VENCIDA: ['Vencida', 'b-bad'],
  VENCIDO: ['Vencido', 'b-bad'],
  PAGADA: ['Pagada', 'b-ok'],
  PAGADO: ['Pagado', 'b-ok'],
  ANULADA: ['Anulada', 'b-bad'],
  SIMULACION: ['Simulación', 'b-gold'],
};

@Component({
  selector: 'app-estado-badge',
  standalone: true,
  template: `<span class="badge" [class]="info().cls">{{ info().txt }}</span>`,
})
export class EstadoBadgeComponent {
  readonly estado = input.required<string | boolean>();
  readonly info = computed(() => {
    const key = String(this.estado());
    const [txt, cls] = MAPA_ESTADOS[key] ?? [key, 'b-info'];
    return { txt, cls };
  });
}
