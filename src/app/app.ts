import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/toast/toast.component';
import { CompraModalComponent } from './shared/compra-modal/compra-modal.component';
import { EstadoModalComponent } from './shared/estado-modal/estado-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent, CompraModalComponent, EstadoModalComponent],
  template: `
    <router-outlet />
    <app-toasts />
    <app-compra-modal />
    <app-estado-modal />
  `,
})
export class App {}
