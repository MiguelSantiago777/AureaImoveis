import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BrlPipe, Icon } from '../shared/ui';
import { AdminApi, AdminProperty, emptyFicha } from './admin-api';

@Component({
  selector: 'admin-properties',
  imports: [RouterLink, BrlPipe, Icon, FormsModule],
  template: `
    <div class="page-head">
      <div><h1>Imóveis</h1><p>{{ items().length }} cadastrados · {{ published() }} publicados no site</p></div>
      <button class="btn btn-primary" (click)="create()" [disabled]="creating()"><icon name="plus" /> Novo imóvel</button>
    </div>
    <div class="filter"><input class="input" placeholder="Filtrar por código, título ou bairro" [(ngModel)]="q" name="q"></div>
    <div class="list">
      @for (p of filtered(); track p.id) {
        <a class="row" [routerLink]="['/admin/imoveis', p.id]">
          <div class="thumb">
            @if (p.cover) { <img [src]="p.cover.thumb" alt=""> } @else { <icon name="image" /> }
          </div>
          <div class="info">
            <div class="line1"><strong>{{ p.code }}</strong>
              @if (p.published) { <span class="pill-status st-pub">No site</span> } @else { <span class="pill-status st-draft">Rascunho</span> }
              @if (p.status === 'reservado') { <span class="pill-status st-res">Reservado</span> }
              @if (p.status === 'vendido') { <span class="pill-status st-sold">Vendido</span> }
              @if (p.featured) { <span class="pill-status st-res">Destaque</span> }
            </div>
            <div class="t">{{ p.title || p.property_type }}</div>
            <div class="m">{{ p.neighborhood }} · {{ p.photo_count }} fotos{{ p.hidden_count ? ' (' + p.hidden_count + ' ocultas)' : '' }}</div>
          </div>
          <div class="price">{{ p.price ? (p.price | brl) : '—' }}</div>
          <icon name="arrowR" class="go" />
        </a>
      } @empty {
        @if (!loading()) { <div class="panel empty">Nenhum imóvel ainda. Clique em “Novo imóvel”.</div> }
      }
    </div>`,
  styleUrls: ['./admin.scss'],
  styles: `
    .filter { margin-bottom: 16px; max-width: 420px; }
    .list { display: flex; flex-direction: column; gap: 10px; }
    .row { display: grid; grid-template-columns: 76px 1fr auto; gap: 14px; align-items: center; background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 10px; transition: border-color .2s, box-shadow .2s; }
    .row:hover { border-color: #ccc; box-shadow: var(--shadow); }
    .thumb { width: 76px; height: 60px; border-radius: 10px; overflow: hidden; background: var(--paper); display: grid; place-items: center; color: var(--muted); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .line1 { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .t { font-weight: 500; margin-top: 2px; }
    .m { font-size: 13px; color: var(--muted); }
    .price { display: none; font-weight: 600; }
    .go { color: var(--muted); }
    @media (min-width: 700px) { .row { grid-template-columns: 96px 1fr auto auto; } .thumb { width: 96px; height: 70px; } .price { display: block; } }
    .empty { text-align: center; color: var(--muted); }
  `,
})
export class AdminProperties implements OnInit {
  private api = inject(AdminApi);
  private router = inject(Router);
  items = signal<AdminProperty[]>([]);
  loading = signal(true);
  creating = signal(false);
  q = '';
  published = computed(() => this.items().filter(p => p.published).length);

  filtered() {
    const q = this.q.toLowerCase().trim();
    return q ? this.items().filter(p => `${p.code} ${p.title} ${p.neighborhood}`.toLowerCase().includes(q)) : this.items();
  }

  async ngOnInit() {
    try { this.items.set(await this.api.list()); } finally { this.loading.set(false); }
  }

  async create() {
    this.creating.set(true);
    try {
      const p = await this.api.create({ title: '', published: false, ficha: emptyFicha() });
      this.router.navigate(['/admin/imoveis', p.id]);
    } finally { this.creating.set(false); }
  }
}
