import { Component, inject, input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PROPERTY_TYPES } from '../core/api';
import { pixel } from '../core/site';
import { Icon } from './ui';

@Component({
  selector: 'search-bar',
  imports: [FormsModule, Icon],
  template: `
    <form class="bar" [class.flat]="flat()" (ngSubmit)="go()" role="search">
      <label class="q">
        <icon name="search" />
        <span class="sr-only">Buscar</span>
        <input name="q" [(ngModel)]="q" placeholder="Bairro, código ou característica" autocomplete="off">
      </label>
      <label class="sel">
        <span class="sr-only">Tipo de imóvel</span>
        <select name="tipo" [(ngModel)]="tipo">
          <option value="">Tipo de imóvel</option>
          @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
        </select>
      </label>
      <label class="sel">
        <span class="sr-only">Quartos</span>
        <select name="quartos" [(ngModel)]="quartos">
          <option [ngValue]="0">Quartos</option>
          <option [ngValue]="1">1 quarto</option>
          <option [ngValue]="2">2 quartos</option>
          <option [ngValue]="3">3 quartos</option>
          <option [ngValue]="4">4 ou mais</option>
        </select>
      </label>
      <button class="go" type="submit" aria-label="Buscar imóveis"><icon name="search" [stroke]="2" /><span>Buscar</span></button>
    </form>`,
  styles: `
    .bar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #fff; border-radius: 18px; padding: 8px;
      box-shadow: var(--shadow-lg); color: var(--ink); }
    .bar.flat { box-shadow: none; border: 1px solid var(--line); }
    .q { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 0 14px; min-height: 52px; color: var(--muted);
      border-bottom: 1px solid var(--line); }
    .q input { flex: 1; border: 0; outline: 0; font-size: 16px; min-height: 48px; background: transparent; color: var(--ink); min-width: 0; }
    .sel select { width: 100%; min-height: 48px; border: 0; background: var(--paper); border-radius: 12px; padding: 0 12px; font-size: 15px; outline: 0; }
    .go { grid-column: 1 / -1; min-height: 52px; border: 0; border-radius: 12px; background: var(--orange); color: #fff; font-weight: 600;
      display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; transition: background .2s; }
    .go:hover { background: var(--orange-600); }
    @media (min-width: 820px) {
      .bar { grid-template-columns: 1fr auto auto auto; border-radius: 999px; padding: 8px 8px 8px 12px; align-items: center; }
      .q { grid-column: auto; border-bottom: 0; border-right: 1px solid var(--line); }
      .sel select { background: transparent; min-width: 160px; }
      .go { grid-column: auto; width: 56px; height: 56px; border-radius: 50%; padding: 0; }
      .go span { display: none; }
    }
  `,
})
export class SearchBar implements OnInit {
  private router = inject(Router);
  flat = input(false);
  initial = input<{ q?: string; tipo?: string; quartos?: number }>({});
  types = PROPERTY_TYPES.slice(0, 5);
  q = ''; tipo = ''; quartos = 0;

  ngOnInit() {
    const i = this.initial();
    this.q = i.q ?? ''; this.tipo = i.tipo ?? ''; this.quartos = Number(i.quartos ?? 0);
  }

  go() {
    pixel.track('Search', { search_string: this.q, content_category: this.tipo });
    this.router.navigate(['/imoveis'], {
      queryParams: { q: this.q || null, tipo: this.tipo || null, quartos: this.quartos || null },
      queryParamsHandling: 'merge',
    });
  }
}
