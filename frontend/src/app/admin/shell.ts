import { Component, OnInit, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth';
import { Icon, Logo } from '../shared/ui';
import { AdminApi } from './admin-api';

@Component({
  selector: 'admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  template: `
    <div class="shell">
      <aside class="side" [class.open]="open()">
        <div class="brand"><aurea-logo [height]="38" /></div>
        <nav (click)="open.set(false)">
          <a routerLink="/admin/imoveis" routerLinkActive="on"><icon name="home" /> Imóveis</a>
          <a routerLink="/admin/leads" routerLinkActive="on"><icon name="users" /> Leads @if (newLeads()) { <span class="dot">{{ newLeads() }}</span> }</a>
          <a routerLink="/admin/config" routerLinkActive="on"><icon name="settings" /> Configurações</a>
          <a href="/" target="_blank" rel="noopener"><icon name="external" /> Ver o site</a>
        </nav>
        <div class="me">
          <span>{{ auth.user()?.email }}</span>
          <button (click)="logout()"><icon name="logout" /> Sair</button>
        </div>
      </aside>
      <div class="body">
        <header class="mob">
          <button (click)="open.set(!open())" aria-label="Menu"><icon [name]="open() ? 'close' : 'menu'" /></button>
          <aurea-logo [height]="32" />
          <span></span>
        </header>
        <main class="content"><router-outlet /></main>
      </div>
    </div>`,
  styles: `
    :host { display: block; background: #f5f4f1; min-height: 100svh; }
    .shell { display: flex; min-height: 100svh; }
    .side { position: fixed; inset: 0 auto 0 0; width: 250px; background: #fff; border-right: 1px solid var(--line); display: flex; flex-direction: column; padding: 22px 14px; z-index: 40;
      transform: translateX(-100%); transition: transform .3s var(--ease); }
    .side.open { transform: none; box-shadow: var(--shadow-lg); }
    @media (min-width: 960px) { .side { transform: none; position: sticky; top: 0; height: 100svh; } }
    .brand { padding: 0 10px 22px; }
    nav { display: flex; flex-direction: column; gap: 4px; }
    nav a { display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 10px; font-size: 15px; font-weight: 500; color: var(--graphite); }
    nav a:hover { background: var(--paper); }
    nav a.on { background: var(--orange-50); color: var(--orange-600); }
    .dot { margin-left: auto; background: var(--orange); color: #fff; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 1px 8px; }
    .me { margin-top: auto; border-top: 1px solid var(--line); padding: 16px 10px 0; font-size: 12px; color: var(--muted); display: flex; flex-direction: column; gap: 8px; word-break: break-all; }
    .me button { background: none; border: 0; padding: 0; display: flex; gap: 8px; align-items: center; color: var(--graphite); font-weight: 600; font-size: 14px; }
    .body { flex: 1; min-width: 0; }
    .mob { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; height: 60px; padding: 0 12px; background: #fff; border-bottom: 1px solid var(--line); }
    .mob button { background: none; border: 0; width: 44px; height: 44px; font-size: 22px; display: grid; place-items: center; }
    @media (min-width: 960px) { .mob { display: none; } }
    .content { padding: 20px 14px 80px; max-width: 1200px; margin: 0 auto; }
    @media (min-width: 760px) { .content { padding: 32px 32px 80px; } }
  `,
})
export class AdminShell implements OnInit {
  auth = inject(AuthService);
  private api = inject(AdminApi);
  private router = inject(Router);
  open = signal(false);
  newLeads = signal(0);

  ngOnInit() {
    this.refresh();
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.refresh());
  }
  async refresh() { try { this.newLeads.set((await this.api.stats())['leads_new'] ?? 0); } catch { /* ignore */ } }
  async logout() { await this.auth.logout(); this.router.navigate(['/admin/login']); }
}
