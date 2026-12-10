import { Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { waService } from '../core/api';
import { Site, pixel } from '../core/site';
import { Icon, Logo, WaIcon } from '../shared/ui';

@Component({
  selector: 'site-layout',
  imports: [RouterOutlet, RouterLink, Logo, Icon, WaIcon],
  template: `
    <header class="top" [class.solid]="solid()" [class.open]="menuOpen()">
      <div class="container bar">
        <a routerLink="/" class="brand" (click)="menuOpen.set(false)"><aurea-logo [light]="!solid() && !menuOpen()" [height]="42" /></a>
        <nav class="nav" aria-label="Principal">
          <a routerLink="/imoveis">Imóveis</a>
          <a routerLink="/" fragment="bairros">Bairros</a>
          <a routerLink="/" fragment="servicos">Serviços</a>
          <a routerLink="/" fragment="sobre">A Áurea</a>
          <a routerLink="/" fragment="avaliar" class="btn btn-sm" [class.btn-primary]="solid()" [class.btn-ghost-light]="!solid()">Avaliar meu imóvel</a>
        </nav>
        <button class="burger" (click)="menuOpen.set(!menuOpen())" [attr.aria-expanded]="menuOpen()" aria-label="Abrir menu">
          <icon [name]="menuOpen() ? 'close' : 'menu'" />
        </button>
      </div>
      @if (menuOpen()) {
        <nav class="mobile" aria-label="Menu" (click)="menuOpen.set(false)">
          <a routerLink="/imoveis">Imóveis à venda</a>
          <a routerLink="/" fragment="bairros">Bairros</a>
          <a routerLink="/" fragment="servicos">Serviços</a>
          <a routerLink="/" fragment="sobre">A Áurea</a>
          <a routerLink="/" fragment="avaliar">Avaliar meu imóvel</a>
          <a class="btn btn-wa btn-block" [href]="wa('contato')" target="_blank" rel="noopener" (click)="lead('menu')"><wa-icon /> Falar no WhatsApp</a>
        </nav>
      }
    </header>

    <main><router-outlet /></main>

    <footer class="footer">
      <div class="container grid">
        <div class="col brand-col">
          <aurea-logo [light]="true" [height]="48" />
          <p>Confiança, agilidade e simplicidade na compra e venda de imóveis na Barra e região.</p>
          <div class="social">
            @if (s.instagram_url) { <a [href]="s.instagram_url" target="_blank" rel="noopener" aria-label="Instagram"><icon name="instagram" /></a> }
            @if (s.facebook_url) { <a [href]="s.facebook_url" target="_blank" rel="noopener" aria-label="Facebook"><icon name="facebook" /></a> }
          </div>
        </div>
        <div class="col">
          <h4>Navegue</h4>
          <a routerLink="/imoveis">Imóveis à venda</a>
          <a routerLink="/" fragment="bairros">Bairros</a>
          <a routerLink="/" fragment="avaliar">Avaliar meu imóvel</a>
          <a [href]="wa('encomenda')" target="_blank" rel="noopener">Imóvel sob encomenda</a>
          <a [href]="wa('financiamento')" target="_blank" rel="noopener">Financiamento</a>
        </div>
        <div class="col">
          <h4>Escritório</h4>
          <p class="ico"><icon name="pin" /> {{ s.office_address }}</p>
          <p class="ico"><icon name="clock" /> {{ s.office_hours }}</p>
        </div>
        <div class="col">
          <h4>Contato</h4>
          <a class="ico" [href]="wa('contato')" target="_blank" rel="noopener" (click)="lead('footer')"><wa-icon /> WhatsApp {{ s.phone_display }}</a>
          @if (s.contact_email) { <a class="ico" [href]="'mailto:' + s.contact_email"><icon name="mail" /> {{ s.contact_email }}</a> }
        </div>
      </div>
      <div class="container legal">
        <span>© {{ year }} Áurea Empreendimentos{{ s.creci ? ' · CRECI ' + s.creci : '' }}</span>
        <span>Valores e condições sujeitos a alteração sem aviso prévio.</span>
      </div>
    </footer>

    <a class="wa-float" [href]="wa('contato')" target="_blank" rel="noopener" aria-label="Falar no WhatsApp" (click)="lead('float')"><wa-icon /></a>
  `,
  styles: `
    .top { position: fixed; inset: 0 0 auto 0; z-index: 50; transition: background .35s, box-shadow .35s, color .35s; color: #fff; }
    .top.solid, .top.open { background: rgba(255,255,255,.97); color: var(--ink); box-shadow: 0 1px 0 var(--line); backdrop-filter: blur(10px); }
    .bar { height: 76px; display: flex; align-items: center; justify-content: space-between; }
    .nav { display: none; gap: 32px; align-items: center; font-size: 14px; font-weight: 500; }
    .nav a:not(.btn) { position: relative; padding: 6px 0; }
    .nav a:not(.btn)::after { content:''; position:absolute; left:0; right:100%; bottom:0; height:1.5px; background: var(--orange); transition: right .3s var(--ease); }
    .nav a:not(.btn):hover::after { right: 0; }
    .burger { background: none; border: 0; color: inherit; width: 44px; height: 44px; display: grid; place-items: center; font-size: 24px; margin-right: -8px; }
    @media (min-width: 960px) { .nav { display: flex; } .burger { display: none; } }
    .mobile { display: flex; flex-direction: column; gap: 4px; padding: 12px 20px 28px; height: calc(100svh - 76px); background: #fff; overflow:auto; }
    .mobile a:not(.btn) { font-size: 22px; font-weight: 400; padding: 14px 0; border-bottom: 1px solid var(--line); }
    .mobile .btn { margin-top: 24px; }

    .footer { background: var(--graphite-900); color: rgba(255,255,255,.75); padding: 72px 0 28px; font-size: 14px; }
    .grid { display: grid; gap: 40px; grid-template-columns: 1fr; }
    @media (min-width: 760px) { .grid { grid-template-columns: 1.4fr 1fr 1.2fr 1fr; } }
    .col { display: flex; flex-direction: column; gap: 10px; }
    .col h4 { color: #fff; font-size: 12px; letter-spacing: .2em; text-transform: uppercase; font-weight: 600; margin-bottom: 6px; }
    .col a:hover { color: var(--orange); }
    .brand-col p { max-width: 300px; margin-top: 12px; }
    .ico { display: flex; gap: 10px; align-items: flex-start; }
    .ico icon, .ico wa-icon { margin-top: 2px; color: var(--orange); }
    .social { display: flex; gap: 10px; margin-top: 8px; }
    .social a { width: 40px; height: 40px; border-radius: 50%; border: 1px solid rgba(255,255,255,.25); display: grid; place-items: center; }
    .social a:hover { border-color: var(--orange); }
    .legal { margin-top: 56px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,.1); display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,.5); }

    .wa-float { position: fixed; right: 18px; bottom: calc(18px + env(safe-area-inset-bottom)); z-index: 60; width: 58px; height: 58px; border-radius: 50%;
      background: var(--wa); color: #fff; display: grid; place-items: center; font-size: 30px; box-shadow: 0 12px 28px -8px rgba(37,211,102,.6);
      transition: transform .25s var(--ease); }
    .wa-float:hover { transform: scale(1.07); }
    :host-context(.has-sticky-cta) .wa-float { bottom: calc(92px + env(safe-area-inset-bottom)); }
    @media (min-width: 960px) { :host-context(.has-sticky-cta) .wa-float { bottom: 24px; } }
  `,
})
export class SiteLayout implements OnInit {
  s = inject(Site).settings;
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  solid = signal(false);
  menuOpen = signal(false);
  year = new Date().getFullYear();
  wa = waService;

  ngOnInit() {
    this.update();
    const sub = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.menuOpen.set(false);
      this.update();
      pixel.track('PageView');
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  @HostListener('window:scroll')
  update() {
    // Transparent header only on top of the home hero.
    const onHome = this.router.url.split(/[?#]/)[0] === '/';
    this.solid.set(!onHome || window.scrollY > 40);
  }

  lead(where: string) { pixel.track('Contact', { content_name: 'whatsapp_' + where }); }
}
