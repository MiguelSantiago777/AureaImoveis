import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertyCard as Card } from '../core/api';
import { BrlPipe, Icon } from './ui';

@Component({
  selector: 'property-card',
  imports: [RouterLink, BrlPipe, Icon],
  template: `
    @let p = item();
    <a class="card" [routerLink]="['/imovel', p.code]" [attr.aria-label]="(p.title || p.property_type) + ', ' + p.neighborhood">
      <div class="media">
        @if (p.cover) {
          <img [src]="p.cover.medium" [attr.srcset]="p.cover.srcset" sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 400px"
               [alt]="p.title || p.property_type" loading="lazy" decoding="async" [width]="p.cover.width" [height]="p.cover.height">
        } @else {
          <div class="soon"><icon name="image" /><span>Fotos em breve</span></div>
        }
        <div class="tags">
          <span class="badge">{{ p.code }}</span>
          @if (p.status === 'reservado') { <span class="badge badge-orange">Reservado</span> }
          @if (p.status === 'vendido') { <span class="badge badge-orange">Vendido</span> }
        </div>
        @if (p.photo_count > 1) { <span class="count"><icon name="image" /> {{ p.photo_count }}</span> }
      </div>
      <div class="body">
        <p class="where"><icon name="pin" /> {{ p.neighborhood }}</p>
        <h3>{{ p.title || p.property_type }}</h3>
        <ul class="specs">
          @if (p.area_m2) { <li><icon name="area" /> {{ p.area_m2 }} m²</li> }
          @if (p.bedrooms) { <li><icon name="bed" /> {{ p.bedrooms }} {{ p.bedrooms > 1 ? 'quartos' : 'quarto' }}</li> }
          @if (p.parking) { <li><icon name="car" /> {{ p.parking }} {{ p.parking > 1 ? 'vagas' : 'vaga' }}</li> }
        </ul>
        <div class="foot">
          <strong class="price">{{ p.price ? (p.price | brl) : 'Consulte' }}</strong>
          <span class="more">Ver detalhes <icon name="arrowR" /></span>
        </div>
      </div>
    </a>`,
  styles: `
    .card { display:flex; flex-direction:column; height:100%; background:#fff; border-radius:var(--radius); overflow:hidden;
      border:1px solid var(--line); transition: transform .35s var(--ease), box-shadow .35s var(--ease); }
    .card:hover { transform: translateY(-4px); box-shadow: var(--shadow); }
    .media { position:relative; aspect-ratio: 4/3; background: var(--paper); overflow:hidden; }
    .media img { width:100%; height:100%; object-fit:cover; transition: transform 1s var(--ease); }
    .card:hover .media img { transform: scale(1.04); }
    .soon { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;
      color: var(--graphite); font-size:13px; letter-spacing:.12em; text-transform:uppercase;
      background: linear-gradient(135deg, #f3f0eb, #e9e5de); }
    .soon icon { font-size: 28px; color: var(--orange); }
    .tags { position:absolute; top:14px; left:14px; display:flex; gap:6px; }
    .count { position:absolute; bottom:12px; right:12px; display:inline-flex; gap:6px; align-items:center; font-size:12px; font-weight:600;
      color:#fff; background: rgba(0,0,0,.45); backdrop-filter: blur(6px); padding: 4px 10px; border-radius: 999px; }
    .body { padding: 20px 22px 22px; display:flex; flex-direction:column; gap:10px; flex:1; }
    .where { display:flex; align-items:center; gap:6px; color: var(--orange); font-size:12px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; }
    h3 { font-size: 18px; font-weight: 500; color: var(--ink); }
    .specs { list-style:none; padding:0; margin:0; display:flex; flex-wrap:wrap; gap: 6px 16px; color: var(--muted); font-size: 14px; }
    .specs li { display:flex; align-items:center; gap:6px; }
    .foot { margin-top:auto; padding-top: 14px; border-top: 1px solid var(--line); display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .price { font-size: 20px; font-weight: 600; color: var(--graphite-900); }
    .more { display:inline-flex; align-items:center; gap:6px; font-size:13px; font-weight:600; color: var(--graphite); }
    .card:hover .more { color: var(--orange); }
  `,
})
export class PropertyCardComponent {
  item = input.required<Card>();
}
