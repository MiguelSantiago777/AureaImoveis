import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SiteSettings } from './api';

declare global {
  interface Window { __AUREA__?: Partial<SiteSettings>; fbq?: (...args: unknown[]) => void; }
}

const FALLBACK: SiteSettings = {
  whatsapp_number: '', phone_display: '', contact_email: '', instagram_url: '', facebook_url: '',
  office_address: 'Av. Embaixador Abelardo Bueno, 3330 – Flex Tower, Barra Olímpica, Rio de Janeiro/RJ',
  office_hours: 'Segunda a sexta, das 10h às 18h', creci: '', meta_pixel_id: '',
  hero_video_url: '', hero_poster_url: '',
  hero_title: 'Seu novo imóvel começa aqui',
  hero_subtitle: 'Imóveis prontos na Barra Olímpica, Barra da Tijuca, Recreio e Jacarepaguá.',
};

/** Settings are injected into index.html by the server (no extra request). */
@Injectable({ providedIn: 'root' })
export class Site {
  readonly settings: SiteSettings = { ...FALLBACK, ...(window.__AUREA__ || {}) };
  private title = inject(Title);
  private meta = inject(Meta);

  setPage(title: string, description?: string) {
    this.title.setTitle(title);
    if (description) this.meta.updateTag({ name: 'description', content: description });
  }
}

/** Meta Pixel helpers – no-ops when the pixel is not configured. */
export const pixel = {
  track(event: string, data?: Record<string, unknown>) { try { window.fbq?.('track', event, data); } catch { /* ignore */ } },
  custom(event: string, data?: Record<string, unknown>) { try { window.fbq?.('trackCustom', event, data); } catch { /* ignore */ } },
};

export function brl(v: number | null | undefined, digits = 0): string {
  if (v === null || v === undefined || isNaN(v as number)) return '';
  return (v as number).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: digits, minimumFractionDigits: digits });
}
