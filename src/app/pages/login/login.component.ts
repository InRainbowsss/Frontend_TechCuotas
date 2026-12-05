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

    <div class="landing" id="acceso">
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
          <nav class="landing-nav" aria-label="Secciones informativas">
            <button type="button" (click)="irA('funciones')">Funciones</button>
            <button type="button" (click)="irA('como-funciona')">Cómo funciona</button>
            <button type="button" (click)="irA('roles')">Perfiles</button>
            <button type="button" (click)="irA('normativa')">Respaldo</button>
          </nav>

          <form class="login-box" (ngSubmit)="submit()">
            <h2>Bienvenido</h2>
            <p class="muted">Ingresa con tu usuario para continuar.</p>
            <div class="field">
              <label for="username">Usuario</label>
              <input #usernameInput id="username" name="username" [(ngModel)]="username" autocomplete="username" required placeholder="admin_tienda1">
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

          <button type="button" class="scroll-cue" (click)="irA('funciones')">
            <span>Descubre todas las funciones</span>
            <app-icon name="arrow-down" />
          </button>
        </section>
      </div>

      <section class="landing-strip" aria-label="Pilares de TechCuotas">
        <div class="landing-inner landing-strip-grid">
          @for (m of metricas; track m.titulo) {
            <div class="strip-item">
              <b>{{ m.titulo }}</b>
              <span>{{ m.sub }}</span>
            </div>
          }
        </div>
      </section>

      <section class="landing-sec" id="funciones">
        <div class="landing-inner">
          <div class="landing-head">
            <span class="landing-eyebrow">Funcionalidades</span>
            <h2>Todo el ciclo de crédito comercial, en una sola plataforma</h2>
            <p>Diseñado para bodegas, minimarkets, farmacias y comercios que ofrecen crédito directo sin perder el control financiero.</p>
          </div>
          <div class="landing-grid-3">
            @for (f of funciones; track f.titulo) {
              <article class="feat-card">
                <div class="feat-ico"><app-icon [name]="f.icono" /></div>
                <h3>{{ f.titulo }}</h3>
                <p>{{ f.desc }}</p>
              </article>
            }
          </div>
        </div>
      </section>

      <section class="landing-sec alt" id="como-funciona">
        <div class="landing-inner">
          <div class="landing-head">
            <span class="landing-eyebrow">Flujo operativo</span>
            <h2>De la apertura de línea al cobro, en cuatro pasos</h2>
            <p>Cada operación queda vinculada al ciclo de facturación del cliente con cálculos exactos y comprobables.</p>
          </div>
          <div class="landing-steps">
            @for (p of pasos; track p.num) {
              <article class="step-card">
                <span class="step-num">{{ p.num }}</span>
                <h3>{{ p.titulo }}</h3>
                <p>{{ p.desc }}</p>
              </article>
            }
          </div>
        </div>
      </section>

      <section class="landing-sec" id="roles">
        <div class="landing-inner">
          <div class="landing-head">
            <span class="landing-eyebrow">Ecosistema multi-tienda</span>
            <h2>Una experiencia pensada para cada perfil</h2>
            <p>Permisos separados por rol para administrar comercios, operar ventas al crédito y brindar autoservicio al cliente.</p>
          </div>
          <div class="landing-grid-3">
            @for (r of perfiles; track r.titulo) {
              <article class="role-card">
                <div class="role-top">
                  <div class="feat-ico"><app-icon [name]="r.icono" /></div>
                  <span class="badge b-gold">{{ r.etiqueta }}</span>
                </div>
                <h3>{{ r.titulo }}</h3>
                <p class="role-desc">{{ r.desc }}</p>
                <ul class="role-list">
                  @for (item of r.puntos; track item) {
                    <li><app-icon name="check-circle-2" /><span>{{ item }}</span></li>
                  }
                </ul>
                @if (r.demoUser) {
                  <button type="button" class="btn btn-outline btn-block role-btn" (click)="probarPerfil(r.demoUser, 'admin123')">
                    <app-icon name="arrow-up" /> Probar con {{ r.demoUser }}
                  </button>
                }
              </article>
            }
          </div>
        </div>
      </section>

      <section class="landing-sec" id="normativa">
        <div class="landing-inner">
          <div class="finance-panel">
            <div class="finance-copy">
              <span class="landing-eyebrow gold">Motor financiero y normativa</span>
              <h2>Cálculos de precisión auditables y alineados al marco legal peruano</h2>
              <p>TechCuotas elimina hojas de cálculo manuales aplicando matemática financiera exacta y validaciones regulatorias en cada transacción.</p>
              <ul class="finance-list">
                <li><app-icon name="shield-check" /><span><b>Topes BCRP (Circular 0008-2021):</b> control automático de tasas máximas compensatorias (115% PEN / 95% USD) y moratorias (20%).</span></li>
                <li><app-icon name="calculator" /><span><b>Año comercial de 360 días:</b> conversión exacta entre tasas nominales y efectivas (TEA, TEM, TED) y TCEA por tasa interna de retorno.</span></li>
                <li><app-icon name="printer" /><span><b>Documentos listos para imprimir:</b> cronogramas franceses, estados de cuenta y simulaciones con formato limpio de impresión.</span></li>
              </ul>
            </div>

            <div class="finance-showcase">
              <div class="showcase-head">
                <span class="badge b-gold">Art. 1257 Código Civil</span>
                <h3>Orden de prelación al cobrar</h3>
                <p>Al liquidar un estado de cuenta, cada sol o dólar pagado se distribuye automáticamente en el orden legal:</p>
              </div>
              <ol class="prelacion-list">
                <li>
                  <span class="prel-idx">1</span>
                  <div><b>Interés moratorio</b><small>Devengado por días calendario de atraso desde el vencimiento</small></div>
                </li>
                <li>
                  <span class="prel-idx">2</span>
                  <div><b>Interés compensatorio</b><small>Calculado sobre el período de financiamiento y gracia total</small></div>
                </li>
                <li>
                  <span class="prel-idx">3</span>
                  <div><b>Amortización de capital</b><small>Reduce el saldo deudor y libera inmediatamente la línea disponible</small></div>
                </li>
              </ol>
              <div class="showcase-tags">
                <span>Cuota fija francesa</span>
                <span>Gracia total capitalizable</span>
                <span>Tasas congeladas por compra</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="landing-cta">
        <div class="landing-inner cta-box">
          <div>
            <h2>¿Listo para ordenar el crédito de tu comercio?</h2>
            <p>Accede ahora con tu cuenta o prueba la plataforma con los usuarios de demostración.</p>
          </div>
          <button type="button" class="btn btn-gold" (click)="irAcceso()">
            <app-icon name="arrow-up" /> Ir al inicio de sesión
          </button>
        </div>
      </section>

      <footer class="landing-footer">
        <div class="landing-inner footer-row">
          <div class="brand" style="border:none;padding:0">
            <div class="brand-mark"><app-icon name="store" /></div>
            <div>
              <div class="brand-name">Tech<span>Cuotas</span></div>
              <div class="brand-tag">Crédito comercial y cuentas corrientes para MYPES</div>
            </div>
          </div>
          <div class="footer-links">
            <button type="button" (click)="irAcceso()">Acceso</button>
            <button type="button" (click)="irA('funciones')">Funciones</button>
            <button type="button" (click)="irA('como-funciona')">Cómo funciona</button>
            <button type="button" (click)="irA('normativa')">Normativa</button>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class LoginComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly heroVideo = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');
  readonly usernameInput = viewChild<ElementRef<HTMLInputElement>>('usernameInput');

  readonly metricas = [
    { titulo: '2 modalidades', sub: 'Fin de mes y cuotas (método francés)' },
    { titulo: 'PEN y USD', sub: 'Líneas de crédito multimoneda' },
    { titulo: 'Topes BCRP', sub: 'Validación Circular 0008-2021' },
    { titulo: 'Art. 1257 CC', sub: 'Prelación mora → interés → capital' },
  ];

  readonly funciones = [
    {
      icono: 'shield-check',
      titulo: 'Líneas de crédito a medida',
      desc: 'Define límites individuales en soles o dólares, tasas efectivas o nominales con capitalización, días de corte y pago, y plazo máximo.',
    },
    {
      icono: 'shopping-cart',
      titulo: 'Ventas en cuotas y fin de mes',
      desc: 'Previsualiza el cronograma francés con período de gracia total antes de confirmar la compra y congela las condiciones pactadas.',
    },
    {
      icono: 'file-text',
      titulo: 'Estados de cuenta por ciclo',
      desc: 'Genera cortes individuales o masivos al cierre de cada período consolidando consumos y cuotas sin riesgo de doble cobro.',
    },
    {
      icono: 'wallet',
      titulo: 'Liquidación y cobranza exacta',
      desc: 'Calcula la mora diaria a la fecha real de pago y aplica la prelación legal registrando pagos en efectivo, Yape, Plin, transferencia o tarjeta.',
    },
    {
      icono: 'calculator',
      titulo: 'Simulador financiero interactivo',
      desc: 'Evalúa escenarios de crédito con explicación paso a paso, conversión de tasas (TEM, TEA), TCEA y cronograma imprimible.',
    },
    {
      icono: 'users',
      titulo: 'Portal multi-tienda para clientes',
      desc: 'Tus clientes consultan su crédito disponible, compras, estados de cuenta e historial de pagos en cada comercio afiliado.',
    },
  ];

  readonly pasos = [
    {
      num: '01',
      titulo: 'Configura la línea',
      desc: 'Registra al cliente, fija su límite en soles o dólares, establece tasas validadas por BCRP y programa sus días de corte y pago.',
    },
    {
      num: '02',
      titulo: 'Registra la compra',
      desc: 'Agrega productos al carrito, elige Fin de mes o Cuotas, verifica el cronograma preliminar con el cliente y confirma la operación.',
    },
    {
      num: '03',
      titulo: 'Emite el estado de cuenta',
      desc: 'Al llegar la fecha de corte, genera los estados pendientes con un clic para consolidar capital e intereses exigibles del período.',
    },
    {
      num: '04',
      titulo: 'Cobra con prelación',
      desc: 'Elige la fecha real de pago, obtén la liquidación exacta con mora si aplica y registra el abono liberando línea de crédito al instante.',
    },
  ];

  readonly perfiles = [
    {
      icono: 'store',
      etiqueta: 'Operación diaria',
      titulo: 'Administrador de Tienda',
      desc: 'Control integral de la cartera crediticia y cobranza de tu comercio.',
      puntos: [
        'Dashboard con colocaciones, cobranza y utilización de cartera',
        'Alta de clientes con línea de crédito y catálogo de productos',
        'Registro de compras, generación de cortes y cobros con prelación',
      ],
      demoUser: 'admin_tienda1',
    },
    {
      icono: 'shield-check',
      etiqueta: 'Administración global',
      titulo: 'Administrador del Sistema',
      desc: 'Gobierno centralizado de la plataforma multi-tienda.',
      puntos: [
        'Creación y activación de comercios con validación de RUC',
        'Gestión de usuarios y asignación de administradores por tienda',
        'Acceso al simulador financiero institucional para validaciones',
      ],
      demoUser: 'admin_sistema',
    },
    {
      icono: 'user-round',
      etiqueta: 'Autoservicio',
      titulo: 'Portal del Cliente',
      desc: 'Transparencia total sobre consumos, cuotas y pagos realizados.',
      puntos: [
        'Consulta de saldo disponible y límite en una o varias tiendas',
        'Detalle de compras, cronogramas franceses y fechas de vencimiento',
        'Visualización e impresión de estados de cuenta e historial de pagos',
      ],
      demoUser: '',
    },
  ];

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

  irA(id: string): void {
    document.getElementById(id)?.scrollIntoView({
      behavior: this.prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  irAcceso(): void {
    window.scrollTo({ top: 0, behavior: this.prefersReducedMotion ? 'auto' : 'smooth' });
    setTimeout(() => this.usernameInput()?.nativeElement.focus({ preventScroll: true }), 350);
  }

  probarPerfil(u: string, p: string): void {
    this.rellenar(u, p);
    this.irAcceso();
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
