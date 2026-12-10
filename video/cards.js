// Renderiza fundos de cena, cartelas de abertura/resumo/encerramento em PNG 1920x1080.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const SCENES = require('./scenes');

const OUT = path.join(__dirname, 'cards');
fs.mkdirSync(OUT, { recursive: true });

// Área onde o vídeo gravado entra (usada também no build.js)
const WIN = { x: 272, y: 262, w: 1376, h: 774 };
const PHONE = { x: 1150, y: 108, w: 390, h: 844 };

const LOGO = (light = true, h = 60) => `
<svg viewBox="0 0 220 64" style="height:${h}px;width:auto;display:block">
  <path d="M6 44 L30 14 L54 44" fill="none" stroke="${light ? '#fff' : '#54545A'}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="41" y="16" width="5" height="11" fill="${light ? '#fff' : '#54545A'}"/>
  <path d="M19 37 h22" stroke="#F07E1A" stroke-width="5" stroke-linecap="round"/>
  <text x="66" y="38" font-family="Montserrat" font-size="27" font-weight="600" letter-spacing="3.5" fill="#F07E1A">AUREA</text>
  <text x="67" y="55" font-family="Montserrat" font-size="8.6" font-weight="500" letter-spacing="2.6" fill="${light ? '#fff' : '#54545A'}">EMPREENDIMENTOS</text>
</svg>`;

const BASE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=block');
*{box-sizing:border-box;margin:0;padding:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:Montserrat,sans-serif;color:#fff;position:relative;
  background:radial-gradient(1100px 700px at 88% -10%, rgba(240,126,26,.28), transparent 60%),
             radial-gradient(900px 600px at -5% 110%, rgba(240,126,26,.12), transparent 60%),
             linear-gradient(160deg,#4a4a50 0%,#2b2b2f 55%,#1f1f22 100%)}
.grain{position:absolute;inset:0;opacity:.06;background-image:repeating-linear-gradient(45deg,#fff 0 1px,transparent 1px 7px)}
.eyebrow{font-size:18px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:#F07E1A}
.demo{position:absolute;right:48px;bottom:22px;font-size:14px;color:rgba(255,255,255,.45);letter-spacing:.06em}
`;

function sceneHtml(s) {
  if (s.mobile) {
    return `<style>${BASE_CSS}
      .left{position:absolute;left:200px;top:0;bottom:0;width:820px;display:flex;flex-direction:column;justify-content:center;gap:28px}
      h1{font-size:64px;font-weight:500;line-height:1.08;letter-spacing:-.02em}
      ul{list-style:none;display:flex;flex-direction:column;gap:22px;margin-top:12px}
      li{font-size:27px;font-weight:300;color:rgba(255,255,255,.88);display:flex;gap:18px;align-items:flex-start;line-height:1.35}
      li:before{content:'';flex:none;width:12px;height:12px;border-radius:50%;background:#F07E1A;margin-top:12px}
      .phone{position:absolute;left:${PHONE.x - 16}px;top:${PHONE.y - 16}px;width:${PHONE.w + 32}px;height:${PHONE.h + 32}px;border-radius:58px;
        background:#0f0f11;box-shadow:0 50px 100px -30px rgba(0,0,0,.7),0 0 0 2px #3a3a40 inset}
      .logo{position:absolute;left:200px;top:70px}
    </style><div class="grain"></div><div class="logo">${LOGO(true, 46)}</div>
    <div class="left"><span class="eyebrow">${s.n} · ${s.eyebrow}</span><h1>${s.title}</h1><ul>${s.bullets.map(b => `<li>${b}</li>`).join('')}</ul></div>
    <div class="phone"></div><div class="demo">Dados fictícios de demonstração</div>`;
  }
  return `<style>${BASE_CSS}
    .cap{position:absolute;left:${WIN.x}px;top:52px;right:${1920 - WIN.x - WIN.w}px;display:flex;justify-content:space-between;align-items:flex-end;gap:40px}
    h1{font-size:44px;font-weight:500;letter-spacing:-.015em;margin-top:10px;line-height:1.1}
    p{font-size:21px;font-weight:300;color:rgba(255,255,255,.75);margin-top:10px}
    .win{position:absolute;left:${WIN.x}px;top:${WIN.y - 42}px;width:${WIN.w}px;height:${WIN.h + 42}px;border-radius:14px 14px 4px 4px;background:#f1efec;
      box-shadow:0 60px 120px -40px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.08)}
    .bar{height:42px;display:flex;align-items:center;gap:8px;padding:0 16px}
    .dot{width:12px;height:12px;border-radius:50%}
    .url{margin-left:18px;flex:1;max-width:560px;height:26px;border-radius:8px;background:#fff;color:#6e6e75;font-size:14px;display:flex;align-items:center;padding:0 12px}
  </style><div class="grain"></div>
  <div class="cap"><div><span class="eyebrow">${s.n} · ${s.eyebrow}</span><h1>${s.title}</h1><p>${s.sub || ''}</p></div>${LOGO(true, 46)}</div>
  <div class="win"><div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span>
    <span class="url">🔒&nbsp; aureaempreendimentos.com.br${s.url === '/' ? '' : s.url}</span></div></div>
  <div class="demo">Dados fictícios de demonstração</div>`;
}

const CARDS = {
  intro: `<style>${BASE_CSS}
    .c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;text-align:center}
    h1{font-size:72px;font-weight:500;letter-spacing:-.02em;line-height:1.08}
    p{font-size:26px;font-weight:300;color:rgba(255,255,255,.78)}
    .line{width:80px;height:3px;background:#F07E1A;border-radius:2px}
  </style><div class="grain"></div><div class="c">${LOGO(true, 120)}<div class="line"></div>
    <h1>O novo site da<br>Áurea Empreendimentos</h1><p>Apresentação do projeto · dezembro de 2026</p></div>`,
  summary: `<style>${BASE_CSS}
    .wrap{position:absolute;left:200px;right:200px;top:120px}
    h1{font-size:56px;font-weight:500;margin:14px 0 54px;letter-spacing:-.02em}
    .g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px}
    .b{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:30px 30px 34px}
    .b h3{font-size:24px;font-weight:600;margin-bottom:16px;color:#F07E1A}
    .b li{font-size:21px;font-weight:300;line-height:1.5;color:rgba(255,255,255,.88);list-style:none;padding-left:22px;position:relative;margin-bottom:6px}
    .b li:before{content:'✓';position:absolute;left:0;color:#F07E1A;font-weight:600}
  </style><div class="grain"></div><div class="wrap"><span class="eyebrow">Resumo</span><h1>O que já está pronto</h1><div class="g">
    <div class="b"><h3>Site</h3><ul><li>Home com vídeo e busca</li><li>Destaques e bairros</li><li>Página de cada imóvel</li><li>Perfeito no celular</li></ul></div>
    <div class="b"><h3>Painel</h3><ul><li>Login da equipe</li><li>Cadastro e fotos</li><li>Ficha Mestre completa</li><li>Leads e planilha</li></ul></div>
    <div class="b"><h3>Segurança e marketing</h3><ul><li>Endereço sempre oculto</li><li>Pronto para Google</li><li>Pixel da Meta</li><li>Fotos otimizadas</li></ul></div>
  </div></div>`,
  outro: `<style>${BASE_CSS}
    .wrap{position:absolute;left:200px;right:200px;top:0;bottom:0;display:grid;grid-template-columns:1.1fr 1fr;gap:100px;align-items:center}
    h1{font-size:60px;font-weight:500;margin:16px 0 0;letter-spacing:-.02em;line-height:1.08}
    ol{list-style:none;display:flex;flex-direction:column;gap:26px}
    li{display:flex;gap:22px;align-items:center;font-size:26px;font-weight:300;color:rgba(255,255,255,.9)}
    li span{flex:none;width:52px;height:52px;border-radius:50%;border:2px solid #F07E1A;color:#F07E1A;display:grid;place-items:center;font-weight:600;font-size:22px}
  </style><div class="grain"></div><div class="wrap"><div>${LOGO(true, 70)}<div style="height:40px"></div><span class="eyebrow">Próximos passos</span><h1>Para colocar no ar</h1></div>
    <ol><li><span>1</span>Registrar o domínio .com.br no CNPJ da Áurea</li><li><span>2</span>Enviar as fotos dos 16 imóveis e revisar os textos</li>
    <li><span>3</span>Configurar o WhatsApp oficial e o Pixel da Meta</li><li><span>4</span>Publicar com HTTPS e começar os anúncios</li></ol></div>`,
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const s of SCENES) {
    const html = s.card ? CARDS[s.id] : sceneHtml(s);
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `${s.id}.png`) });
    console.log('ok', s.id);
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ WIN, PHONE }));
})().catch(e => { console.error(e); process.exit(1); });
