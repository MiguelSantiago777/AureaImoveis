import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, HostListener, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NEIGHBORHOODS, PROPERTY_TYPES, PhotoUrls } from '../core/api';
import { errorMessage } from '../core/auth';
import { brl } from '../core/site';
import { BrlPipe, Icon } from '../shared/ui';
import { AdminApi, AdminProperty, CampaignResult, Ficha, HttpEventType, ROOMS, emptyFicha } from './admin-api';

type Tab = 'anuncio' | 'fotos' | 'endereco' | 'ficha' | 'campanha' | 'diario';

@Component({
  selector: 'property-edit',
  imports: [FormsModule, RouterLink, Icon, BrlPipe, CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './property-edit.html',
  styleUrls: ['./admin.scss', './property-edit.scss'],
})
export class PropertyEdit implements OnInit {
  private api = inject(AdminApi);
  private router = inject(Router);

  id = input.required<string>();
  m = signal<AdminProperty | null>(null);
  photos = signal<PhotoUrls[]>([]);
  tab = signal<Tab>('anuncio');
  saving = signal(false);
  savedAt = signal('');
  error = signal('');
  uploading = signal<number | null>(null);
  uploadErrors = signal<string[]>([]);
  photoMsg = signal('');
  dragOver = signal(false);
  private snapshot = '';

  types = PROPERTY_TYPES;
  hoods = NEIGHBORHOODS;
  rooms = ROOMS;
  highlightsText = '';
  leisureText = '';

  tabs: { id: Tab; label: string }[] = [
    { id: 'anuncio', label: 'Anúncio' }, { id: 'fotos', label: 'Fotos' }, { id: 'endereco', label: 'Endereço' },
    { id: 'ficha', label: 'Ficha Mestre' }, { id: 'campanha', label: 'Campanhas' }, { id: 'diario', label: 'Diário de bordo' },
  ];
  payOptions = ['À vista', 'Financiamento bancário', 'Uso de FGTS', 'Estuda permuta'];
  photoKinds = ['Profissionais / tratadas', 'Celular'];
  videoKinds = ['Reels vertical (9:16)', 'Vídeo horizontal (16:9)', 'Tour 360°', 'Não possui'];
  platforms = ['Instagram / Facebook Ads (Meta)', 'Google Ads (Pesquisa)', 'Super Destaque Portal'];
  objectives = ['Geração de leads (formulário / WhatsApp)', 'Visualização de vídeo / tour (engajamento)', 'Alcance local / marca no bairro'];
  diaryTypes = ['Visita presencial', 'Report proprietário', 'Proposta recebida', 'Ajuste de preço', 'Contato', 'Outro'];

  visibleCount = computed(() => this.photos().filter(p => !p.hidden).length);
  /** Cover shown on the site: the starred photo, or else the first visible one. */
  coverId = computed(() => {
    const ph = this.photos();
    return (ph.find(p => p.is_cover && !p.hidden) ?? ph.find(p => !p.hidden))?.id ?? null;
  });

  async ngOnInit() { await this.load(); }

  async load() {
    const p = await this.api.get(+this.id());
    p.ficha = { ...emptyFicha(), ...(p.ficha || {}), campaign: { ...emptyFicha().campaign, ...(p.ficha?.campaign || {}) } };
    this.highlightsText = (p.highlights || []).join('\n');
    this.leisureText = (p.leisure || []).join('\n');
    this.m.set(p);
    this.photos.set(p.photos);
    this.snapshot = this.serialize();
  }

  private serialize() {
    const m = this.m();
    if (!m) return '';
    const { photos, cover, updated_at, ...rest } = m;
    return JSON.stringify({ ...rest, h: this.highlightsText, l: this.leisureText });
  }
  dirty() { return !!this.m() && this.serialize() !== this.snapshot; }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(e: BeforeUnloadEvent) { if (this.dirty()) { e.preventDefault(); } }

  async save() {
    const m = this.m();
    if (!m) return;
    this.saving.set(true); this.error.set('');
    try {
      m.highlights = this.lines(this.highlightsText);
      m.leisure = this.lines(this.leisureText);
      const saved = await this.api.save(m.id, m);
      saved.ficha = { ...emptyFicha(), ...saved.ficha };
      this.m.set(saved);
      this.photos.set(saved.photos);
      this.snapshot = this.serialize();
      this.savedAt.set(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      this.error.set(errorMessage(e, 'Não foi possível salvar.'));
    } finally { this.saving.set(false); }
  }

  async remove() {
    const m = this.m();
    if (!m || !confirm(`Excluir o imóvel ${m.code} e todas as fotos? Essa ação não pode ser desfeita.`)) return;
    await this.api.remove(m.id);
    this.router.navigate(['/admin/imoveis']);
  }

  lines(t: string) { return t.split('\n').map(s => s.trim()).filter(Boolean); }
  toggle(arr: string[], v: string) { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); }

  // ---------------- photos ----------------
  onFiles(list: FileList | null) {
    const m = this.m();
    if (!m || !list?.length) return;
    const files = Array.from(list);
    this.uploading.set(0); this.uploadErrors.set([]);
    this.api.upload(m.id, files).subscribe({
      next: ev => {
        if (ev.type === HttpEventType.UploadProgress && ev.total) this.uploading.set(Math.round(100 * ev.loaded / ev.total));
        if (ev.type === HttpEventType.Response && ev.body) {
          this.photos.set(ev.body.property.photos);
          this.uploadErrors.set(ev.body.errors);
          this.uploading.set(null);
          this.flash(`${files.length - ev.body.errors.length} foto(s) adicionada(s). Confira a ordem e o cômodo de cada uma.`);
        }
      },
      error: e => { this.uploading.set(null); this.uploadErrors.set([errorMessage(e, 'Falha no envio.')]); },
    });
  }
  drop(e: DragEvent) { e.preventDefault(); this.dragOver.set(false); this.onFiles(e.dataTransfer?.files ?? null); }

  reorder(ev: CdkDragDrop<PhotoUrls[]>) {
    const arr = [...this.photos()];
    moveItemInArray(arr, ev.previousIndex, ev.currentIndex);
    this.photos.set(arr);
    this.persistPhotos();
  }
  move(i: number, d: number) {
    const arr = [...this.photos()];
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    moveItemInArray(arr, i, j);
    this.photos.set(arr);
    this.persistPhotos();
  }
  setCover(p: PhotoUrls) {
    const unset = !!p.is_cover; // clicking the star again goes back to "first photo is the cover"
    this.photos.set(this.photos().map(x => ({ ...x, is_cover: !unset && x.id === p.id, hidden: x.id === p.id ? false : x.hidden })));
    this.persistPhotos();
  }
  toggleHidden(p: PhotoUrls) {
    if (p.is_cover && !p.hidden) { this.flash('A foto de capa não pode ficar oculta. Escolha outra capa antes.'); return; }
    this.photos.set(this.photos().map(x => x.id === p.id ? { ...x, hidden: !x.hidden } : x));
    this.persistPhotos();
  }
  setRoom(p: PhotoUrls, room: string) {
    this.photos.set(this.photos().map(x => x.id === p.id ? { ...x, room } : x));
    this.persistPhotos();
  }
  async deletePhoto(p: PhotoUrls) {
    const m = this.m();
    if (!m || !confirm('Excluir esta foto definitivamente?')) return;
    this.photos.set((await this.api.deletePhoto(m.id, p.id)).photos);
  }
  async autoOrder() {
    const m = this.m();
    if (!m) return;
    await this.persistPhotos();
    this.photos.set((await this.api.autoOrder(m.id)).photos);
    this.flash('Fotos ordenadas: sala, varanda, corredor, jantar, cozinha, serviço, quartos, banheiros e lazer.');
  }
  private photoTimer?: ReturnType<typeof setTimeout>;
  persistPhotos(): Promise<void> {
    const m = this.m();
    if (!m) return Promise.resolve();
    clearTimeout(this.photoTimer);
    return new Promise(resolve => {
      this.photoTimer = setTimeout(async () => {
        const ph = this.photos();
        try {
          const saved = await this.api.savePhotos(m.id, {
            order: ph.map(p => p.id),
            cover_id: ph.find(p => p.is_cover)?.id ?? 0,
            photos: ph.map(p => ({ id: p.id, room: p.room, caption: p.caption, hidden: !!p.hidden })),
          });
          this.photos.set(saved.photos);
          this.photoMsg.set('Alterações nas fotos salvas ✓');
        } catch (e) { this.photoMsg.set(errorMessage(e, 'Erro ao salvar as fotos.')); }
        resolve();
      }, 250);
    });
  }
  private flashTimer?: ReturnType<typeof setTimeout>;
  flash(msg: string) { this.photoMsg.set(msg); clearTimeout(this.flashTimer); this.flashTimer = setTimeout(() => this.photoMsg.set(''), 6000); }

  // ---------------- ficha computations ----------------
  daysInPortfolio(f: Ficha) {
    if (!f.intake_date) return null;
    return Math.max(0, Math.floor((Date.now() - new Date(f.intake_date + 'T00:00:00').getTime()) / 86400000));
  }
  pctOf(base: number | null | undefined, pct: number | null | undefined) { return base && pct ? base * pct / 100 : null; }
  fee() { const m = this.m(); return m ? this.pctOf(m.price, m.ficha.commission_pct) : null; }
  brl = brl;

  addResult() { this.m()!.ficha.results.push({ period: '', channel: 'Meta Ads', invested: null, reach: null, leads: null, visits: null, status: '' }); }
  addDiary() { this.m()!.ficha.diary.unshift({ date: new Date().toISOString().slice(0, 10), type: 'Visita presencial', text: '' }); }
  cpl(r: CampaignResult) { return r.invested && r.leads ? r.invested / r.leads : null; }
  totals() {
    const rs = this.m()?.ficha.results ?? [];
    const sum = (k: keyof CampaignResult) => rs.reduce((a, r) => a + (Number(r[k]) || 0), 0);
    const invested = sum('invested'), leads = sum('leads');
    return { invested, reach: sum('reach'), leads, visits: sum('visits'), cpl: leads ? invested / leads : null };
  }
  print() { window.print(); }
}
