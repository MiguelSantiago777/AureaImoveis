import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Filters, NEIGHBORHOODS, PropertyCard, PublicApi, waService } from '../core/api';
import { Site } from '../core/site';
import { PropertyCardComponent } from '../shared/property-card';
import { SearchBar } from '../shared/search-bar';
import { Icon } from '../shared/ui';

@Component({
  selector: 'listing-page',
  imports: [PropertyCardComponent, SearchBar, Icon, RouterLink],
  template: `
    <section class="head">
      <div class="container">
        <nav class="crumbs" aria-label="Você está em"><a routerLink="/">Início</a> <span>/</span> Imóveis</nav>
        <h1>{{ filters().bairro ? 'Imóveis à venda em ' + filters().bairro : 'Imóveis à venda' }}</h1>
        <p>{{ loading() ? 'Carregando...' : items().length + (items().length === 1 ? ' imóvel encontrado' : ' imóveis encontrados') }}</p>
        @if (ready()) { <div class="search"><search-bar [flat]="true" [initial]="filters()" /></div> }
        <div class="chips" role="group" aria-label="Bairro">
          <button class="chip" [class.active]="!filters().bairro" (click)="setBairro('')">Todos os bairros</button>
          @for (n of hoods; track n) {
            <button class="chip" [class.active]="filters().bairro === n" (click)="setBairro(n)">{{ n }}</button>
          }
        </div>
      </div>
    </section>
    <section class="container results">
      <div class="grid">
        @for (p of items(); track p.code) { <property-card [item]="p" /> }
        @empty {
          @if (!loading()) {
            <div class="empty">
              <icon name="search" />
              <h2>Nenhum imóvel com esses filtros</h2>
              <p>Tente outra combinação ou conte para a gente o que você procura: buscamos para você.</p>
              <div class="actions">
                <button class="btn btn-outline btn-sm" (click)="clear()">Limpar filtros</button>
                <a class="btn btn-primary btn-sm" [href]="wa('encomenda')" target="_blank" rel="noopener">Imóvel sob encomenda</a>
              </div>
            </div>
          }
        }
      </div>
    </section>`,
  styles: `
    .head { background: var(--paper); padding: 120px 0 36px; border-bottom: 1px solid var(--line); }
    .crumbs { font-size: 13px; color: var(--muted); margin-bottom: 14px; } .crumbs a:hover { color: var(--orange); } .crumbs span { margin: 0 6px; }
    h1 { font-size: clamp(28px, 4vw, 44px); font-weight: 400; }
    .head p { color: var(--muted); margin-top: 8px; }
    .search { margin-top: 24px; }
    .chips { display: flex; gap: 8px; margin-top: 20px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
    .chips .chip { flex: none; }
    .results { padding-top: 40px; padding-bottom: 96px; }
    .grid { display: grid; gap: 24px; grid-template-columns: 1fr; }
    @media (min-width: 700px) { .grid { grid-template-columns: 1fr 1fr; } }
    @media (min-width: 1100px) { .grid { grid-template-columns: repeat(3, 1fr); } }
    .empty { grid-column: 1 / -1; text-align: center; padding: 64px 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; color: var(--muted); }
    .empty icon { font-size: 36px; color: var(--orange); }
    .empty h2 { color: var(--ink); font-size: 22px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 8px; }
  `,
})
export class Listing implements OnInit {
  private api = inject(PublicApi);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private site = inject(Site);
  private destroyRef = inject(DestroyRef);
  hoods = NEIGHBORHOODS;
  wa = waService;
  items = signal<PropertyCard[]>([]);
  loading = signal(true);
  ready = signal(false);
  filters = signal<Filters>({});

  ngOnInit() {
    const sub = this.route.queryParamMap.subscribe(async qp => {
      const f: Filters = { q: qp.get('q') ?? '', tipo: qp.get('tipo') ?? '', quartos: Number(qp.get('quartos') ?? 0), bairro: qp.get('bairro') ?? '' };
      this.filters.set(f);
      // re-create the search bar so it picks up new initial values
      this.ready.set(false); queueMicrotask(() => this.ready.set(true));
      this.site.setPage(f.bairro ? `Imóveis à venda em ${f.bairro} | Áurea Empreendimentos` : 'Imóveis à venda na Barra e região | Áurea Empreendimentos');
      this.loading.set(true);
      try { this.items.set(await this.api.properties(f)); } finally { this.loading.set(false); }
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  setBairro(b: string) { this.router.navigate([], { queryParams: { bairro: b || null }, queryParamsHandling: 'merge' }); }
  clear() { this.router.navigate([], { queryParams: {} }); }
}
