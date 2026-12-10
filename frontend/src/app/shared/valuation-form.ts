import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NEIGHBORHOODS, PROPERTY_TYPES, PublicApi } from '../core/api';
import { errorMessage } from '../core/auth';
import { pixel } from '../core/site';
import { Icon } from './ui';

@Component({
  selector: 'valuation-form',
  imports: [FormsModule, Icon],
  template: `
    @if (sent()) {
      <div class="done">
        <span class="ok"><icon name="check" [stroke]="2.2" /></span>
        <h3>Recebemos seus dados</h3>
        <p>Um corretor da Áurea vai falar com você em breve, no horário de atendimento, para combinar a avaliação.</p>
        <button class="btn btn-outline btn-sm" (click)="sent.set(false)">Enviar outro imóvel</button>
      </div>
    } @else {
      <form #f="ngForm" (ngSubmit)="submit(f)" novalidate>
        <div class="row">
          <div class="field"><label for="v-name">Seu nome *</label>
            <input id="v-name" name="name" [(ngModel)]="m.name" required minlength="2" autocomplete="name"></div>
          <div class="field"><label for="v-phone">WhatsApp *</label>
            <input id="v-phone" name="phone" [(ngModel)]="m.phone" required minlength="8" inputmode="tel" autocomplete="tel" placeholder="(21) 9...."></div>
        </div>
        <div class="field"><label for="v-email">E-mail</label>
          <input id="v-email" name="email" type="email" [(ngModel)]="m.email" autocomplete="email"></div>
        <div class="row">
          <div class="field"><label for="v-type">Tipo de imóvel</label>
            <select id="v-type" name="ptype" [(ngModel)]="m.property_type">
              @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
            </select></div>
          <div class="field"><label for="v-nb">Bairro</label>
            <select id="v-nb" name="nb" [(ngModel)]="m.neighborhood">
              @for (n of neighborhoods; track n) { <option [value]="n">{{ n }}</option> }
              <option value="Outro">Outro</option>
            </select></div>
        </div>
        <div class="row three">
          <div class="field"><label for="v-bed">Quartos</label>
            <select id="v-bed" name="bed" [(ngModel)]="m.bedrooms">
              @for (b of ['1','2','3','4+']; track b) { <option [value]="b">{{ b }}</option> }
            </select></div>
          <div class="field"><label for="v-area">Área (m²)</label>
            <input id="v-area" name="area" [(ngModel)]="m.area_m2" inputmode="numeric"></div>
          <div class="field"><label for="v-price">Valor esperado</label>
            <input id="v-price" name="price" [(ngModel)]="m.expected_price" inputmode="numeric" placeholder="R$"></div>
        </div>
        <div class="field"><label for="v-msg">Conte um pouco sobre o imóvel</label>
          <textarea id="v-msg" name="message" [(ngModel)]="m.message" rows="3" placeholder="Condomínio, andar, se precisa de reforma, melhor horário para contato..."></textarea></div>
        <input class="hp" name="website" [(ngModel)]="m.website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="check"><input type="checkbox" name="consent" [(ngModel)]="m.consent" required>
          <span>Autorizo a Áurea a entrar em contato pelo WhatsApp, telefone ou e-mail sobre a avaliação do meu imóvel.</span></label>
        @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
        <button class="btn btn-primary btn-block" [disabled]="sending()">{{ sending() ? 'Enviando...' : 'Quero avaliar meu imóvel' }}</button>
      </form>
    }`,
  styles: `
    form { display: flex; flex-direction: column; gap: 16px; }
    .row { display: grid; gap: 16px; grid-template-columns: 1fr; }
    @media (min-width: 560px) { .row { grid-template-columns: 1fr 1fr; } .row.three { grid-template-columns: 1fr 1fr 1fr; } }
    .hp { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
    .err { color: var(--danger); font-size: 14px; }
    .done { text-align: center; padding: 32px 8px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .done h3 { font-size: 24px; }
    .done p { color: var(--muted); max-width: 380px; }
    .ok { width: 64px; height: 64px; border-radius: 50%; background: var(--orange-50); color: var(--orange); display: grid; place-items: center; font-size: 30px; }
  `,
})
export class ValuationForm {
  private api = inject(PublicApi);
  types = PROPERTY_TYPES.slice(0, 5);
  neighborhoods = NEIGHBORHOODS;
  m = this.blank();
  sending = signal(false);
  sent = signal(false);
  error = signal('');

  blank() {
    return { name: '', phone: '', email: '', property_type: 'Apartamento', neighborhood: 'Barra Olímpica', bedrooms: '3',
      area_m2: '', expected_price: '', message: '', website: '', consent: false };
  }

  async submit(f: NgForm) {
    this.error.set('');
    if (!this.m.name.trim() || this.m.phone.replace(/\D/g, '').length < 8) { this.error.set('Preencha seu nome e um WhatsApp válido.'); return; }
    if (!this.m.consent) { this.error.set('Marque a autorização de contato para enviar.'); return; }
    this.sending.set(true);
    try {
      const { name, phone, email, message, website, consent, ...data } = this.m;
      await this.api.sendLead({ kind: 'avaliacao', name, phone, email, message, website, consent, data, source: location.pathname });
      pixel.track('Lead', { content_name: 'avaliar_meu_imovel' });
      this.sent.set(true);
      this.m = this.blank();
      f.resetForm(this.m);
    } catch (e) {
      this.error.set(errorMessage(e, 'Não foi possível enviar agora. Tente de novo ou fale pelo WhatsApp.'));
    } finally {
      this.sending.set(false);
    }
  }
}
