import { Component, ElementRef, HostListener, effect, input, output, signal, viewChild } from '@angular/core';
import { PhotoUrls } from '../core/api';
import { Icon } from './ui';

/** Full-screen gallery with thumbnails, keyboard and swipe. */
@Component({
  selector: 'lightbox',
  imports: [Icon],
  template: `
    <div class="lb" role="dialog" aria-modal="true" aria-label="Galeria de fotos">
      <div class="top">
        <span class="counter">{{ index() + 1 }} / {{ photos().length }} @if (current().room_label) { · {{ current().room_label }} }</span>
        <button class="x" (click)="closed.emit()" aria-label="Fechar galeria"><icon name="close" /></button>
      </div>
      <div class="stage" (touchstart)="ts($event)" (touchend)="te($event)">
        <button class="nav prev" (click)="go(-1)" aria-label="Foto anterior"><icon name="arrowL" /></button>
        @let p = current();
        <img [src]="p.large" [attr.srcset]="p.srcset" sizes="100vw" [alt]="p.caption || p.room_label || 'Foto do imóvel'">
        <button class="nav next" (click)="go(1)" aria-label="Próxima foto"><icon name="arrowR" /></button>
      </div>
      <div class="thumbs" #thumbs>
        @for (t of photos(); track t.id; let i = $index) {
          <button [class.on]="i === index()" (click)="index.set(i)" [attr.aria-label]="'Foto ' + (i + 1)">
            <img [src]="t.thumb" alt="" loading="lazy">
          </button>
        }
      </div>
    </div>`,
  styles: `
    .lb { position: fixed; inset: 0; z-index: 200; background: #111113; color: #fff; display: flex; flex-direction: column; animation: fade .25s; }
    @keyframes fade { from { opacity: 0; } }
    .top { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; padding-top: max(12px, env(safe-area-inset-top)); }
    .counter { font-size: 14px; opacity: .8; letter-spacing: .04em; }
    .x { background: none; border: 0; color: #fff; width: 48px; height: 48px; font-size: 26px; display: grid; place-items: center; }
    .stage { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 8px; }
    .stage img { max-width: 100%; max-height: 100%; object-fit: contain; user-select: none; }
    .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 52px; height: 52px; border-radius: 50%; border: 0;
      background: rgba(255,255,255,.12); color: #fff; font-size: 22px; display: none; place-items: center; transition: background .2s; }
    .nav:hover { background: rgba(255,255,255,.25); }
    .prev { left: 16px; } .next { right: 16px; }
    @media (min-width: 760px) { .nav { display: grid; } }
    .thumbs { display: flex; gap: 8px; overflow-x: auto; padding: 12px 16px; padding-bottom: max(12px, env(safe-area-inset-bottom)); scrollbar-width: thin; }
    .thumbs button { flex: none; width: 84px; height: 60px; padding: 0; border: 2px solid transparent; border-radius: 6px; overflow: hidden; opacity: .5; background: #222; transition: opacity .2s; }
    .thumbs button.on { border-color: var(--orange); opacity: 1; }
    .thumbs img { width: 100%; height: 100%; object-fit: cover; }
  `,
})
export class Lightbox {
  photos = input.required<PhotoUrls[]>();
  start = input(0);
  closed = output<void>();
  index = signal(0);
  thumbs = viewChild<ElementRef<HTMLElement>>('thumbs');
  private x0 = 0;

  constructor() {
    effect(() => this.index.set(this.start()));
    effect(() => {
      const i = this.index();
      const el = this.thumbs()?.nativeElement.children[i] as HTMLElement | undefined;
      el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
    document.body.style.overflow = 'hidden';
  }
  ngOnDestroy() { document.body.style.overflow = ''; }

  current() { return this.photos()[this.index()] ?? this.photos()[0]; }
  go(d: number) { const n = this.photos().length; this.index.set((this.index() + d + n) % n); }

  @HostListener('document:keydown', ['$event'])
  key(e: KeyboardEvent) {
    if (e.key === 'Escape') this.closed.emit();
    if (e.key === 'ArrowRight') this.go(1);
    if (e.key === 'ArrowLeft') this.go(-1);
  }
  ts(e: TouchEvent) { this.x0 = e.changedTouches[0].clientX; }
  te(e: TouchEvent) { const dx = e.changedTouches[0].clientX - this.x0; if (Math.abs(dx) > 45) this.go(dx < 0 ? 1 : -1); }
}
