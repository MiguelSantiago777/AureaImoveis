import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { PhotoUrls } from '../core/api';

export interface CampaignResult { period: string; channel: string; invested: number | null; reach: number | null; leads: number | null; visits: number | null; status: string; }
export interface DiaryEntry { date: string; type: string; text: string; }

export interface Ficha {
  drive_folder_url: string; typology: string; broker_name: string; broker_creci: string; intake_date: string;
  exclusive: boolean; exclusive_until: string; other_agencies: string; sale_authorization: boolean; partner_agency: string;
  owner_name: string; owner_doc: string; owner_whatsapp: string; owner_email: string;
  min_price: number | null; payment_conditions: string[]; permuta_details: string;
  commission_pct: number | null; split_company_pct: number | null; split_capture_pct: number | null; split_sale_pct: number | null;
  photo_kind: string[]; photo_count_note: string; video_kinds: string[];
  site_link: string; portal_zap: string; portal_other: string; social_instagram: string; social_other: string;
  campaign: { budget: number | null; start: string; end: string; payment: string; platforms: string[]; objectives: string[]; audience: string; creatives: string; goal: string; };
  results: CampaignResult[]; diary: DiaryEntry[];
}

export interface AdminProperty {
  id: number; code: string; title: string; property_type: string; neighborhood: string; region: string;
  price: number | null; area_m2: number | null; bedrooms: number; suites: number; bathrooms: number; parking: number;
  condo_fee: number | null; iptu: number | null; iptu_period: string; description: string; highlights: string[]; leisure: string[];
  status: string; published: boolean; featured: boolean; sort_order: number;
  street: string; number: string; complement: string; building_name: string; city: string; cep: string;
  ficha: Ficha; photos: PhotoUrls[]; cover: PhotoUrls | null; created_at: string; updated_at: string;
  photo_count?: number; hidden_count?: number;
}

export interface Lead {
  id: number; kind: string; name: string; phone: string; email: string; data: Record<string, string>;
  message: string; status: string; notes: string; source: string; created_at: string;
}

export const ROOMS: { v: string; l: string }[] = [
  { v: 'sala', l: 'Sala' }, { v: 'varanda', l: 'Varanda' }, { v: 'corredor', l: 'Corredor' }, { v: 'jantar', l: 'Jantar' },
  { v: 'cozinha', l: 'Cozinha' }, { v: 'area_servico', l: 'Área de serviço' }, { v: 'quarto', l: 'Quarto' }, { v: 'suite', l: 'Suíte' },
  { v: 'banheiro', l: 'Banheiro' }, { v: 'lazer', l: 'Lazer' }, { v: 'fachada', l: 'Fachada' }, { v: 'outros', l: 'Outros' },
];

export function emptyFicha(): Ficha {
  return {
    drive_folder_url: '', typology: '', broker_name: '', broker_creci: '', intake_date: '', exclusive: false, exclusive_until: '',
    other_agencies: '', sale_authorization: false, partner_agency: '', owner_name: '', owner_doc: '', owner_whatsapp: '', owner_email: '',
    min_price: null, payment_conditions: [], permuta_details: '', commission_pct: null, split_company_pct: null, split_capture_pct: null,
    split_sale_pct: null, photo_kind: [], photo_count_note: '', video_kinds: [], site_link: '', portal_zap: '', portal_other: '',
    social_instagram: '', social_other: '',
    campaign: { budget: null, start: '', end: '', payment: '', platforms: [], objectives: [], audience: '', creatives: '', goal: '' },
    results: [], diary: [],
  };
}

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private http = inject(HttpClient);
  private b = '/api/admin';

  stats() { return firstValueFrom(this.http.get<Record<string, number>>(`${this.b}/stats`)); }
  list() { return firstValueFrom(this.http.get<AdminProperty[]>(`${this.b}/properties`)); }
  get(id: number) { return firstValueFrom(this.http.get<AdminProperty>(`${this.b}/properties/${id}`)); }
  create(body: Partial<AdminProperty>) { return firstValueFrom(this.http.post<AdminProperty>(`${this.b}/properties`, body)); }
  save(id: number, body: AdminProperty) { return firstValueFrom(this.http.put<AdminProperty>(`${this.b}/properties/${id}`, body)); }
  remove(id: number) { return firstValueFrom(this.http.delete(`${this.b}/properties/${id}`)); }

  upload(id: number, files: File[]): Observable<HttpEvent<{ property: AdminProperty; errors: string[] }>> {
    const fd = new FormData();
    files.forEach(f => fd.append('files', f, f.name));
    return this.http.post<{ property: AdminProperty; errors: string[] }>(`${this.b}/properties/${id}/photos`, fd, { reportProgress: true, observe: 'events' });
  }
  savePhotos(id: number, body: { order: number[]; cover_id: number | null; photos: { id: number; room: string; caption: string; hidden: boolean }[] }) {
    return firstValueFrom(this.http.put<AdminProperty>(`${this.b}/properties/${id}/photos`, body));
  }
  autoOrder(id: number) { return firstValueFrom(this.http.post<AdminProperty>(`${this.b}/properties/${id}/photos/auto-order`, {})); }
  deletePhoto(id: number, photoId: number) { return firstValueFrom(this.http.delete<AdminProperty>(`${this.b}/properties/${id}/photos/${photoId}`)); }

  leads(status = '') { return firstValueFrom(this.http.get<Lead[]>(`${this.b}/leads`, { params: status ? { status } : {} })); }
  patchLead(id: number, body: Partial<Lead>) { return firstValueFrom(this.http.patch<Lead>(`${this.b}/leads/${id}`, body)); }
  deleteLead(id: number) { return firstValueFrom(this.http.delete(`${this.b}/leads/${id}`)); }

  settings() { return firstValueFrom(this.http.get<Record<string, string>>(`${this.b}/settings`)); }
  saveSettings(s: Record<string, string>) { return firstValueFrom(this.http.put<Record<string, string>>(`${this.b}/settings`, s)); }
  uploadVideo(file: File) {
    const fd = new FormData(); fd.append('file', file, file.name);
    return this.http.post<{ url: string }>(`${this.b}/settings/hero-video`, fd, { reportProgress: true, observe: 'events' });
  }
  changePassword(current: string, next: string) { return firstValueFrom(this.http.post('/api/auth/password', { current, new: next })); }
}

export { HttpEventType };
