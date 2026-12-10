import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface PhotoUrls {
  id: number; width: number; height: number; room: string; room_label: string; caption: string;
  thumb: string; medium: string; large: string; srcset: string;
  hidden?: boolean; is_cover?: boolean; position?: number; original_name?: string;
}

export interface PropertyCard {
  code: string; slug: string; title: string; property_type: string; neighborhood: string; region: string;
  price: number | null; area_m2: number | null; bedrooms: number; suites: number; bathrooms: number;
  parking: number; status: string; featured: boolean; cover: PhotoUrls | null; photo_count: number;
}

export interface PropertyDetail extends PropertyCard {
  description: string; highlights: string[]; leisure: string[];
  condo_fee: number | null; iptu: number | null; iptu_period: string; photos: PhotoUrls[];
}

export interface SiteSettings {
  whatsapp_number: string; phone_display: string; contact_email: string; instagram_url: string;
  facebook_url: string; office_address: string; office_hours: string; creci: string;
  meta_pixel_id: string; hero_video_url: string; hero_poster_url: string; hero_title: string; hero_subtitle: string;
}

export interface Filters { q?: string; tipo?: string; quartos?: number; bairro?: string; destaque?: boolean; }

export const NEIGHBORHOODS = ['Barra Olímpica', 'Barra da Tijuca', 'Recreio', 'Jacarepaguá'];
export const PROPERTY_TYPES = ['Apartamento', 'Cobertura', 'Casa', 'Casa em condomínio', 'Studio', 'Loft', 'Terreno', 'Sala comercial'];

@Injectable({ providedIn: 'root' })
export class PublicApi {
  private http = inject(HttpClient);

  properties(f: Filters = {}) {
    let params = new HttpParams();
    Object.entries(f).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 0 && v !== false) params = params.set(k, String(v)); });
    return firstValueFrom(this.http.get<PropertyCard[]>('/api/public/properties', { params }));
  }
  property(code: string) { return firstValueFrom(this.http.get<PropertyDetail>(`/api/public/properties/${code}`)); }
  neighborhoods() { return firstValueFrom(this.http.get<Record<string, number>>('/api/public/neighborhoods')); }
  sendLead(body: unknown) { return firstValueFrom(this.http.post<{ ok: boolean }>('/api/public/leads', body)); }
}

/** WhatsApp goes through the server so the street never appears in the page. */
export const waProperty = (code: string, intent: 'interesse' | 'visita') => `/go/whatsapp/imovel/${code}/${intent}`;
export const waService = (s: 'encomenda' | 'financiamento' | 'cadastro' | 'contato') => `/go/whatsapp/servico/${s}`;
