// Grava as cenas do site (instância de demonstração) em quadros JPEG de alta resolução.
// Uso: node record.js [cena...]
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:8090';
const PASSWORD = process.env.ADMIN_PASSWORD || 'Aurea2027@';
const OUT = path.join(__dirname, 'frames');
const DESK = { width: 1376, height: 774, dpr: 1.5 };
const MOB = { width: 390, height: 844, dpr: 2 };

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function smoothScroll(page, target, ms = 1600) {
  await page.evaluate(async ([target, ms]) => {
    const el = typeof target === 'string' ? document.querySelector(target) : null;
    const startY = window.scrollY;
    const endY = el ? el.getBoundingClientRect().top + window.scrollY - 80 : target;
    const t0 = performance.now();
    await new Promise(res => {
      const step = now => {
        const p = Math.min(1, (now - t0) / ms);
        const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo(0, startY + (endY - startY) * e);
        p < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
  }, [target, ms]);
}

async function scene(browser, name, vp, fn) {
  const dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr,
    isMobile: vp === MOB, hasTouch: vp === MOB, locale: 'pt-BR',
    userAgent: vp === MOB ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' : undefined,
  });
  const page = await ctx.newPage();
  const frames = [];
  let recording = false;
  const cdp = await ctx.newCDPSession(page);
  cdp.on('Page.screencastFrame', async f => {
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
    if (!recording) return;
    const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
  });
  const api = {
    page, ctx,
    async start() {
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: Math.round(vp.width * vp.dpr), maxHeight: Math.round(vp.height * vp.dpr), everyNthFrame: 1 });
      recording = true;
      await sleep(150);
      // force a first frame
      await page.evaluate(() => { document.body.style.outline = '0px solid transparent'; });
    },
    async login() {
      const r = await ctx.request.post(`${BASE}/api/auth/login`, { data: { email: 'admin@aurea.local', password: PASSWORD } });
      if (!r.ok()) throw new Error('login falhou ' + r.status());
    },
  };
  await fn(api);
  const end = Date.now() / 1000;
  recording = false;
  await cdp.send('Page.stopScreencast').catch(() => {});
  fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ frames, end, w: vp.width, h: vp.height }));
  console.log(`${name}: ${frames.length} quadros, ${(end - (frames[0]?.t ?? end)).toFixed(1)}s`);
  await ctx.close();
}

async function typeSlow(page, sel, text, delay = 70) { await page.click(sel); await page.type(sel, text, { delay }); }

const SCENES = {
  async hero(b) {
    await scene(b, 'hero', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.currentTime > 0.3; }, null, { timeout: 20000 });
      await start();
      await sleep(7000);
    });
  },
  async vitrine(b) {
    await scene(b, 'vitrine', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
      await smoothScroll(page, '#destaques', 10);
      await sleep(600);
      await start();
      await sleep(1800);
      await page.click('.rail-nav .round:nth-child(2)');
      await sleep(1600);
      await smoothScroll(page, '#imoveis', 1500); await sleep(1200);
      await page.click('.chips .chip:nth-child(3)'); await sleep(1500);
      await page.click('.chips .chip:nth-child(1)'); await sleep(600);
      await smoothScroll(page, '#bairros', 1600); await sleep(2000);
      await smoothScroll(page, '#servicos', 1400); await sleep(2200);
    });
  },
  async busca(b) {
    await scene(b, 'busca', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.currentTime > 0.3; }, null, { timeout: 20000 });
      await start();
      await sleep(800);
      await typeSlow(page, '.hero search-bar input[name=q]', 'Barra Olímpica', 85);
      await sleep(400);
      await page.selectOption('.hero search-bar select[name=quartos]', { label: '3 quartos' });
      await sleep(900);
      await page.click('.hero search-bar .go');
      await page.waitForURL(/imoveis/);
      await sleep(3500);
    });
  },
  async imovel(b) {
    await scene(b, 'imovel', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/imovel/AU01', { waitUntil: 'networkidle' });
      await sleep(1200);
      await start();
      await sleep(1500);
      await smoothScroll(page, 420, 2200); await sleep(1500);
      await smoothScroll(page, 1050, 2600); await sleep(1800);
      await smoothScroll(page, 1700, 2200); await sleep(1800);
    });
  },
  async mobile(b) {
    await scene(b, 'mobile', MOB, async ({ page, start }) => {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.currentTime > 0.3; }, null, { timeout: 20000 });
      await start();
      await sleep(2500);
      await smoothScroll(page, 900, 1800); await sleep(1500);
      await page.goto(BASE + '/imovel/AU02', { waitUntil: 'networkidle' });
      await sleep(1800);
      await smoothScroll(page, 600, 1800); await sleep(2200);
    });
  },
  async avaliar(b) {
    await scene(b, 'avaliar', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
      await smoothScroll(page, '#avaliar', 10);
      await sleep(500);
      await start();
      await sleep(1200);
      await typeSlow(page, '#v-name', 'Ana Souza (exemplo)', 55);
      await typeSlow(page, '#v-phone', '(21) 99999-0000', 55);
      await page.selectOption('#v-nb', 'Recreio');
      await typeSlow(page, '#v-area', '95', 90);
      await typeSlow(page, '#v-msg', 'Apartamento de 3 quartos, quero saber quanto vale.', 30);
      await page.check('input[name=consent]');
      await sleep(700);
      await page.click('valuation-form button.btn-primary');
      await page.waitForSelector('.done');
      await sleep(3000);
    });
  },
  async painel(b) {
    await scene(b, 'painel', DESK, async ({ page, start }) => {
      await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
      await start();
      await sleep(1000);
      await typeSlow(page, '#em', 'admin@aurea.local', 45);
      await typeSlow(page, '#pw', 'xxxxxxxxxx', 45); // nunca grava a senha real
      await sleep(400);
      await page.evaluate(() => { document.querySelector('#pw').value = ''; });
      await page.fill('#pw', process.env.ADMIN_PASSWORD || 'Aurea2027@');
      await page.click('form button.btn-primary');
      await page.waitForURL(/admin\/imoveis/);
      await sleep(3200);
    });
  },
  async cadastro(b) {
    await scene(b, 'cadastro', DESK, async ({ page, start, login }) => {
      await login();
      await page.goto(BASE + '/admin/imoveis/1', { waitUntil: 'networkidle' });
      await start();
      await sleep(1500);
      await smoothScroll(page, 500, 2000); await sleep(1200);
      await smoothScroll(page, 0, 900);
      await page.click('.tabs button:nth-child(2)'); await sleep(3200);
      await page.click('.tabs button:nth-child(3)'); await sleep(3800);
    });
  },
  async ficha(b) {
    await scene(b, 'ficha', DESK, async ({ page, start, login }) => {
      await login();
      await page.goto(BASE + '/admin/imoveis/1', { waitUntil: 'networkidle' });
      await page.click('.tabs button:nth-child(4)');
      await sleep(600);
      await start();
      await sleep(1500);
      await smoothScroll(page, 700, 2400); await sleep(1200);
      await smoothScroll(page, 1500, 2400); await sleep(1200);
      await smoothScroll(page, 0, 800);
      await page.click('.tabs button:nth-child(5)'); await sleep(1200);
      await smoothScroll(page, 900, 2200); await sleep(2200);
    });
  },
  async leads(b) {
    await scene(b, 'leads', DESK, async ({ page, start, login }) => {
      await login();
      await page.goto(BASE + '/admin/leads', { waitUntil: 'networkidle' });
      await start();
      await sleep(4500);
    });
  },
};

async function prepareDemoData() {
  // Dados fictícios só na cópia de demonstração.
  const { request } = require('playwright-core');
  const rq = await request.newContext({ baseURL: BASE });
  const r = await rq.post('/api/auth/login', { data: { email: 'admin@aurea.local', password: PASSWORD } });
  if (!r.ok()) throw new Error('login demo falhou');
  const p = await (await rq.get('/api/admin/properties/1')).json();
  Object.assign(p, { street: 'Rua de Exemplo', number: '100', building_name: 'Condomínio Exemplo', area_m2: 92, condo_fee: 980, iptu: 2400,
    description: 'Apartamento pronto para morar, com sala ampla integrada à varanda, cozinha planejada e três quartos, sendo uma suíte. Condomínio com lazer completo, perto do Parque Olímpico, de escolas e do comércio da região.' });
  Object.assign(p.ficha, {
    broker_name: 'Corretor (exemplo)', broker_creci: '00000', intake_date: '2026-11-10', exclusive: true, exclusive_until: '2027-03-10',
    sale_authorization: true, owner_name: 'Proprietário (exemplo)', owner_doc: '000.000.000-00', owner_whatsapp: '(21) 90000-0000',
    min_price: 640000, payment_conditions: ['À vista', 'Financiamento bancário', 'Uso de FGTS'], commission_pct: 5,
    split_company_pct: 40, split_capture_pct: 30, split_sale_pct: 30, photo_kind: ['Profissionais / tratadas'], video_kinds: ['Reels vertical (9:16)'],
    campaign: { budget: 600, start: '2026-12-01', end: '2026-12-21', payment: 'gerenciador', platforms: ['Instagram / Facebook Ads (Meta)'],
      objectives: ['Geração de leads (formulário / WhatsApp)'], audience: 'Raio de 5 km + Barra e Recreio, 30 a 55 anos', creatives: 'Reels do tour + carrossel de 6 fotos', goal: '15 leads e 3 visitas' },
    results: [
      { period: '01/12 a 07/12', channel: 'Meta Ads', invested: 200, reach: 18400, leads: 14, visits: 2, status: 'Em andamento' },
      { period: '08/12 a 14/12', channel: 'Meta Ads', invested: 200, reach: 21100, leads: 17, visits: 3, status: '1 proposta' },
    ],
    diary: [{ date: '2026-12-06', type: 'Visita presencial', text: 'Cliente gostou da varanda e da planta.' }],
  });
  await rq.put('/api/admin/properties/1', { data: p });
  const p2 = await (await rq.get('/api/admin/properties/2')).json();
  Object.assign(p2, { area_m2: 104, condo_fee: 1150, iptu: 2900 });
  await rq.put('/api/admin/properties/2', { data: p2 });
  await rq.dispose();
}

(async () => {
  const which = process.argv.slice(2);
  if (!which.length || which.includes('prep')) await prepareDemoData();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
  for (const [name, fn] of Object.entries(SCENES)) {
    if (which.length && !which.includes(name)) continue;
    await fn(browser);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
