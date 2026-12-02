import { Component, inject } from '@angular/core';
import { UiService } from '../../core/services/ui.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toasts',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div id="toasts">
      @for (t of ui.toasts(); track t.id) {
        <div class="toast" [class.err]="t.error">
          <app-icon [name]="t.error ? 'circle-alert' : 'circle-check'" />
          <div>{{ t.msg }}</div>
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly ui = inject(UiService);
}
