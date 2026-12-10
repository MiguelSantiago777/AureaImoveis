import { Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { PropertyCard, PropertyDetail, PublicApi, waProperty } from '../core/api';
import { Site, brl, pixel } from '../core/site';
import { Lightbox } from '../shared/lightbox';
import { PropertyCardComponent } from '../shared/property-card';
import { BrlPipe, Icon, WaIcon } from '../shared/ui';

@Component({
  selector: 'property-page',
  imports: [RouterLink, Lightbox, PropertyCardComponent, BrlPipe, Icon, WaIcon],
  templateUrl: './property-page.html',
  styleUrl: './property-page.scss',
})
export class PropertyPage implements OnDestroy {
  private api = inject(PublicApi);
  private site = inject(Site);
  private sanitizer = inject(DomSanitizer);

  code = input.required<string>();
  p = signal<PropertyDetail | null>(null);
  notFound = signal(false);
  similar = signal<PropertyCard[]>([]);
  lightboxAt = signal<number | null>(null);
  slide = signal(0);

  photos = computed(() => this.p()?.photos ?? []);
  mapUrl = computed<SafeResourceUrl | null>(() => {
    const p = this.p();
    if (!p) return null;
    // Only the neighborhood is sent to the map: never the address.
    const q = encodeURIComponent(`${p.neighborhood}, Rio de Janeiro - RJ`);
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://maps.google.com/maps?q=${q}&z=14&output=embed`);
  });
  specs = computed(() => {
    const p = this.p();
    if (!p) return [];
    return [
      p.area_m2 ? { icon: 'area', value: `${p.area_m2} m²`, label: 'Área' } : null,
      p.bedrooms ? { icon: 'bed', value: `${p.bedrooms}`, label: p.suites ? `quartos (${p.suites} suíte${p.suites > 1 ? 's' : ''})` : (p.bedrooms > 1 ? 'quartos' : 'quarto') } : null,
      p.bathrooms ? { icon: 'bath', value: `${p.bathrooms}`, label: p.bathrooms > 1 ? 'banheiros' : 'banheiro' } : null,
      p.parking ? { icon: 'car', value: `${p.parking}`, label: p.parking > 1 ? 'vagas' : 'vaga' } : null,
    ].filter(Boolean) as { icon: string; value: string; label: string }[];
  });

  constructor() {
    document.body.classList.add('has-sticky-cta');
    effect(() => { this.load(this.code()); });
  }
  ngOnDestroy() { document.body.classList.remove('has-sticky-cta'); }

  async load(code: string) {
    this.p.set(null); this.notFound.set(false); this.slide.set(0);
    try {
      const p = await this.api.property(code);
      this.p.set(p);
      const head = [p.property_type, p.bedrooms ? `${p.bedrooms} quartos` : '', p.neighborhood].filter(Boolean).join(' · ');
      this.site.setPage(`${p.title || head} | ${p.code} | Áurea Empreendimentos`, `${head}. ${brl(p.price)}. ${p.description}`.slice(0, 300));
      pixel.track('ViewContent', { content_ids: [p.code], content_type: 'home_listing', value: p.price, currency: 'BRL' });
      const others = await this.api.properties({ bairro: p.neighborhood });
      let sim = others.filter(o => o.code !== p.code);
      if (sim.length < 3) sim = [...sim, ...(await this.api.properties()).filter(o => o.code !== p.code && !sim.some(s => s.code === o.code))];
      this.similar.set(sim.slice(0, 3));
    } catch {
      this.notFound.set(true);
    }
  }

  wa(intent: 'interesse' | 'visita') { return waProperty(this.code().toUpperCase(), intent); }
  track(intent: string) {
    const p = this.p();
    pixel.track(intent === 'visita' ? 'Schedule' : 'Contact', { content_ids: [p?.code], content_name: intent });
    pixel.track('Lead', { content_ids: [p?.code], content_name: 'whatsapp_' + intent, value: p?.price, currency: 'BRL' });
  }
  onScroll(e: Event) {
    const el = e.target as HTMLElement;
    this.slide.set(Math.round(el.scrollLeft / el.clientWidth));
  }
  async share() {
    const p = this.p();
    if (!p) return;
    const data = { title: p.title, text: `${p.title} · ${p.neighborhood}`, url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch { /* cancelled */ } }
    else { await navigator.clipboard?.writeText(location.href); alert('Link copiado!'); }
  }
}
