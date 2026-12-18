// Чистая астрометрия без зависимостей от DOM и сети: всё, что считается по реальным данным
// (Gaia DR3, расписание наблюдений SPHEREx из IRSA), живёт здесь и покрыто тестами.

export const SPHEREX_PIXEL_ARCSEC = 6.2;
export const GAIA_DR3_EPOCH = 2016.0;
const MJD_J2000 = 51544.5;
const MJD_UNIX_EPOCH = 40587;
const D2R = Math.PI / 180;

/** Звезда из каталога: положение на эпоху `epoch`, собственное движение в mas/год (pmra уже включает cos δ, как в Gaia). */
export interface Astrometry {
  ra: number; // град
  dec: number; // град
  pmra: number; // mas/yr, μα* = μα·cos δ
  pmdec: number; // mas/yr
  epoch: number; // юлианский год, для Gaia DR3 = 2016.0
}

export const mjdToYear = (mjd: number) => 2000 + (mjd - MJD_J2000) / 365.25;
export const mjdToDate = (mjd: number) => new Date((mjd - MJD_UNIX_EPOCH) * 86400000);
export const mjdToIso = (mjd: number) => mjdToDate(mjd).toISOString().slice(0, 10);

export const totalPm = (pmra: number, pmdec: number) => Math.hypot(pmra, pmdec);

/** Расстояние в парсеках по параллаксу (mas). null, если параллакс неположителен. */
export const distancePc = (parallaxMas: number | null | undefined) =>
  parallaxMas != null && parallaxMas > 0 ? 1000 / parallaxMas : null;

/** Линейный перенос положения звезды на другую эпоху (без параллакса и лучевой скорости). */
export function propagate(s: Astrometry, toYear: number): { ra: number; dec: number } {
  const dt = toYear - s.epoch;
  const dec = s.dec + (s.pmdec * dt) / 3.6e6;
  const cosd = Math.cos(((s.dec + dec) / 2) * D2R);
  const ra = s.ra + (s.pmra * dt) / 3.6e6 / cosd;
  return { ra: ((ra % 360) + 360) % 360, dec };
}

/** Угловое расстояние между двумя точками, угловые секунды (haversine). */
export function angularSepArcsec(ra1: number, dec1: number, ra2: number, dec2: number): number {
  const p1 = dec1 * D2R, p2 = dec2 * D2R;
  const dp = p2 - p1, dl = (ra2 - ra1) * D2R;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(a))) * (180 / Math.PI) * 3600;
}

/** Смещение звезды между двумя эпохами, угловые секунды. */
export function displacementArcsec(s: Astrometry, fromYear: number, toYear: number): number {
  const a = propagate(s, fromYear), b = propagate(s, toYear);
  return angularSepArcsec(a.ra, a.dec, b.ra, b.dec);
}

export const arcsecToPixels = (arcsec: number, pixelArcsec = SPHEREX_PIXEL_ARCSEC) => arcsec / pixelArcsec;

export type Detectability = 'clear' | 'marginal' | 'subpixel';
/** Заметно ли смещение на кадрах с пикселем 6,2″: ≥2 пикс. — чётко, 0,5–2 — на пределе, <0,5 — меньше пикселя. */
export function detectability(shiftPx: number): Detectability {
  if (shiftPx >= 2) return 'clear';
  if (shiftPx >= 0.5) return 'marginal';
  return 'subpixel';
}

export interface Visit { startMjd: number; endMjd: number; count: number }
/** Группирует моменты наблюдений (MJD) в «проходы»: разрыв больше gapDays начинает новый проход. */
export function clusterVisits(mjds: number[], gapDays = 20): Visit[] {
  const sorted = mjds.filter(Number.isFinite).slice().sort((x, y) => x - y);
  const out: Visit[] = [];
  for (const m of sorted) {
    const last = out[out.length - 1];
    if (last && m - last.endMjd <= gapDays) { last.endMjd = m; last.count++; }
    else out.push({ startMjd: m, endMjd: m, count: 1 });
  }
  return out;
}

/** Разбор CSV (RFC 4180, кавычки и запятые внутри полей) в массив объектов; ключи приводятся к нижнему регистру. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
