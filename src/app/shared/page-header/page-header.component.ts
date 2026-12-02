import { Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="page-head">
      <div>
        <div class="crumbs">
          @for (c of crumbs(); track $index) {
            @if ($index > 0) { <app-icon name="chevron-right" /> }
            <span>{{ c }}</span>
          }
        </div>
        <h1 class="page-title">{{ titulo() }}</h1>
        <p class="page-sub">{{ sub() }}</p>
      </div>
      <div class="toolbar">
        <ng-content />
      </div>
    </div>
  `,
})
export class PageHeaderComponent {
  readonly crumb = input.required<string>();
  readonly titulo = input.required<string>();
  readonly sub = input.required<string>();
  readonly crumbs = computed(() => this.crumb().split(' > '));
}
