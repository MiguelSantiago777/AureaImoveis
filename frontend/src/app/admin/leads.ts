import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon, WaIcon } from '../shared/ui';
import { AdminApi, Lead } from './admin-api';

const LABELS: Record<string, string> = {
  neighborhood: 'Bairro', property_type: 'Tipo', bedrooms: 'Quartos', area_m2: 'Área (m²)', address: 'Endereço',
  expected_price: 'Valor esperado', condo_fee: 'Condomínio', best_time: 'Melhor horário', property_code: 'Imóvel',
};

@Component({
  selector: 'admin-leads',
  imports: [FormsModule, DatePipe, Icon, WaIcon],
  template: `
    <div class="page-head">
      <div><h1>Leads</h1><p>Pedidos de “Avaliar meu imóvel” recebidos pelo site</p></div>
      <a class="btn btn-outline btn-sm" href="/api/admin/leads.csv"><icon name="doc" /> Exportar planilha (CSV)</a>
    </div>
    <div class="chips">
      @for (s of statuses; track s.v) {
        <button class="chip" [class.active]="filter() === s.v" (click)="setFilter(s.v)">{{ s.l }}</button>
      }
    </div>
    <div class="list">
      @for (l of leads(); track l.id) {
        <article class="panel lead" [class.new]="l.status === 'novo'">
          <header>
            <div>
              <h2>{{ l.name }}</h2>
              <p class="meta">{{ l.created_at | date:'dd/MM/yyyy HH:mm' }} · {{ l.kind === 'avaliacao' ? 'Avaliar meu imóvel' : l.kind }}</p>
            </div>
            <select [ngModel]="l.status" (ngModelChange)="patch(l, { status: $event })" [name]="'st' + l.id" aria-label="Status">
              @for (s of statuses.slice(1); track s.v) { <option [value]="s.v">{{ s.l }}</option> }
            </select>
          </header>
          <div class="contact">
            <a class="btn btn-wa btn-sm" [href]="waLink(l)" target="_blank" rel="noopener"><wa-icon /> {{ l.phone }}</a>
            @if (l.email) { <a class="btn btn-outline btn-sm" [href]="'mailto:' + l.email"><icon name="mail" /> {{ l.email }}</a> }
          </div>
          <dl class="data">
            @for (k of keys(l); track k) { <div><dt>{{ label(k) }}</dt><dd>{{ l.data[k] }}</dd></div> }
          </dl>
          @if (l.message) { <p class="msg">“{{ l.message }}”</p> }
          <div class="field notes"><label>Anotações internas</label>
            <textarea rows="2" [ngModel]="l.notes" (blur)="saveNotes(l, $any($event.target).value)" [name]="'n' + l.id"></textarea></div>
          <button class="del" (click)="remove(l)">Excluir lead</button>
        </article>
      } @empty {
        <div class="panel empty">Nenhum lead {{ filter() ? 'com este status' : 'ainda' }}.</div>
      }
    </div>`,
  styleUrls: ['./admin.scss'],
  styles: `
    .chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .list { display: grid; gap: 14px; }
    @media (min-width: 1000px) { .list { grid-template-columns: 1fr 1fr; } }
    .lead { display: flex; flex-direction: column; gap: 14px; }
    .lead.new { border-left: 4px solid var(--orange); }
    header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
    header h2 { font-size: 18px; }
    header select { min-height: 36px; border: 1px solid var(--line); border-radius: 8px; padding: 0 8px; background: #fff; }
    .meta { font-size: 12px; color: var(--muted); }
    .contact { display: flex; flex-wrap: wrap; gap: 8px; }
    .data { margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
    .data dt { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
    .data dd { margin: 0; font-weight: 500; }
    .msg { background: var(--paper); border-radius: 10px; padding: 12px; font-size: 14px; color: #444; }
    .notes textarea { min-height: 60px; }
    .del { align-self: flex-end; background: none; border: 0; color: var(--muted); font-size: 12px; text-decoration: underline; }
    .empty { text-align: center; color: var(--muted); }
  `,
})
export class AdminLeads implements OnInit {
  private api = inject(AdminApi);
  leads = signal<Lead[]>([]);
  filter = signal('');
  statuses = [
    { v: '', l: 'Todos' }, { v: 'novo', l: 'Novo' }, { v: 'em_contato', l: 'Em contato' },
    { v: 'concluido', l: 'Concluído' }, { v: 'descartado', l: 'Descartado' },
  ];

  ngOnInit() { this.load(); }
  async load() { this.leads.set(await this.api.leads(this.filter())); }
  setFilter(v: string) { this.filter.set(v); this.load(); }
  keys(l: Lead) { return Object.keys(l.data || {}).filter(k => l.data[k]); }
  label(k: string) { return LABELS[k] ?? k; }
  waLink(l: Lead) {
    let d = l.phone.replace(/\D/g, '');
    if (d.length <= 11) d = '55' + d;
    const first = l.name.split(' ')[0];
    return `https://wa.me/${d}?text=${encodeURIComponent(`Olá, ${first}! Aqui é da Áurea Empreendimentos. Recebemos seu pedido de avaliação do imóvel pelo site.`)}`;
  }
  async patch(l: Lead, body: Partial<Lead>) {
    const u = await this.api.patchLead(l.id, body);
    this.leads.set(this.leads().map(x => x.id === u.id ? u : x));
  }
  saveNotes(l: Lead, notes: string) { if (notes !== l.notes) this.patch(l, { notes }); }
  async remove(l: Lead) {
    if (!confirm(`Excluir o lead de ${l.name}?`)) return;
    await this.api.deleteLead(l.id);
    this.leads.set(this.leads().filter(x => x.id !== l.id));
  }
}
