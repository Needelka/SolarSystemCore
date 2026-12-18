// Клиент реальных открытых данных. Ничего не выдумано: только запросы к публичным сервисам.
//  • Gaia DR3 (ESA, TAP)             — положения, собственные движения, параллаксы
//  • NASA/IPAC IRSA (TAP, SPHEREx)   — расписание реальных наблюдений SPHEREx для точки неба
// Запрос идёт напрямую из браузера. Если сервис не отдаёт CORS-заголовки или недоступен,
// и задан VITE_PROXY_URL, повторяем через наш серверный прокси (server/proxy.mjs).
import { parseCsv, type Astrometry } from './astrometry';

const env = import.meta.env as Record<string, string | undefined>;
const PROXY = (env.VITE_PROXY_URL ?? '').replace(/\/$/, '');

export const GAIA_TAP = 'https://gea.esac.esa.int/tap-server/tap/sync';
export const IRSA_TAP = 'https://irsa.ipac.caltech.edu/TAP/sync';

export interface Provenance { source: string; via: 'direct' | 'proxy'; fetchedAt: string }

async function getText(url: string, timeoutMs = 30000): Promise<{ text: string; via: 'direct' | 'proxy' }> {
  let directErr: unknown;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (r.ok) return { text: await r.text(), via: 'direct' };
    directErr = new Error(`HTTP ${r.status}`);
  } catch (e) { directErr = e; }
  if (!PROXY) throw directErr;
  const r = await fetch(`${PROXY}?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`proxy HTTP ${r.status}`);
  return { text: await r.text(), via: 'proxy' };
}

const tapUrl = (base: string, adql: string) =>
  `${base}?REQUEST=doQuery&LANG=ADQL&FORMAT=csv&QUERY=${encodeURIComponent(adql)}`;

export interface GaiaMover extends Astrometry {
  sourceId: string;
  gMag: number | null;
  pm: number; // полное собственное движение, mas/yr
  parallax: number | null; // mas
}

export function gaiaMoversAdql(ra: number, dec: number, radiusDeg: number, minPmMasYr: number, limit = 300): string {
  const f = (x: number) => x.toFixed(6);
  return `SELECT TOP ${limit} source_id, ra, dec, pmra, pmdec, parallax, phot_g_mean_mag, ref_epoch, SQRT(pmra*pmra+pmdec*pmdec) AS pm `
    + `FROM gaiadr3.gaia_source `
    + `WHERE 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${f(ra)},${f(dec)},${f(radiusDeg)})) `
    + `AND pmra IS NOT NULL AND SQRT(pmra*pmra+pmdec*pmdec) > ${minPmMasYr} `
    + `ORDER BY pm DESC`;
}

const num = (s: string | undefined) => (s === undefined || s === '' || s.toLowerCase() === 'nan' ? null : Number(s));

/** Звёзды Gaia DR3 с большим собственным движением в круге поля. */
export async function gaiaMovers(ra: number, dec: number, radiusDeg: number, minPmMasYr: number): Promise<{ rows: GaiaMover[]; prov: Provenance }> {
  const { text, via } = await getText(tapUrl(GAIA_TAP, gaiaMoversAdql(ra, dec, radiusDeg, minPmMasYr)));
  const rows = parseCsv(text).flatMap((r): GaiaMover[] => {
    const ra_ = num(r.ra), dec_ = num(r.dec), pmra = num(r.pmra), pmdec = num(r.pmdec);
    if (ra_ == null || dec_ == null || pmra == null || pmdec == null) return [];
    return [{
      sourceId: r.source_id, ra: ra_, dec: dec_, pmra, pmdec,
      epoch: num(r.ref_epoch) ?? 2016.0, parallax: num(r.parallax), gMag: num(r.phot_g_mean_mag), pm: Math.hypot(pmra, pmdec),
    }];
  });
  return { rows, prov: { source: 'ESA Gaia DR3 · gea.esac.esa.int TAP', via, fetchedAt: new Date().toISOString() } };
}

export interface SpherexObs { band: string; startMjd: number; endMjd: number }

export function spherexEpochsAdql(ra: number, dec: number): string {
  return `SELECT p.time_bounds_lower AS t0, p.time_bounds_upper AS t1, p.energy_bandpassname AS band `
    + `FROM spherex.artifact a JOIN spherex.plane p ON a.planeid = p.planeid `
    + `WHERE 1 = CONTAINS(POINT('ICRS', ${ra.toFixed(6)}, ${dec.toFixed(6)}), p.poly) `
    + `ORDER BY p.time_bounds_lower`;
}

/** Реальные наблюдения SPHEREx, покрывающие точку неба (метаданные из архива IRSA). */
export async function spherexEpochs(ra: number, dec: number): Promise<{ rows: SpherexObs[]; prov: Provenance }> {
  const { text, via } = await getText(tapUrl(IRSA_TAP, spherexEpochsAdql(ra, dec)), 45000);
  const seen = new Set<string>();
  const rows: SpherexObs[] = [];
  for (const r of parseCsv(text)) {
    const t0 = num(r.t0), t1 = num(r.t1);
    if (t0 == null || t1 == null) continue;
    const key = `${r.band}|${t0}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ band: (r.band ?? '').replace('SPHEREx-', ''), startMjd: t0, endMjd: t1 });
  }
  return { rows, prov: { source: 'NASA/IPAC IRSA · SPHEREx archive (TAP)', via, fetchedAt: new Date().toISOString() } };
}
