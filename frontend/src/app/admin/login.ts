import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, errorMessage } from '../core/auth';
import { Logo } from '../shared/ui';

@Component({
  selector: 'admin-login',
  imports: [FormsModule, Logo, RouterLink],
  template: `
    <main class="wrap">
      <form class="card" (ngSubmit)="submit()">
        <a routerLink="/" class="logo"><aurea-logo [height]="48" /></a>
        <h1>Acesso restrito</h1>
        <p>Painel de gestão de imóveis</p>
        <div class="field"><label for="em">E-mail</label><input id="em" name="email" type="email" [(ngModel)]="email" autocomplete="username" required></div>
        <div class="field"><label for="pw">Senha</label><input id="pw" name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required></div>
        @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
        <button class="btn btn-primary btn-block" [disabled]="busy()">{{ busy() ? 'Entrando...' : 'Entrar' }}</button>
      </form>
    </main>`,
  styles: `
    .wrap { min-height: 100svh; display: grid; place-items: center; padding: 20px; background: radial-gradient(circle at 80% 0%, rgba(240,126,26,.12), transparent 40%), var(--paper); }
    .card { width: 100%; max-width: 400px; background: #fff; border-radius: 20px; padding: 36px 28px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 16px; }
    .logo { align-self: center; margin-bottom: 8px; }
    h1 { font-size: 22px; text-align: center; } p { text-align: center; color: var(--muted); margin-top: -10px; font-size: 14px; }
    .err { color: var(--danger); font-size: 14px; text-align: left; margin: 0; }
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  email = ''; password = '';
  busy = signal(false);
  error = signal('');

  async submit() {
    this.busy.set(true); this.error.set('');
    try {
      await this.auth.login(this.email, this.password);
      this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('voltar') || '/admin');
    } catch (e) {
      this.error.set(errorMessage(e, 'Não foi possível entrar.'));
    } finally { this.busy.set(false); }
  }
}
