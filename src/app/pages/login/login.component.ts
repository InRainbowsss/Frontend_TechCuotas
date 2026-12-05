import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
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
    <svg class="login-svg-defs" aria-hidden="true" focusable="false">
      <defs>
        <filter id="tc-vino-oro" color-interpolation-filters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0.26 0.56 0.18 0 0
                    0.26 0.56 0.18 0 0
                    0.26 0.56 0.18 0 0
                    0    0    0    1 0"
          />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.086 0.220 0.412 0.588 0.831 1.000" />
            <feFuncG type="table" tableValues="0.012 0.047 0.094 0.212 0.675 0.969" />
            <feFuncB type="table" tableValues="0.031 0.086 0.161 0.220 0.325 0.886" />
          </feComponentTransfer>
        </filter>
      </defs>
    </svg>

    <div class="login">
      <section class="login-art">
        <div class="login-video-wrap" aria-hidden="true">
          <video
            #heroVideo
            class="login-video"
            [class.is-ready]="videoReady()"
            [class.is-fading]="videoFading()"
            src="media/login-hero.mp4"
            muted
            playsinline
            autoplay
            preload="auto"
            (loadedmetadata)="onVideoMetadata($event)"
            (canplay)="onVideoCanPlay()"
            (ended)="onVideoEnded()"
          ></video>
          <div class="login-video-tint"></div>
        </div>

        <div class="login-art-top">
          <div class="brand" style="border:none;padding:0">
            <div class="brand-mark"><app-icon name="store" /></div>
            <div>
              <div class="brand-name">Tech<span>Cuotas</span></div>
              <div class="brand-tag">Tu comercio más cerca de tus clientes</div>
            </div>
          </div>
        </div>

        <div class="login-art-stage" aria-hidden="true"></div>

        <div class="login-art-bottom">
          <h1>El crédito de tu bodega, <em>ordenado</em> y transparente.</h1>
          <p class="mt-s">Registra ventas al crédito, genera cronogramas con el método francés, controla la mora y cobra con prelación, todo en un solo lugar.</p>
          <div class="login-feats">
            <div><b>Método francés</b>Cuotas fijas con gracia total</div>
            <div><b>TCEA</b>Costo real del crédito</div>
            <div><b>Prelación</b>Mora → interés → capital</div>
          </div>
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
  private readonly destroyRef = inject(DestroyRef);

  readonly heroVideo = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');

  username = '';
  password = '';
  readonly showPass = signal(false);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly videoReady = signal(false);
  readonly videoFading = signal(false);

  private readonly prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.clearLoopTimers());
  }

  onVideoMetadata(ev: Event): void {
    const video = ev.target as HTMLVideoElement | null;
    if (!video) return;
    video.muted = true;
    if (this.prefersReducedMotion) {
      if (Number.isFinite(video.duration) && video.duration > 0.1) {
        video.currentTime = video.duration - 0.05;
      }
      video.pause();
      this.videoReady.set(true);
      return;
    }
    video.play().catch(() => {});
  }

  onVideoCanPlay(): void {
    this.videoReady.set(true);
    const video = this.heroVideo()?.nativeElement;
    if (!video || this.prefersReducedMotion || this.holdTimer || this.fadeTimer) return;
    if (video.paused) {
      video.muted = true;
      video.play().catch(() => {});
    }
  }

  onVideoEnded(): void {
    if (this.prefersReducedMotion) return;
    this.clearLoopTimers();
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      this.videoFading.set(true);
      this.fadeTimer = setTimeout(() => {
        this.fadeTimer = null;
        const video = this.heroVideo()?.nativeElement;
        if (!video) return;
        video.currentTime = 0;
        video.muted = true;
        video
          .play()
          .then(() => {
            requestAnimationFrame(() => this.videoFading.set(false));
          })
          .catch(() => {
            this.videoFading.set(false);
          });
      }, 650);
    }, 3200);
  }

  private clearLoopTimers(): void {
    if (this.holdTimer) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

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
