import { AfterViewInit, Component, ElementRef, OnChanges, inject, input } from '@angular/core';

declare const lucide: { createIcons: (opts?: { root?: HTMLElement }) => void } | undefined;

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `<i [attr.data-lucide]="name()" [class]="iconClass()"></i>`,
  styles: [`:host { display: inline-flex; align-items: center; justify-content: center; line-height: 0; }`],
})
export class IconComponent implements AfterViewInit, OnChanges {
  private readonly el = inject(ElementRef<HTMLElement>);
  readonly name = input.required<string>();
  readonly iconClass = input<string>('');

  ngAfterViewInit(): void {
    this.render();
  }

  ngOnChanges(): void {
    queueMicrotask(() => this.render());
  }

  private render(): void {
    const host = this.el.nativeElement;
    if (typeof lucide !== 'undefined') {
      // Rebuild placeholder <i> when name changes so lucide can re-render SVG
      const existingSvg = host.querySelector('svg');
      if (existingSvg) {
        host.innerHTML = `<i data-lucide="${this.name()}" class="${this.iconClass()}"></i>`;
      }
      lucide.createIcons({ root: host });
    }
  }
}
