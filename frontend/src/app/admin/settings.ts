import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { errorMessage } from '../core/auth';
import { Icon } from '../shared/ui';
import { AdminApi, HttpEventType } from './admin-api';

@Component({
  selector: 'admin-settings',
  imports: [FormsModule, Icon],
  template: `
    <div class="page-head"><div><h1>Configurações</h1><p>Contato, vídeo do topo, Pixel da Meta e senha</p></div>
      <button class="btn btn-primary btn-sm" (click)="save()" [disabled]="saving()">{{ saving() ? 'Salvando...' : 'Salvar configurações' }}</button></div>
    @if (msg()) { <p class="ok-msg">{{ msg() }}</p> }
    @if (s(); as s) {
      <section class="panel">
        <h2>Contato</h2>
        <p class="hint">O número de WhatsApp recebe todas as mensagens automáticas do site. Use DDI + DDD + número, só dígitos (ex.: 5521999998888).</p>
        <div class="fgrid">
          <div class="field"><label>WhatsApp (só números)</label><input [(ngModel)]="s['whatsapp_number']" name="wa" inputmode="numeric"></div>
          <div class="field"><label>Telefone exibido</label><input [(ngModel)]="s['phone_display']" name="ph"></div>
          <div class="field"><label>E-mail</label><input [(ngModel)]="s['contact_email']" name="em"></div>
          <div class="field"><label>CRECI da empresa</label><input [(ngModel)]="s['creci']" name="creci"></div>
          <div class="field"><label>Instagram (URL)</label><input [(ngModel)]="s['instagram_url']" name="ig"></div>
          <div class="field"><label>Facebook (URL)</label><input [(ngModel)]="s['facebook_url']" name="fb"></div>
          <div class="field span2"><label>Endereço do escritório</label><input [(ngModel)]="s['office_address']" name="addr"></div>
          <div class="field span2"><label>Horário de atendimento</label><input [(ngModel)]="s['office_hours']" name="hours"></div>
        </div>
      </section>

      <section class="panel">
        <h2>Topo da página inicial</h2>
        <p class="hint">O vídeo roda sem som, em loop, por trás do título. Prefira MP4 de 10 a 30 segundos, 1280×720 ou 1920×1080, até {{ 60 }} MB.</p>
        <div class="fgrid">
          <div class="field span2"><label>Título</label><input [(ngModel)]="s['hero_title']" name="ht"></div>
          <div class="field span2"><label>Subtítulo</label><textarea [(ngModel)]="s['hero_subtitle']" name="hs" rows="2"></textarea></div>
          <div class="field span2"><label>URL do vídeo de fundo</label><input [(ngModel)]="s['hero_video_url']" name="hv"></div>
          <div class="field span2"><label>Imagem de capa do vídeo (opcional, aparece enquanto o vídeo carrega)</label><input [(ngModel)]="s['hero_poster_url']" name="hp"></div>
        </div>
        <label class="btn btn-outline btn-sm up">
          <input type="file" accept="video/mp4" (change)="uploadVideo($any($event.target).files?.[0])">
          <icon name="upload" /> {{ videoProgress() !== null ? 'Enviando ' + videoProgress() + '%' : 'Enviar vídeo próprio (MP4)' }}
        </label>
        @if (s['hero_video_url']) { <video class="preview" [src]="s['hero_video_url']" muted loop autoplay playsinline></video> }
      </section>

      <section class="panel">
        <h2>Pixel da Meta (Facebook / Instagram Ads)</h2>
        <p class="hint">Cole só o número do Pixel. O site registra PageView, ViewContent (ficha do imóvel), Search, Contact e Lead (cliques no WhatsApp e formulário de avaliação).</p>
        <div class="field"><label>ID do Pixel</label><input [(ngModel)]="s['meta_pixel_id']" name="px" inputmode="numeric" placeholder="123456789012345"></div>
      </section>
    }

    <section class="panel">
      <h2>Trocar minha senha</h2>
      <div class="fgrid">
        <div class="field"><label>Senha atual</label><input type="password" [(ngModel)]="pw.current" name="pc" autocomplete="current-password"></div>
        <div class="field"><label>Nova senha (mín. 10 caracteres)</label><input type="password" [(ngModel)]="pw.next" name="pn" autocomplete="new-password"></div>
      </div>
      @if (pwMsg()) { <p [class]="pwOk() ? 'ok-msg' : 'err'">{{ pwMsg() }}</p> }
      <button class="btn btn-outline btn-sm" style="margin-top:14px" (click)="changePw()">Atualizar senha</button>
    </section>`,
  styleUrls: ['./admin.scss'],
  styles: `
    .up { position: relative; margin-top: 16px; overflow: hidden; }
    .up input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .preview { margin-top: 16px; width: 100%; max-width: 480px; border-radius: 12px; aspect-ratio: 16/9; object-fit: cover; background: #222; }
  `,
})
export class AdminSettings implements OnInit {
  private api = inject(AdminApi);
  s = signal<Record<string, string> | null>(null);
  saving = signal(false);
  msg = signal('');
  videoProgress = signal<number | null>(null);
  pw = { current: '', next: '' };
  pwMsg = signal(''); pwOk = signal(false);

  async ngOnInit() { this.s.set(await this.api.settings()); }

  async save() {
    const s = this.s();
    if (!s) return;
    this.saving.set(true);
    try {
      s['whatsapp_number'] = (s['whatsapp_number'] || '').replace(/\D/g, '');
      s['meta_pixel_id'] = (s['meta_pixel_id'] || '').replace(/\D/g, '');
      this.s.set(await this.api.saveSettings(s));
      this.msg.set('Configurações salvas. Recarregue o site para ver as mudanças.');
    } catch (e) { this.msg.set(errorMessage(e)); }
    finally { this.saving.set(false); }
  }

  uploadVideo(file?: File) {
    if (!file) return;
    this.videoProgress.set(0);
    this.api.uploadVideo(file).subscribe({
      next: ev => {
        if (ev.type === HttpEventType.UploadProgress && ev.total) this.videoProgress.set(Math.round(100 * ev.loaded / ev.total));
        if (ev.type === HttpEventType.Response && ev.body) {
          this.s.set({ ...this.s()!, hero_video_url: ev.body.url });
          this.videoProgress.set(null);
          this.msg.set('Vídeo enviado e já em uso no site.');
        }
      },
      error: e => { this.videoProgress.set(null); this.msg.set(errorMessage(e, 'Falha ao enviar o vídeo.')); },
    });
  }

  async changePw() {
    try {
      await this.api.changePassword(this.pw.current, this.pw.next);
      this.pwOk.set(true); this.pwMsg.set('Senha atualizada.'); this.pw = { current: '', next: '' };
    } catch (e) { this.pwOk.set(false); this.pwMsg.set(errorMessage(e, 'Não foi possível trocar a senha.')); }
  }
}
