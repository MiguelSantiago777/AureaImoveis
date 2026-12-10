// Monta o vídeo final com ffmpeg (via Docker): cenas + fundos + transições + trilha suave.
const { chromium } = require('playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const SCENES = require('./scenes');

const DIR = __dirname;
const { WIN, PHONE } = JSON.parse(fs.readFileSync(path.join(DIR, 'cards', 'layout.json'), 'utf8'));
const FADE = 0.5, FPS = 30, HOLD_START = 0.2, HOLD_END = 0.5;
const SPEED = Number(process.env.SPEED || 1.42); // acelera as gravações
fs.mkdirSync(path.join(DIR, 'parts'), { recursive: true });

function ffmpeg(args) {
  execFileSync('docker', ['run', '--rm', '-v', `${DIR}:/w`, '-w', '/w', 'linuxserver/ffmpeg:latest', '-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
}

async function phoneMask() {
  const f = path.join(DIR, 'cards', 'phone-mask.png');
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: PHONE.w, height: PHONE.h } });
  await p.setContent(`<body style="margin:0;background:#000"><div style="width:${PHONE.w}px;height:${PHONE.h}px;border-radius:42px;background:#fff"></div></body>`);
  await p.screenshot({ path: f });
  await b.close();
}

function concatList(id) {
  const meta = JSON.parse(fs.readFileSync(path.join(DIR, 'frames', id, 'frames.json'), 'utf8'));
  const fr = meta.frames;
  let txt = 'ffconcat version 1.0\n';
  fr.forEach((f, i) => {
    const next = i + 1 < fr.length ? fr[i + 1].t : meta.end;
    txt += `file ${f.file}\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  txt += `file ${fr[fr.length - 1].file}\n`; // ffconcat repeats last entry
  fs.writeFileSync(path.join(DIR, 'frames', id, 'list.txt'), txt);
  return meta.end - fr[0].t;
}

(async () => {
  await phoneMask();
  const durations = [];
  for (const s of SCENES) {
    const out = `parts/${s.id}.mp4`;
    if (s.card) {
      ffmpeg(['-loop', '1', '-framerate', String(FPS), '-t', String(s.dur), '-i', `cards/${s.id}.png`,
        '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-r', String(FPS), out]);
      durations.push(s.dur);
      console.log('cartela', s.id, s.dur);
      continue;
    }
    const clip = concatList(s.id);
    const total = clip / SPEED + HOLD_START + HOLD_END;
    const pad = `tpad=start_mode=clone:start_duration=${HOLD_START}:stop_mode=clone:stop_duration=${HOLD_END}`;
    let filter, inputs = ['-loop', '1', '-framerate', String(FPS), '-i', `cards/${s.id}.png`,
      '-f', 'concat', '-safe', '0', '-i', `frames/${s.id}/list.txt`];
    if (s.mobile) {
      inputs.push('-loop', '1', '-i', 'cards/phone-mask.png');
      filter = `[1:v]setpts=PTS/${SPEED},fps=${FPS},scale=${PHONE.w}:${PHONE.h}:flags=lanczos,${pad},format=rgba[c];` +
        `[2:v]scale=${PHONE.w}:${PHONE.h},format=gray[m];[c][m]alphamerge[cm];` +
        `[0:v][cm]overlay=${PHONE.x}:${PHONE.y}:shortest=1,format=yuv420p[v]`;
    } else {
      filter = `[1:v]setpts=PTS/${SPEED},fps=${FPS},scale=${WIN.w}:${WIN.h}:flags=lanczos,${pad}[c];` +
        `[0:v][c]overlay=${WIN.x}:${WIN.y}:shortest=1,format=yuv420p[v]`;
    }
    ffmpeg([...inputs, '-filter_complex', filter, '-map', '[v]', '-t', total.toFixed(3),
      '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-r', String(FPS), out]);
    durations.push(total);
    console.log('cena', s.id, total.toFixed(1) + 's');
  }

  // Transições em cadeia (xfade) entre todas as partes
  const ins = [], parts = [];
  SCENES.forEach(s => ins.push('-i', `parts/${s.id}.mp4`));
  let acc = durations[0], last = '[0:v]';
  for (let i = 1; i < SCENES.length; i++) {
    const offset = acc - FADE;
    const lbl = i === SCENES.length - 1 ? '[vx]' : `[x${i}]`;
    parts.push(`${last}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${offset.toFixed(3)}${lbl}`);
    last = lbl;
    acc = offset + durations[i];
  }
  const total = acc;
  parts.push(`[vx]fade=t=in:st=0:d=0.8,fade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2[v]`);

  // Trilha ambiente gerada (sem direitos autorais): dois acordes que se alternam suavemente
  const A = 'sin(2*PI*220*t)+0.8*sin(2*PI*277.18*t)+0.7*sin(2*PI*329.63*t)+0.35*sin(2*PI*110*t)';
  const D = 'sin(2*PI*146.83*t)+0.8*sin(2*PI*220*t)+0.7*sin(2*PI*293.66*t)+0.6*sin(2*PI*369.99*t)';
  const w = '(0.5+0.5*cos(2*PI*t/16))';
  const expr = `0.1*(${w}*(${A})+(1-${w})*(${D}))*(0.85+0.15*sin(2*PI*0.2*t))`;
  parts.push(`aevalsrc='${expr}':s=48000:d=${total.toFixed(2)},lowpass=f=1400,aecho=0.8:0.6:90|170:0.25|0.18,` +
    `afade=t=in:st=0:d=2.5,afade=t=out:st=${(total - 3).toFixed(2)}:d=3,pan=stereo|c0=c0|c1=c0[a]`);

  ffmpeg([...ins, '-filter_complex', parts.join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-crf', '19', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', 'Apresentacao-Site-Aurea.mp4']);
  console.log(`pronto: Apresentacao-Site-Aurea.mp4 (${total.toFixed(1)}s)`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
