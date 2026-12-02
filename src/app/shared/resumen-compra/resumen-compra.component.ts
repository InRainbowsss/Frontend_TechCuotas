import { Component, input } from '@angular/core';
import { Compra } from '../../core/models/types';
import { fmt } from '../../core/services/ui.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-resumen-compra',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="summary">
      <div><small>Monto de la compra</small><b>{{ fmt.dinero(compra().montoTotal, compra().moneda) }}</b></div>
      <div><small>Fecha de corte</small><b>{{ fmt.fecha(compra().fechaCorteAplicable) }}</b></div>
      <div><small>Fecha de pago</small><b>{{ fmt.fecha(compra().fechaPagoCorrespondiente) }}</b></div>
      <div><small>Días de gracia</small><b>{{ compra().diasGracia }}</b></div>
      <div><small>Tasa del periodo de gracia</small><b>{{ fmt.pct(compra().tasaGracia) }}</b></div>
      @if (compra().modalidadPago === 'CUOTAS') {
        <div><small>Capital capitalizado</small><b>{{ fmt.dinero(compra().capitalCapitalizado, compra().moneda) }}</b></div>
        <div><small>TEM</small><b>{{ fmt.pct(compra().tem) }}</b></div>
        <div class="gold"><small>Cuota fija ({{ compra().numeroCuotas }})</small><b>{{ fmt.dinero(compra().cuotaFija, compra().moneda) }}</b></div>
      } @else {
        <div><small>Interés compensatorio</small><b>{{ fmt.dinero(compra().interesCompensatorio, compra().moneda) }}</b></div>
      }
      <div><small>Total intereses</small><b>{{ fmt.dinero(compra().totalIntereses, compra().moneda) }}</b></div>
      <div class="gold"><small>Total a pagar</small><b>{{ fmt.dinero(compra().totalAPagar, compra().moneda) }}</b></div>
      <div>
        <small>
          TCEA
          <span class="tip" data-tip="Tasa de Costo Efectivo Anual: costo real del crédito considerando todos los pagos.">
            <app-icon name="info" />
          </span>
        </small>
        <b>{{ fmt.pct(compra().tcea, 2) }}</b>
      </div>
    </div>
  `,
})
export class ResumenCompraComponent {
  readonly compra = input.required<Compra>();
  readonly fmt = fmt;
}
