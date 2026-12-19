import { localized, getLang, setLang } from './i18n';
import './landing.css';
// Лендинг: герой (небесная сфера, луч SPHEREx и «прыгающий» объект), вход, о проекте
// (скроллителлинг: параллакс в реальном масштабе пикселей SPHEREx), команда, кредиты.
// Никаких внешних ресурсов: всё рисуется на canvas и в SVG.

const REPO = 'https://github.com/arslonovalisher095-create/SolarSystemCore';
const PIXEL_ARCSEC = 6.2; // пиксель SPHEREx, угл. сек
const AU_ARCSEC = 206265;  // 1 рад в угл. сек
const TEAM: [string, string][] = [
  ['Arslonov', 'Alisher'], ['Shoxrux', 'Daminov'], ['Rustamov', 'Jafar'],
  ['Kuchkarov', 'Umar'], ['Sherzodov', 'Bobur'], ['None', 'None'],
];

export interface LandingHooks {
  openSky(): void;
  openLab?(): void;
}

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function rot(v: V3, ry: number, rx: number): V3 {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy;
  return [x, v[1] * cx - z * sx, v[1] * sx + z * cx];
}
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Canvas с авто-размером и DPR; вызывает draw(t, w, h) только пока виден. */
function liveCanvas(canvas: HTMLCanvasElement, draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void, host: HTMLElement) {
  const ctx = canvas.getContext('2d')!;
  let w = 0, h = 0, visible = true, raf = 0;
  const size = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  new ResizeObserver(() => { size(); if (reduced()) draw(ctx, 3000, w, h); }).observe(canvas);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden || host.hidden) return;
    draw(ctx, t, w, h);
  };
  if (reduced()) draw(ctx, 3000, w, h); else raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

// ───────────────────────────── Герой: небесная сфера ─────────────────────────────
function heroScene(canvas: HTMLCanvasElement, host: HTMLElement, pointer: { x: number; y: number }) {
  const rnd = mulberry(7);
  const stars = Array.from({ length: 1100 }, () => {
    const v = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5].map((x) => x + (rnd() - 0.5) * 0.001) as V3);
    return { v, m: Math.pow(rnd(), 3.2) };
  });
  const axisBase: V3 = norm([0.2, 1, 0.35]);
  const e1base = norm(cross(axisBase, [0, 0, 1]));
  const e2base = cross(axisBase, e1base);
  const BAND = 0.12;
  const P0 = norm([0.42, 0.46, 0.78]);
  const tang = norm(cross(P0, [0, 1, 0]));
  const posAt = (k: number): V3 => norm([P0[0] + tang[0] * 0.1 * k, P0[1] + tang[1] * 0.1 * k, P0[2] + tang[2] * 0.1 * k]);
  const A = posAt(-1), B = posAt(1);
  const gridLines: V3[][] = [];
  for (let lon = 0; lon < 360; lon += 15) {
    const l: V3[] = [];
    for (let lat = -90; lat <= 90; lat += 6) { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; l.push([Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]); }
    gridLines.push(l);
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const l: V3[] = [];
    for (let lon = 0; lon <= 360; lon += 6) { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; l.push([Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]); }
    gridLines.push(l);
  }
  let sx = 0, sy = 0;
  return liveCanvas(canvas, (ctx, t, W, H) => {
    sx = lerp(sx, pointer.x, 0.05); sy = lerp(sy, pointer.y, 0.05);
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(W * 0.36, H * 0.4), cx = W / 2, cy = H * 0.47;
    const ry = 0.55 * Math.sin(t / 9000) + sx * 0.22, rx = 0.3 + sy * 0.1;
    const P = (v: V3) => { const r = rot(v, ry, rx); return { x: cx + R * r[0], y: cy - R * r[1], z: r[2] }; };
    // диск
    const g = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#0d1420'); g.addColorStop(1, '#04060a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    const halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.35);
    halo.addColorStop(0, 'rgba(255,107,44,.13)'); halo.addColorStop(1, 'rgba(255,107,44,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(160,180,205,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    // сетка
    const front = new Path2D(), back = new Path2D();
    for (const l of gridLines) {
      let p0 = P(l[0]);
      for (let i = 1; i < l.length; i++) {
        const p1 = P(l[i]);
        const path = p0.z + p1.z > 0 ? front : back;
        path.moveTo(p0.x, p0.y); path.lineTo(p1.x, p1.y);
        p0 = p1;
      }
    }
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(120,140,170,.07)'; ctx.stroke(back);
    ctx.strokeStyle = 'rgba(150,172,200,.2)'; ctx.stroke(front);
    // полоса обзора (ось медленно поворачивается)
    const ang = t * 0.00006;
    const rz = (v: V3): V3 => [v[0] * Math.cos(ang) - v[2] * Math.sin(ang), v[1], v[0] * Math.sin(ang) + v[2] * Math.cos(ang)];
    const axis = rz(axisBase), e1 = rz(e1base), e2 = rz(e2base);
    const head = t * 0.0007;
    const sb = Math.sin(BAND), cb = Math.cos(BAND);
    const hue = (u: number) => 225 - (u + 1) / 2 * 215;
    for (let k = 0; k < 5; k++) {
      const u = -1 + k * 0.5; const s = u * sb, c = Math.sqrt(1 - s * s);
      ctx.beginPath(); let started = false;
      for (let a = 0; a <= 360; a += 4) {
        const r = a * Math.PI / 180;
        const p = P([axis[0] * s + c * (Math.cos(r) * e1[0] + Math.sin(r) * e2[0]), axis[1] * s + c * (Math.cos(r) * e1[1] + Math.sin(r) * e2[1]), axis[2] * s + c * (Math.cos(r) * e1[2] + Math.sin(r) * e2[2])]);
        if (p.z < 0) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = k === 0 || k === 4 ? 'rgba(255,107,44,.55)' : `hsla(${hue(u)},80%,62%,.22)`;
      ctx.lineWidth = k === 0 || k === 4 ? 1.2 : 1; ctx.stroke();
    }
    // звёзды
    for (const s of stars) {
      const p = P(s.v);
      const u = dot(s.v, axis) / sb;
      let col = '200,215,235', a = 0.18 + s.m * 0.6, size = 0.6 + s.m * 1.6;
      if (p.z < 0) a *= 0.28;
      if (Math.abs(u) < 1) {
        let d = Math.atan2(dot(s.v, e2), dot(s.v, e1)) - head;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const glow = Math.exp(-((d / 0.32) ** 2));
        col = ''; a = Math.min(1, (a + 0.1) * (0.5 + 2.3 * glow)); size *= 1 + glow * 1.4;
        ctx.fillStyle = `hsla(${hue(u)},85%,${58 + glow * 20}%,${a})`;
      } else ctx.fillStyle = `rgba(${col},${a})`;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }
    // головка луча
    {
      const hc = Math.cos(head), hs = Math.sin(head);
      ctx.beginPath(); let st = false;
      for (let k = 0; k <= 20; k++) {
        const u = -1 + k / 10, s = u * sb, c = Math.sqrt(1 - s * s);
        const p = P([axis[0] * s + c * (hc * e1[0] + hs * e2[0]), axis[1] * s + c * (hc * e1[1] + hs * e2[1]), axis[2] * s + c * (hc * e1[2] + hs * e2[2])]);
        if (p.z < 0) { st = false; continue; }
        if (!st) { ctx.moveTo(p.x, p.y); st = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(255,236,220,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    // объект: две эпохи
    const T = 9000, ph = (t % T) / T;
    const mv = ph < 0.35 ? 0 : ph < 0.5 ? smooth((ph - 0.35) / 0.15) : ph < 0.85 ? 1 : 1 - smooth((ph - 0.85) / 0.15);
    const pa = P(A), pb = P(B);
    if (pa.z > 0.05 && pb.z > 0.05) {
      const cur = { x: lerp(pa.x, pb.x, mv), y: lerp(pa.y, pb.y, mv) };
      const ghost = mv < 0.5 ? pb : pa;
      ctx.save();
      ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(255,107,44,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 9, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      ctx.restore();
      const pulse = 1 + 0.18 * Math.sin(t / 260);
      ctx.strokeStyle = '#ff6b2c'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cur.x, cur.y, 8 * pulse, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ff6b2c'; ctx.beginPath(); ctx.arc(cur.x, cur.y, 2.2, 0, 7); ctx.fill();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(cur.x + dx * 12, cur.y + dy * 12); ctx.lineTo(cur.x + dx * 18, cur.y + dy * 18); ctx.stroke(); }
      // выноска
      const lx = Math.min(W - 24, cur.x + 54), ly = cur.y - 44;
      ctx.strokeStyle = 'rgba(255,107,44,.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cur.x + 10, cur.y - 10); ctx.lineTo(lx - 6, ly + 8); ctx.lineTo(lx + 150, ly + 8); ctx.stroke();
      ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace'; ctx.fillStyle = '#ffd2bd'; ctx.textAlign = 'left';
      ctx.fillText(`Δ ${Math.round(2 * AU_ARCSEC / 500)}″  ≈  ${Math.round(2 * AU_ARCSEC / 500 / PIXEL_ARCSEC)} px`, lx, ly + 2);
      ctx.font = '500 10px ui-monospace, Menlo, Consolas, monospace'; ctx.fillStyle = 'rgba(200,210,225,.6)';
      ctx.fillText(localized('500 а.е., t₀ → +6 мес', '500 AU, t₀ → +6 mo'), lx, ly + 22);
    }
  }, host);
}

// ───────────────────────────── О проекте: параллакс на экране ─────────────────────────────
function storyScene(canvas: HTMLCanvasElement, host: HTMLElement, getP: () => number) {
  const rnd = mulberry(99);
  const sky = Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), m: 0.3 + rnd() * 0.7 }));
  const mono = '500 11px ui-monospace, Menlo, Consolas, monospace';
  const line2 = 'rgba(120,140,170,.35)';
  return liveCanvas(canvas, (ctx, t, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const p = getP(), s = clamp(p, 0, 0.9999) * 4, step = Math.floor(s), f = s - step;
    // верх: орбита
    const oy = H * 0.27, ro = Math.min(W * 0.2, H * 0.15), ox = W / 2;
    ctx.strokeStyle = line2; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, ro, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff6b2c'; ctx.beginPath(); ctx.arc(ox, oy, 3.5, 0, 7); ctx.fill();
    const theta = step === 0 ? Math.PI * easeOut(f) : Math.PI;
    const earth = (th: number) => ({ x: ox + ro * Math.cos(th), y: oy - ro * Math.sin(th) });
    const eA = earth(0), eB = earth(theta);
    // след Земли
    ctx.strokeStyle = 'rgba(88,196,255,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let a = 0; a <= theta + 0.001; a += 0.05) { const e = earth(a); a === 0 ? ctx.moveTo(e.x, e.y) : ctx.lineTo(e.x, e.y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(88,196,255,.45)'; ctx.beginPath(); ctx.arc(eA.x, eA.y, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#58c4ff'; ctx.beginPath(); ctx.arc(eB.x, eB.y, 4.5, 0, 7); ctx.fill();
    ctx.font = mono; ctx.fillStyle = 'rgba(200,210,225,.75)'; ctx.textAlign = 'left';
    ctx.fillText('t₀', eA.x + 9, eA.y + 14);
    if (theta > 0.6) { ctx.textAlign = 'right'; ctx.fillText(localized('+6 мес', '+6 mo'), eB.x - 9, eB.y + 14); ctx.textAlign = 'left'; }
    // объект и лучи зрения
    const objAlpha = step === 0 ? 0 : step === 1 ? easeOut(f) : 1;
    const dDraw = step === 1 ? 2.4 : 4.6;
    if (objAlpha > 0) {
      const O = { x: ox, y: oy - ro * dDraw };
      ctx.setLineDash([4, 5]); ctx.strokeStyle = `rgba(255,107,44,${0.6 * objAlpha})`;
      for (const e of [eA, eB]) { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(O.x, O.y); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255,107,44,${objAlpha})`; ctx.beginPath(); ctx.arc(O.x, O.y, 4, 0, 7); ctx.fill();
      ctx.font = mono; ctx.fillStyle = `rgba(255,210,189,${objAlpha})`; ctx.textAlign = 'left';
      ctx.fillText(step === 1 ? localized('близкое тело', 'nearby body') : localized('500 а.е. (схема, не в масштабе)', '500 AU (schematic)'), O.x + 10, O.y + 4);
    }
    // низ: небо SPHEREx в реальном масштабе пикселей
    const top = H * 0.55, bot = H - 14, cyS = (top + bot) / 2, cxS = W / 2;
    ctx.strokeStyle = line2; ctx.strokeRect(0.5, top, W - 1, bot - top);
    for (const st of sky) {
      ctx.fillStyle = `rgba(200,215,235,${0.15 + st.m * 0.5})`;
      const x = st.x * (W - 4) + 2, y = top + 6 + st.y * (bot - top - 12), z = 0.8 + st.m * 1.2;
      ctx.fillRect(x - z / 2, y - z / 2, z, z);
    }
    // линейка 100 px SPHEREx = 100 css px
    ctx.strokeStyle = 'rgba(200,210,225,.7)'; ctx.beginPath(); ctx.moveTo(12, bot - 10); ctx.lineTo(112, bot - 10); ctx.moveTo(12, bot - 14); ctx.lineTo(12, bot - 6); ctx.moveTo(112, bot - 14); ctx.lineTo(112, bot - 6); ctx.stroke();
    ctx.font = mono; ctx.fillStyle = 'rgba(200,210,225,.75)'; ctx.textAlign = 'left';
    ctx.fillText(`100 px = ${Math.round(100 * PIXEL_ARCSEC)}″`, 120, bot - 6);
    const dAU = 500, plx = AU_ARCSEC / dAU;                    // параллакс, угл. сек
    const amp = plx / PIXEL_ARCSEC;                             // полуамплитуда, px
    const sched = step === 1 ? 70 : amp;                        // шаг 2 — схематично, шаг 3+ — реально
    const objX = (th: number) => cxS - sched * Math.cos(th);
    if (step >= 1) {
      const a = objAlpha;
      const xa = objX(0), xb = objX(theta);
      ctx.strokeStyle = `rgba(255,107,44,${0.5 * a})`; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.arc(xa, cyS, 7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(255,107,44,${a})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(xb, cyS, 7, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = `rgba(255,107,44,${a})`; ctx.beginPath(); ctx.arc(xb, cyS, 2, 0, 7); ctx.fill();
      if (step >= 2) {
        const shown = Math.round(2 * amp * (step === 2 ? easeOut(f) : 1));
        const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
        ctx.strokeStyle = 'rgba(255,236,220,.8)'; ctx.beginPath(); ctx.moveTo(x0, cyS - 20); ctx.lineTo(x1, cyS - 20); ctx.moveTo(x0, cyS - 24); ctx.lineTo(x0, cyS - 16); ctx.moveTo(x1, cyS - 24); ctx.lineTo(x1, cyS - 16); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffd2bd';
        ctx.fillText(`Δ ${Math.round(2 * plx * (step === 2 ? easeOut(f) : 1))}″ = ${shown} px`, (x0 + x1) / 2, cyS - 30);
        ctx.textAlign = 'left';
      }
      if (step === 3) {
        // 4 прохода за 18 мес: зигзаг параллакса + снос из-за собственного движения
        const pts = [0, 1, 2, 3].map((k) => ({ x: cxS - amp * Math.cos(Math.PI * k), y: cyS + 10 + (k - 1.5) * 16 }));
        const shown = Math.floor(f * 5);
        ctx.strokeStyle = 'rgba(255,236,220,.75)'; ctx.lineWidth = 1.2; ctx.beginPath();
        pts.slice(0, Math.max(1, shown)).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.stroke(); ctx.lineWidth = 1;
        pts.slice(0, shown).forEach((q, i) => {
          ctx.strokeStyle = '#ff6b2c'; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 7); ctx.stroke();
          ctx.fillStyle = 'rgba(200,210,225,.8)'; ctx.textAlign = i % 2 ? 'left' : 'right';
          ctx.fillText(i === 0 ? 't₀' : `+${i * 6}`, q.x + (i % 2 ? 11 : -11), q.y + 4);
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffd2bd'; ctx.fillText(`μ, π → d = ${dAU} ${localized('а.е.', 'AU')}`, 12, top + 18);
      }
    } else {
      // шаг 1: луч SPHEREx проходит по полю
      const sx = ((t / 14) % (W + 60)) - 30;
      const g = ctx.createLinearGradient(sx - 26, 0, sx + 26, 0);
      g.addColorStop(0, 'rgba(60,110,255,0)'); g.addColorStop(0.3, 'rgba(60,200,200,.18)'); g.addColorStop(0.65, 'rgba(255,200,80,.22)'); g.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - 26, top + 1, 52, bot - top - 1);
    }
  }, host);
}

// ───────────────────────────── Созвездие-аватар ─────────────────────────────
function constellation(canvas: HTMLCanvasElement, name: string, empty: boolean, host: HTMLElement) {
  const rnd = mulberry(hashStr(name));
  const N = 7;
  const pts: { x: number; y: number; r: number; ph: number }[] = [];
  let guard = 0;
  while (!empty && pts.length < N && guard++ < 400) {
    const q = { x: 0.14 + rnd() * 0.72, y: 0.14 + rnd() * 0.72, r: 0.8 + rnd() * 1.6, ph: rnd() * 6.28 };
    if (pts.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 0.2)) pts.push(q);
  }
  const edges = pts.map((p, i) => {
    if (!i) return null;
    let best = 0, bd = 9;
    for (let j = 0; j < i; j++) { const d = Math.hypot(pts[j].x - p.x, pts[j].y - p.y); if (d < bd) { bd = d; best = j; } }
    return [i, best] as [number, number];
  }).filter(Boolean) as [number, number][];
  const orbit = { cx: 0.3 + rnd() * 0.4, cy: 0.3 + rnd() * 0.4, rx: 0.16 + rnd() * 0.14, ry: 0.1 + rnd() * 0.12, sp: 0.0004 + rnd() * 0.0004, ph: rnd() * 6.28 };
  let hot = 0;
  host.addEventListener('pointerenter', () => { hot = 1; });
  host.addEventListener('pointerleave', () => { hot = 0; });
  let k = 0;
  return liveCanvas(canvas, (ctx, t, W, H) => {
    k = lerp(k, hot, 0.1);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = empty ? 'rgba(120,140,170,.3)' : 'rgba(120,140,170,.12)';
    ctx.setLineDash([2, 4]); ctx.strokeRect(0.5, 0.5, W - 1, H - 1); ctx.setLineDash([]);
    ctx.lineWidth = 1;
    for (const [i, j] of edges) {
      ctx.strokeStyle = `rgba(150,172,200,${0.22 + k * 0.5})`;
      ctx.beginPath(); ctx.moveTo(pts[i].x * W, pts[i].y * H); ctx.lineTo(pts[j].x * W, pts[j].y * H); ctx.stroke();
    }
    for (const p of pts) {
      const tw = 0.65 + 0.35 * Math.sin(t / 700 + p.ph), r = (p.r + k * 0.9) * (W / 90);
      ctx.fillStyle = `rgba(225,235,248,${tw})`; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, r, 0, 7); ctx.fill();
    }
    const a = t * orbit.sp + orbit.ph;
    const mx = (orbit.cx + Math.cos(a) * orbit.rx) * W, my = (orbit.cy + Math.sin(a * 1.3) * orbit.ry) * H;
    ctx.strokeStyle = `rgba(255,107,44,${0.25 + k * 0.4})`; ctx.beginPath();
    for (let d = 14; d >= 0; d--) { const aa = a - d * 0.06; const x = (orbit.cx + Math.cos(aa) * orbit.rx) * W, y = (orbit.cy + Math.sin(aa * 1.3) * orbit.ry) * H; d === 14 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = '#ff6b2c'; ctx.beginPath(); ctx.arc(mx, my, 2.4 * (W / 90), 0, 7); ctx.fill();
  }, host);
}

// ───────────────────────────── Разметка ─────────────────────────────
const ICON_GH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.11 2.92.85.09-.66.35-1.11.63-1.37-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.72 0 0 .84-.28 2.75 1.05a9.4 9.4 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9v2.82c0 .27.18.6.69.49A10.26 10.26 0 0 0 22 12.25C22 6.58 17.52 2 12 2z"/></svg>';
const ICON_LI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.54h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.9c0-1.17-.02-2.67-1.63-2.67-1.63 0-1.88 1.27-1.88 2.58V21h-4z"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

export function startLanding(hooks: LandingHooks) {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0];
  const params = new URLSearchParams(location.hash.split('?')[1] ?? location.search);
  const deepLink = (route && route !== 'home') || params.get('sky') === '1' || params.has('app');

  const L = localized;
  const rows: { id: string; name: string; desc: string; go: () => void }[] = [
    { id: 'sky', name: 'SPHEREx Sky', desc: L('Реальные карты SPHEREx, Gaia DR3, архив IRSA', 'Real SPHEREx maps, Gaia DR3, IRSA archive'), go: hooks.openSky },
  ];
  if (hooks.openLab) rows.push({ id: 'lab', name: 'Epoch Lab', desc: L('Реальные кадры по эпохам, поиск движущихся источников', 'Real exposures by epoch, moving-source search'), go: hooks.openLab });
  rows.push({ id: 'obs', name: L('3D-обсерватория', '3D Observatory'), desc: L('Солнечная система и орбита SPHEREx в реальном времени', 'Solar System and the SPHEREx orbit in real time'), go: () => {} });

  const root = document.createElement('div');
  root.id = 'landing';
  root.innerHTML = `
    <div class="ld-reticle" aria-hidden="true"><i></i><i></i><b></b></div>
    <nav class="ld-rail" aria-hidden="true"><a data-t="top"><i></i><span>${L('Старт', 'Top')}</span></a><a data-t="ld-explore"><i></i><span>${L('Вход', 'Start')}</span></a><a data-t="ld-about"><i></i><span>${L('О проекте', 'About')}</span></a><a data-t="ld-team"><i></i><span>${L('Команда', 'Team')}</span></a></nav>
    <header class="ld-nav">
      <a class="ld-brand" data-t="top"><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="3.2"/><ellipse cx="14" cy="14" rx="12" ry="5.2" transform="rotate(-24 14 14)"/><circle cx="24.4" cy="9.6" r="1.6"/></svg><span>SOLAR EXPLORER</span></a>
      <nav><a data-t="ld-explore">${L('Начать', 'Explore')}</a><a data-t="ld-about">${L('О проекте', 'About')}</a><a data-t="ld-team">${L('Контакты', 'Contact')}</a>
        <span class="ld-lang"><button type="button" data-lang="ru" class="${getLang() === 'ru' ? 'on' : ''}">RU</button><button type="button" data-lang="en" class="${getLang() === 'en' ? 'on' : ''}">EN</button></span></nav>
    </header>

    <section class="ld-hero" id="top">
      <canvas class="ld-hero-canvas" aria-hidden="true"></canvas>
      <div class="ld-hero-text">
        <div class="ld-eyebrow rv">NASA SPACE APPS CHALLENGE 2026 · GLOBAL NOMINEE</div>
        <h1 aria-label="SOLAR EXPLORER">${'SOLAR EXPLORER'.split('').map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h1>
        <p class="ld-tag rv">${L('Небо меняется. Мы измеряем, как.', 'The sky changes. We measure how.')}</p>
        <p class="ld-sub rv">PlanetX × SPHEREx</p>
      </div>
      <button class="ld-scroll" type="button" data-t="ld-explore" aria-label="${L('Войти', 'Enter')}"><span>${L('Войти', 'Enter')}</span><i></i></button>
      <dl class="ld-facts">
        <div><dt>${L('ИК-каналов', 'IR bands')}</dt><dd><b data-n="102" data-d="0">0</b></dd></div>
        <div><dt>${L('Пиксель', 'Pixel')}</dt><dd><b data-n="6.2" data-d="1">0</b>″</dd></div>
        <div><dt>${L('Обзоров за 25 мес.', 'Surveys in 25 mo')}</dt><dd><b data-n="4" data-d="0">0</b></dd></div>
        <div><dt>${L('Измерений', 'Measurements')}</dt><dd><b data-n="1.4" data-d="1">0</b>·10¹²</dd></div>
      </dl>
    </section>

    <section class="ld-sec ld-explore" id="ld-explore">
      <div class="ld-wrap">
        <h2 class="rv">${L('Начать', 'Start')}</h2>
        <div class="ld-rows">
          ${rows.map((r) => `<button type="button" class="ld-row rv" data-go="${r.id}"><span class="ld-row-name">${r.name}</span><span class="ld-row-desc">${r.desc}</span><span class="ld-row-go">${ARROW}</span><i class="ld-row-scan"></i></button>`).join('')}
        </div>
        <button type="button" class="ld-enter rv" id="ld-enter"><span>${L('Войти в обсерваторию', 'Enter the observatory')}</span>${ARROW}</button>
      </div>
    </section>

    <section class="ld-sec ld-about" id="ld-about">
      <div class="ld-wrap">
        <h2 class="rv">${L('О проекте', 'About')}</h2>
        <div class="ld-story">
          <div class="ld-steps">
            <p class="ld-step" data-s="0">${L('SPHEREx проходит по всему небу примерно раз в полгода.', 'SPHEREx maps the whole sky about every six months.')}</p>
            <p class="ld-step" data-s="1">${L('Между проходами Земля смещается на 2 а.е. Близкие тела сдвигаются на фоне звёзд.', 'Between passes Earth moves 2 AU. Nearby bodies shift against the stars.')}</p>
            <p class="ld-step" data-s="2">${L(`Тело на 500 а.е. сдвигается на ${Math.round(2 * AU_ARCSEC / 500)}″: ${Math.round(2 * AU_ARCSEC / 500 / PIXEL_ARCSEC)} пикселей SPHEREx. Звёзды остаются на месте.`, `A body at 500 AU shifts ${Math.round(2 * AU_ARCSEC / 500)}″: ${Math.round(2 * AU_ARCSEC / 500 / PIXEL_ARCSEC)} SPHEREx pixels. Stars stay put.`)}</p>
            <p class="ld-step" data-s="3">${L('Мы ищем то, что не стоит на месте, и считаем расстояние по параллаксу.', 'We look for what won’t hold still and measure its distance from parallax.')}</p>
          </div>
          <div class="ld-story-cv"><canvas aria-label="${L('Схема параллакса в масштабе пикселей SPHEREx', 'Parallax diagram at SPHEREx pixel scale')}"></canvas></div>
        </div>
        <dl class="ld-data rv">
          <div><dt>${L('Реальные данные', 'Real data')}</dt><dd>${L('карты SPHEREx QR2 · Gaia DR3 · архив IRSA · орбиты CelesTrak, JPL, MPC', 'SPHEREx QR2 maps · Gaia DR3 · IRSA archive · CelesTrak, JPL, MPC orbits')}</dd></div>
          <div><dt>${L('Синтетика', 'Synthetic')}</dt><dd>${L('консоль «Planet X · симуляция» · ИК-фон в 3D (иллюстрация)', 'Planet X · simulation console · 3D IR background (illustration)')}</dd></div>
        </dl>
      </div>
    </section>

    <section class="ld-sec ld-team" id="ld-team">
      <div class="ld-wrap">
        <h2 class="rv">Contact Us</h2>
        <p class="ld-lead rv">${L('Свяжитесь с командой Solar Explorer.', 'Get in touch with the team behind Solar Explorer.')}</p>
        <p class="ld-about-team rv">${L('Мы сделали Solar Explorer для NASA Space Apps Challenge 2026: локальный победитель, Global Nominee.', 'We built Solar Explorer for NASA Space Apps Challenge 2026: local winner, Global Nominee.')}</p>
        <div class="ld-cards">
          ${TEAM.map(([a, b], i) => `
            <article class="ld-card rv${a === 'None' ? ' empty' : ''}" style="--d:${i * 70}ms">
              <canvas width="90" height="90" aria-hidden="true"></canvas>
              <h3><span>${a}</span><span>${b}</span></h3>
              <div class="ld-ico">
                <button type="button" class="ld-i li" aria-label="LinkedIn">${ICON_LI}</button>
                <a class="ld-i gh" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${ICON_GH}</a>
              </div>
              <i class="ld-c tl"></i><i class="ld-c br"></i>
            </article>`).join('')}
        </div>
      </div>
    </section>

    <footer class="ld-foot">
      <div class="ld-wrap ld-foot-in">
        <ul>
          <li>${L('Карты неба SPHEREx', 'SPHEREx sky maps')}: NASA/JPL-Caltech/IPAC, <a href="https://aladin.cds.unistra.fr/AladinLite/" target="_blank" rel="noopener noreferrer">CDS HiPS · Aladin Lite</a>.</li>
          <li>${L('Астрометрия', 'Astrometry')}: <a href="https://gea.esac.esa.int/archive/" target="_blank" rel="noopener noreferrer">ESA Gaia DR3</a>. ${L('Архив', 'Archive')}: <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener noreferrer">NASA/IPAC IRSA</a>.</li>
          <li>${L('Текстуры планет', 'Planet textures')}: <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a> (CC BY 4.0), Stellarium, NASA 3D Resources.</li>
          <li>${L('Орбиты', 'Orbits')}: CelesTrak, JPL, MPC.</li>
          <li>${L('Сделано на', 'Built with')} three.js, astronomy-engine, satellite.js, Vite.</li>
          <li>${L('Независимый проект, не связан с NASA.', 'Independent project, not affiliated with NASA.')} © 2026</li>
        </ul>
        <a class="ld-gh-big" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${ICON_GH}</a>
      </div>
    </footer>`;
  document.body.appendChild(root);
  document.body.classList.add('landing-on');
  if (deepLink) { root.hidden = true; document.body.classList.remove('landing-on'); }

  // ── прокрутка к якорям
  const scrollTo = (id: string) => {
    if (id === 'top') { root.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const el = root.querySelector<HTMLElement>(`#${id}`);
    if (el) root.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
  };
  root.querySelectorAll<HTMLElement>('[data-t]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo(a.dataset.t!); }));
  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang as 'ru' | 'en')));

  // ── герой
  const pointer = { x: 0, y: 0 };
  root.addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth - 0.5) * 2; pointer.y = (e.clientY / innerHeight - 0.5) * 2; });
  heroScene(root.querySelector<HTMLCanvasElement>('.ld-hero-canvas')!, root, pointer);

  // ── история про параллакс
  const story = root.querySelector<HTMLElement>('.ld-story')!;
  const steps = [...root.querySelectorAll<HTMLElement>('.ld-step')];
  const getP = () => {
    const r = story.getBoundingClientRect(), vh = root.clientHeight;
    return clamp((vh * 0.35 - r.top) / Math.max(1, r.height - vh * 0.1));
  };
  storyScene(story.querySelector('canvas')!, root, getP);
  const markSteps = () => {
    const idx = Math.min(3, Math.floor(clamp(getP(), 0, 0.9999) * 4));
    steps.forEach((s, i) => s.classList.toggle('on', i === idx));
  };

  // ── аватары команды
  root.querySelectorAll<HTMLElement>('.ld-card').forEach((card, i) => {
    constellation(card.querySelector('canvas')!, TEAM[i].join(' '), TEAM[i][0] === 'None', card);
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`); card.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
      card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`); card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
  // LinkedIn: по требованию клик ничего не делает
  root.querySelectorAll<HTMLButtonElement>('.ld-i.li').forEach((b) => b.addEventListener('click', (e) => e.preventDefault()));

  // ── появление блоков, счётчики, рейка
  const countUp = (b: HTMLElement) => {
    const to = Number(b.dataset.n), d = Number(b.dataset.d);
    if (reduced()) { b.textContent = to.toFixed(d); return; }
    const t0 = performance.now();
    const tick = (t: number) => { const k = easeOut((t - t0) / 1600); b.textContent = (to * k).toFixed(d); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root, threshold: 0.15 });
  root.querySelectorAll('.rv').forEach((el) => io.observe(el));
  const fio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelectorAll<HTMLElement>('b[data-n]').forEach(countUp); fio.disconnect(); } }), { root, threshold: 0.4 });
  fio.observe(root.querySelector('.ld-facts')!);
  const secs = ['top', 'ld-explore', 'ld-about', 'ld-team'].map((id) => root.querySelector<HTMLElement>(`#${id}`)!);
  const rail = [...root.querySelectorAll<HTMLElement>('.ld-rail a')];
  const onScroll = () => {
    const mid = root.scrollTop + root.clientHeight * 0.5;
    let cur = 0; secs.forEach((s, i) => { if (s.offsetTop <= mid) cur = i; });
    rail.forEach((a, i) => a.classList.toggle('on', i === cur));
    root.classList.toggle('scrolled', root.scrollTop > 40);
    markSteps();
  };
  root.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ── прицел курсора
  const ret = root.querySelector<HTMLElement>('.ld-reticle')!;
  if (matchMedia('(pointer: fine)').matches && !reduced()) {
    let tx = -50, ty = -50, x = -50, y = -50;
    root.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; ret.classList.add('show'); });
    root.addEventListener('pointerover', (e) => { ret.classList.toggle('hot', !!(e.target as HTMLElement).closest('a,button,.ld-row')); });
    root.addEventListener('pointerleave', () => ret.classList.remove('show'));
    const loop = () => { x = lerp(x, tx, 0.22); y = lerp(y, ty, 0.22); ret.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // ── вход: радиальный «диафрагменный» переход
  let leaving = false;
  const leave = (ev: Event | null, after?: () => void) => {
    if (leaving || root.hidden) return;
    leaving = true;
    const m = ev as MouseEvent | null;
    const x = m && 'clientX' in m && m.clientX ? m.clientX : innerWidth / 2, y = m && 'clientY' in m && m.clientY ? m.clientY : innerHeight / 2;
    root.style.clipPath = `circle(150% at ${x}px ${y}px)`;
    root.style.transition = 'none';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.style.transition = 'clip-path .95s cubic-bezier(.65,0,.25,1)';
      root.style.clipPath = `circle(0% at ${x}px ${y}px)`;
    }));
    setTimeout(() => {
      root.hidden = true; root.style.clipPath = ''; root.style.transition = '';
      document.body.classList.remove('landing-on'); leaving = false;
      after?.();
    }, reduced() ? 0 : 980);
  };
  root.querySelector('#ld-enter')!.addEventListener('click', (e) => leave(e));
  root.querySelectorAll<HTMLElement>('.ld-row').forEach((el) => el.addEventListener('click', (e) => {
    const r = rows.find((x) => x.id === el.dataset.go)!;
    leave(e, r.go);
  }));

  const open = () => {
    root.hidden = false; root.scrollTop = 0;
    document.body.classList.add('landing-on');
    root.querySelectorAll('.rv').forEach((el) => el.classList.add('in'));
  };
  // бренд в шапке приложения возвращает на лендинг
  document.querySelector('.brand')?.addEventListener('click', () => { if (!location.hash || location.hash === '#/home') open(); });
  return { open, close: () => leave(null) };
}
