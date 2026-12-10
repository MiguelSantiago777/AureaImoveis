import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NEIGHBORHOODS, PropertyCard, PublicApi, waService } from '../core/api';
import { Site, pixel } from '../core/site';
import { PropertyCardComponent } from '../shared/property-card';
import { SearchBar } from '../shared/search-bar';
import { Icon, Reveal, WaIcon } from '../shared/ui';
import { ValuationForm } from '../shared/valuation-form';

@Component({
  selector: 'home-page',
  imports: [RouterLink, SearchBar, PropertyCardComponent, ValuationForm, Icon, WaIcon, Reveal],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private api = inject(PublicApi);
  private site = inject(Site);
  s = this.site.settings;
  wa = waService;
  video = viewChild<ElementRef<HTMLVideoElement>>('video');
  rail = viewChild<ElementRef<HTMLElement>>('rail');

  all = signal<PropertyCard[]>([]);
  loading = signal(true);
  counts = signal<Record<string, number>>({});
  bedFilter = signal(0);
  featured = computed(() => {
    const f = this.all().filter(p => p.featured && p.status !== 'vendido');
    return f.length ? f : this.all().slice(0, 6);
  });
  filtered = computed(() => {
    const b = this.bedFilter();
    return this.all().filter(p => !b || (b >= 4 ? p.bedrooms >= 4 : p.bedrooms === b));
  });
  neighborhoods = computed(() => NEIGHBORHOODS.map(name => ({
    name,
    count: this.counts()[name] ?? 0,
    cover: this.all().find(p => p.neighborhood === name && p.cover)?.cover ?? null,
  })));
  reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  faqs = [
    { q: 'Os imóveis precisam de reforma?', a: 'Cada ficha informa o estado do imóvel. Quando há algo a ajustar, contamos antes da visita, para você decidir com calma e já considerar esse custo na proposta.' },
    { q: 'Posso ver a planta do imóvel?', a: 'Sim. Quando a planta está disponível, enviamos pelo WhatsApp junto com as medidas dos cômodos. É só pedir no botão “Quero saber mais” do imóvel.' },
    { q: 'Qual o valor do condomínio e do IPTU?', a: 'Os valores aparecem na página de cada imóvel. Também explicamos o que está incluído no condomínio e se há alguma cota extra em andamento.' },
    { q: 'Vocês ajudam com o financiamento?', a: 'Sim. Fazemos a simulação com você, explicamos o uso do FGTS e acompanhamos a análise de crédito no banco até a assinatura.' },
    { q: 'Quero vender meu imóvel. Como funciona?', a: 'Começamos com uma avaliação gratuita. Depois cuidamos das fotos, do anúncio e das visitas, e você recebe notícias de cada etapa até a escritura.' },
  ];

  async ngOnInit() {
    this.site.setPage('Áurea Empreendimentos | Imóveis à venda na Barra e região');
    try {
      const [list, counts] = await Promise.all([this.api.properties(), this.api.neighborhoods()]);
      this.all.set(list);
      this.counts.set(counts);
    } finally { this.loading.set(false); }
  }

  onVideoReady() {
    const v = this.video()?.nativeElement;
    if (v) { v.muted = true; v.play().catch(() => {}); }
  }

  scrollRail(dir: number) {
    const r = this.rail()?.nativeElement;
    if (r) r.scrollBy({ left: dir * Math.min(r.clientWidth * .85, 820), behavior: 'smooth' });
  }

  service(name: string) { pixel.track('Contact', { content_name: 'servico_' + name }); }
}
