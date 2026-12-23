import { localized, getLang, setLang } from './i18n';
import { loadAladin, type AladinT } from './skyViewer';
import './landing.css';
// Лендинг по структуре Lunar Trek: фон на всю страницу, название по центру, панели
// Explore / About / Contact, футер с кредитами и GitHub. Содержимое и палитра свои.

const REPO = 'https://github.com/arslonovalisher095-create/SolarSystemCore';
const TEAM = ['Arslonov Alisher', 'Shoxrux Daminov', 'Rustamov Jafar', 'Kuchkarov Umar', 'Sherzodov Bobur', ' '];

export interface LandingHooks {
  openSky(): void;
  openLab?(): void;
}

const GH = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
const LI = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z"/></svg>';
const ARROW = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/><path fill-rule="evenodd" d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0v-5z"/></svg>';

function stars(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let a = 12345;
    const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    for (let i = 0; i < Math.round(w * h / 3800); i++) {
      const m = Math.pow(rnd(), 4);
      ctx.fillStyle = `rgba(220,228,240,${0.25 + m * 0.7})`;
      const s = 0.6 + m * 1.6;
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
  };
  draw();
  addEventListener('resize', draw);
}


// Фон: настоящее небо SPHEREx (HiPS CDS) медленно плывёт позади названия и пролетает по реальным целям.
const FLIGHT: { name: string; ra: number; dec: number; fov: number }[] = [
  { name: localized('Центр Галактики', 'Galactic Center'), ra: 266.42, dec: -29.0, fov: 42 },
  { name: localized('Туманность Ориона', 'Orion Nebula'), ra: 83.82, dec: -5.39, fov: 22 },
  { name: localized('Туманность Андромеды', 'Andromeda Galaxy'), ra: 10.68, dec: 41.27, fov: 18 },
  { name: localized('Полюс эклиптики', 'Ecliptic pole'), ra: 270.0, dec: 66.56, fov: 55 },
];
const D2R = Math.PI / 180;
const toVec = (ra: number, dec: number): [number, number, number] => [Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R)];
const fromVec = (v: number[]): [number, number] => [((Math.atan2(v[1], v[0]) / D2R) + 360) % 360, Math.asin(Math.max(-1, Math.min(1, v[2]))) / D2R];
function slerp(a: number[], b: number[], t: number) {
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), w = Math.acos(d), s = Math.sin(w) || 1;
  const k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s;
  return [k1 * a[0] + k2 * b[0], k1 * a[1] + k2 * b[1], k1 * a[2] + k2 * b[2]];
}
async function skyBackdrop(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('.ld-sky')!;
  const hud = root.querySelector<HTMLElement>('#ld-hud')!;
  try {
    const lib = await loadAladin();
    const a: AladinT = lib.aladin(host, {
      fov: FLIGHT[0].fov, target: `${FLIGHT[0].ra} ${FLIGHT[0].dec}`, cooFrame: 'ICRS',
      showReticle: false, showZoomControl: false, showFullscreenControl: false, showLayersControl: false, showGotoControl: false,
      showFrame: false, showCooGridControl: false, showProjectionControl: false, showSettingsControl: false, showShareControl: false,
      showSimbadPointerControl: false, showContextMenu: false, showStatusBar: false,
    });
    a.setBaseImageLayer(lib.imageHiPS ? lib.imageHiPS('https://alasky.cds.unistra.fr/SPHEREx/color') : a.newImageSurvey?.('https://alasky.cds.unistra.fr/SPHEREx/color'));
    host.classList.add('ready');
    const DWELL = 11000, FLY = 7000;
    let i = 0, t0 = performance.now(), ra = FLIGHT[0].ra, dec = FLIGHT[0].dec, fov = FLIGHT[0].fov, last = 0;
    const ease = (x: number) => x * x * (3 - 2 * x);
    const frame = (now: number) => {
      requestAnimationFrame(frame);
      if (root.hidden || document.hidden || root.scrollTop > innerHeight * 1.2) { t0 += now - (last || now); last = now; return; }
      last = now;
      const cur = FLIGHT[i], nxt = FLIGHT[(i + 1) % FLIGHT.length], el = now - t0;
      if (el < DWELL) {
        ra = cur.ra + (el / 1000) * 0.12; dec = cur.dec; fov = cur.fov * (1 - 0.06 * (el / DWELL));
      } else if (el < DWELL + FLY) {
        const k = ease((el - DWELL) / FLY);
        [ra, dec] = fromVec(slerp(toVec(cur.ra + (DWELL / 1000) * 0.12, cur.dec), toVec(nxt.ra, nxt.dec), k));
        fov = cur.fov * 0.94 + (nxt.fov - cur.fov * 0.94) * k;
      } else { i = (i + 1) % FLIGHT.length; t0 = now; }
      a.gotoRaDec(ra, dec); a.setFoV(fov);
      const shown = el < DWELL + FLY * 0.5 ? cur : nxt;
      hud.textContent = `SPHEREx QR2 · ${shown.name} · RA ${ra.toFixed(2)}° Dec ${dec.toFixed(2)}°`;
    };
    requestAnimationFrame(frame);
  } catch {
    hud.textContent = '';
  }
}

export function startLanding(hooks: LandingHooks) {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0];
  const params = new URLSearchParams(location.hash.split('?')[1] ?? location.search);
  const deepLink = (route && route !== 'home') || params.get('sky') === '1';
  const L = localized;

  const links: { label: string; go: () => void }[] = [
    { label: L('Открыть карты неба SPHEREx', 'Explore the SPHEREx sky'), go: hooks.openSky },
  ];
  if (hooks.openLab) links.push({ label: L('Сравнить эпохи в Epoch Lab', 'Compare epochs in Epoch Lab'), go: hooks.openLab });
  links.push({ label: L('Открыть Солнечную систему в 3D', 'Explore the Solar System in 3D'), go: () => {} });

  const root = document.createElement('div');
  root.id = 'landing';
  root.innerHTML = `
    <div class="ld-bg"><canvas></canvas><div class="ld-sky"></div><div class="ld-shade"></div></div>
    <nav class="ld-nav"><div class="ld-nav-in">
      <a data-t="ld-explore">${L('Начать', 'Explore')}</a>
      <a data-t="ld-about">${L('О проекте', 'About')}</a>
      <a data-t="ld-contact">${L('Контакты', 'Contact')}</a>
      <a data-lang="${getLang() === 'ru' ? 'en' : 'ru'}">${getLang() === 'ru' ? 'EN' : 'RU'}</a>
    </div></nav>

    <header class="ld-home"><h1 class="ld-hero-title" aria-label="SOLAR EXPLORER">${[...'SOLAR EXPLORER'].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h1><p class="ld-hud" id="ld-hud"></p></header>

    <section id="ld-explore"><div class="ld-panel light"><div class="ld-container">
      <div class="ld-header"><h2 class="rv">${L('Начать', 'Explore the sky')}</h2></div>
      <div class="ld-body">
        <p class="ld-lead rv from-r">${L('Реальные карты SPHEREx, звёзды Gaia DR3 и архив IRSA в одном месте. Откройте поле неба и сравните эпохи, чтобы увидеть, что движется.', 'Real SPHEREx maps, Gaia DR3 stars and the IRSA archive in one place. Open a field of sky and compare epochs to see what moves.')}</p>
        <hr />
        ${links.map((l, i) => `<button type="button" class="ld-link rv from-l" data-go="${i}"><h3>${l.label}</h3></button>`).join('')}
      </div>
    </div></div></section>

    <section id="ld-about"><div class="ld-panel dark"><div class="ld-container">
      <div class="ld-header"><h2 class="rv">${L('О Solar Explorer', 'About Solar Explorer')}</h2><p class="ld-subtitle rv">${L('Как SPHEREx помогает найти то, что движется.', 'How SPHEREx can reveal what moves.')}</p></div>
      <div class="ld-body">
        <div class="ld-text rv">
          <p class="ld-lead">${L('SPHEREx снимает всё небо в 102 инфракрасных цветах от 0.75 до 5.0 мкм, пиксель 6.2″, и повторяет обзор примерно каждые полгода.', 'SPHEREx maps the whole sky in 102 infrared colors from 0.75 to 5.0 μm with 6.2″ pixels, and repeats the survey about every six months.')}</p>
          <p class="ld-lead">${L('За это время Земля проходит около 2 а.е., и близкие тела сдвигаются на фоне звёзд. Тело на 500 а.е. сместилось бы на 825″, то есть на 133 пикселя, а звёзды остались бы на месте.', 'In that time Earth travels about 2 AU, so nearby bodies shift against the stars. A body at 500 AU would move 825″, or 133 pixels, while the stars stay put.')}</p>
          <p class="ld-lead">${L('Solar Explorer переносит это в браузер: реальные карты SPHEREx, собственные движения Gaia DR3, метаданные архива IRSA и живая Солнечная система. Консоль Planet X, это учебная симуляция на синтетических данных.', 'Solar Explorer puts this in the browser: real SPHEREx maps, Gaia DR3 proper motions, IRSA archive metadata and the live Solar System. The Planet X console is a training simulation on synthetic data.')}</p>
        </div>
        <hr />
        <div class="ld-research rv">
          <a href="https://www.spaceappschallenge.org/" target="_blank" rel="noopener noreferrer">NASA Space Apps Challenge ${ARROW}</a>
          <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener noreferrer">SPHEREx · NASA/IPAC IRSA ${ARROW}</a>
          <a href="https://gea.esac.esa.int/archive/" target="_blank" rel="noopener noreferrer">Gaia archive · ESA ${ARROW}</a>
        </div>
      </div>
    </div></div></section>

    <section id="ld-contact"><div class="ld-panel light"><div class="ld-container">
      <div class="ld-header"><h2 class="rv">Contact Us</h2><p class="ld-subtitle rv">${L('Свяжитесь с командой Solar Explorer.', 'Get in touch with the team behind Solar Explorer.')}</p></div>
      <div class="ld-body">
        <p class="ld-lead rv">${L('Мы сделали Solar Explorer для NASA Space Apps Challenge 2026: победители локального этапа и Global Nominee. Наша цель: сделать данные SPHEREx доступными каждому.', 'We built Solar Explorer for NASA Space Apps Challenge 2026: local winners and Global Nominee. Our goal is to make SPHEREx data easy for anyone to explore.')}</p>
        <hr />
        <div class="ld-contacts">
          ${TEAM.map((n, i) => {
            const [a = '', b = ''] = n.trim().split(' ');
            return `<div class="ld-person rv from-l" style="transition-delay:${(i % 2) * 120}ms">
              <div class="ld-photo">${(a[0] ?? '') + (b[0] ?? '')}</div>
              <div class="ld-person-in"><h3>${a}<br />${b}</h3>
                <div class="ld-social"><button type="button" class="ld-ico" aria-label="LinkedIn">${LI}</button><a class="ld-ico" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${GH}</a></div></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div></div></section>

    <footer class="ld-footer"><div class="ld-container rv">
      <div class="ld-foot-row">
        <div>
          <p>${L('Карты неба SPHEREx:', 'SPHEREx sky maps by')} <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener noreferrer">NASA/JPL-Caltech/IPAC</a>, ${L('через', 'via')} <a href="https://aladin.cds.unistra.fr/AladinLite/" target="_blank" rel="noopener noreferrer">CDS HiPS</a>.</p>
          <p>${L('Астрометрия:', 'Astrometry from')} <a href="https://gea.esac.esa.int/archive/" target="_blank" rel="noopener noreferrer">ESA Gaia DR3</a>.</p>
          <p>${L('Текстуры планет:', 'Planet textures from')} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a>.</p>
          <p>${L('Орбиты:', 'Orbits from')} <a href="https://celestrak.org/" target="_blank" rel="noopener noreferrer">CelesTrak</a>, <a href="https://ssd.jpl.nasa.gov/" target="_blank" rel="noopener noreferrer">JPL</a> ${L('и', 'and')} <a href="https://minorplanetcenter.net/" target="_blank" rel="noopener noreferrer">MPC</a>.</p>
          <p>${L('Сделано на', 'Developed with')} <a href="https://threejs.org/" target="_blank" rel="noopener noreferrer">three.js</a>.</p>
        </div>
        <a class="ld-gh" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${GH}</a>
      </div>
      <hr />
      <p>&copy; 2026</p>
    </div></footer>`;
  document.body.appendChild(root);
  document.body.classList.add('landing-on');
  if (deepLink) { root.hidden = true; document.body.classList.remove('landing-on'); }

  stars(root.querySelector('canvas')!);
  skyBackdrop(root);

  const scrollTo = (id: string) => { const el = root.querySelector<HTMLElement>(`#${id}`); if (el) root.scrollTo({ top: el.offsetTop - 20, behavior: 'smooth' }); };
  root.querySelectorAll<HTMLElement>('[data-t]').forEach((a) => a.addEventListener('click', () => scrollTo(a.dataset.t!)));
  root.querySelector<HTMLElement>('[data-lang]')?.addEventListener('click', (e) => setLang((e.currentTarget as HTMLElement).dataset.lang as 'ru' | 'en'));
  root.querySelector('.ld-person button')?.addEventListener('click', (e) => e.preventDefault());
  root.querySelectorAll<HTMLButtonElement>('.ld-ico[aria-label="LinkedIn"]').forEach((b) => b.addEventListener('click', (e) => e.preventDefault()));

  // шапка получает фон после 100 px прокрутки, блоки появляются при входе в экран
  const nav = root.querySelector('.ld-nav')!;
  root.addEventListener('scroll', () => nav.classList.toggle('solid', root.scrollTop > 100), { passive: true });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root, threshold: 0.12 });
  root.querySelectorAll('.rv').forEach((el) => io.observe(el));
  requestAnimationFrame(() => root.querySelector('.ld-hero-title')!.classList.add('in'));

  const leave = (after?: () => void) => {
    root.classList.add('leaving');
    setTimeout(() => { root.hidden = true; root.classList.remove('leaving'); document.body.classList.remove('landing-on'); after?.(); }, 600);
  };
  root.querySelectorAll<HTMLElement>('.ld-link').forEach((b) => b.addEventListener('click', () => leave(links[Number(b.dataset.go)].go)));

  const open = () => { root.hidden = false; root.scrollTop = 0; document.body.classList.add('landing-on'); };
  document.querySelector('.brand')?.addEventListener('click', () => { if (!location.hash || location.hash === '#/home') open(); });
  return { open, close: () => leave() };
}
