import { Component, Directive, ElementRef, OnDestroy, OnInit, Pipe, PipeTransform, inject, input } from '@angular/core';
import { brl } from '../core/site';

@Pipe({ name: 'brl' })
export class BrlPipe implements PipeTransform {
  transform(v: number | null | undefined, digits = 0) { return brl(v, digits); }
}

/** Fades elements in as they enter the viewport. */
@Directive({ selector: '[reveal]' })
export class Reveal implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private io?: IntersectionObserver;
  ngOnInit() {
    const node = this.el.nativeElement;
    node.classList.add('reveal');
    if (!('IntersectionObserver' in window)) { node.classList.add('in'); return; }
    this.io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { node.classList.add('in'); this.io?.disconnect(); }
    }), { rootMargin: '0px 0px -8% 0px' });
    this.io.observe(node);
  }
  ngOnDestroy() { this.io?.disconnect(); }
}

/** Brand mark: graphite roof "A" + AUREA in orange + EMPREENDIMENTOS. Replace with the official SVG when available. */
@Component({
  selector: 'aurea-logo',
  template: `
    <svg [attr.viewBox]="'0 0 220 64'" role="img" aria-label="Áurea Empreendimentos" [style.height.px]="height()">
      <g [attr.fill]="'none'" [attr.stroke]="light() ? '#fff' : '#54545A'" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 44 L30 14 L54 44" />
      </g>
      <rect x="41" y="16" width="5" height="11" [attr.fill]="light() ? '#fff' : '#54545A'" />
      <path d="M19 37 h22" stroke="#F07E1A" stroke-width="5" stroke-linecap="round" />
      <text x="66" y="38" font-family="Montserrat, sans-serif" font-size="27" font-weight="600" letter-spacing="3.5" fill="#F07E1A">AUREA</text>
      <text x="67" y="55" font-family="Montserrat, sans-serif" font-size="8.6" font-weight="500" letter-spacing="2.6" [attr.fill]="light() ? '#fff' : '#54545A'">EMPREENDIMENTOS</text>
    </svg>`,
  styles: `:host{display:inline-flex} svg{width:auto;display:block}`,
})
export class Logo {
  light = input(false);
  height = input(44);
}

/** Minimal inline icon set (stroke icons). */
const ICONS: Record<string, string> = {
  bed: 'M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 14h18M6 10V7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M3 18v2M21 18v2',
  bath: 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3ZM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2',
  car: 'M5 16h14M6 16l1.5-5h9L18 16M5 16v3h2v-2M19 16v3h-2v-2M8 14h.01M16 14h.01',
  area: 'M4 4h16v16H4zM4 9h5M15 20v-5M9 4v5',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-5-5',
  arrowR: 'M5 12h14M13 6l6 6-6 6', arrowL: 'M19 12H5M11 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18', menu: 'M4 7h16M4 12h16M4 17h16',
  check: 'M5 12.5l4.5 4.5L19 7.5', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  key: 'M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM12 12v9M12 17h3M12 20h2', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  bank: 'M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18', doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4', chat: 'M4 5h16v11H9l-5 4z', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z',
  trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11', plus: 'M12 5v14M5 12h14', external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  users: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', drag: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  sort: 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3', print: 'M7 9V3h10v6M7 18H4v-8h16v8h-3M7 14h10v7H7z',
  instagram: 'M4 4h16v16H4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 7h.01', facebook: 'M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z',
};

@Component({
  selector: 'icon',
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d()" /></svg>`,
  styles: `:host{display:inline-flex;width:1.25em;height:1.25em;flex:none} svg{width:100%;height:100%}`,
})
export class Icon {
  name = input.required<string>();
  stroke = input(1.6);
  d() { return ICONS[this.name()] ?? ''; }
}

@Component({
  selector: 'wa-icon',
  template: `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.6 1.9 6.6L3 29l7-2.2c1.9 1 4 1.6 6.1 1.6 7 0 12.7-5.7 12.7-12.7C28.7 8.6 23 3 16 3Zm0 23.1c-2 0-3.9-.6-5.5-1.6l-.4-.2-4.1 1.3 1.3-4-.3-.4a10.4 10.4 0 0 1-1.6-5.6C5.4 9.9 10.2 5.2 16 5.2s10.5 4.7 10.5 10.5S21.8 26.1 16 26.1Zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.6-1.9-1.7-2.2-.2-.3 0-.5.1-.6l.5-.6.3-.5v-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.8.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.3.2-1.5l-.7-.3Z"/></svg>`,
  styles: `:host{display:inline-flex;width:1.3em;height:1.3em} svg{width:100%;height:100%}`,
})
export class WaIcon {}
