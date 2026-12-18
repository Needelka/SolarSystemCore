import { test, expect } from 'vitest';
import {
  propagate, displacementArcsec, angularSepArcsec, arcsecToPixels, clusterVisits, parseCsv,
  mjdToYear, mjdToIso, detectability, distancePc, GAIA_DR3_EPOCH,
} from './astrometry';

// Звезда Барнарда по Gaia DR3 (значения порядка каталога): μα* ≈ −798.6, μδ ≈ +10328 mas/yr, ϖ ≈ 546.98 mas
const barnard = { ra: 269.4520, dec: 4.6934, pmra: -798.58, pmdec: 10328.12, epoch: GAIA_DR3_EPOCH };

test('угловое расстояние: 1″ по склонению', () => {
  expect(angularSepArcsec(10, 20, 10, 20 + 1 / 3600)).toBeCloseTo(1, 6);
});

test('угловое расстояние: учитывает cos δ по прямому восхождению', () => {
  // 1° по RA на δ=60° = 0.5° на небе = 1800″
  expect(angularSepArcsec(0, 60, 1, 60)).toBeCloseTo(1800, 0);
});

test('перенос на эпоху назад и вперёд обратим', () => {
  const p = propagate(barnard, 1999);
  const back = propagate({ ...barnard, ra: p.ra, dec: p.dec, epoch: 1999 }, 2016);
  expect(back.ra).toBeCloseTo(barnard.ra, 6);
  expect(back.dec).toBeCloseTo(barnard.dec, 6);
});

test('смещение звезды Барнарда 1999→2025.8 ≈ 10.36″/год × 26.8 лет ≈ 278″ ≈ 45 пикселей SPHEREx', () => {
  const arcsec = displacementArcsec(barnard, 1999, 2025.8);
  expect(arcsec).toBeGreaterThan(270);
  expect(arcsec).toBeLessThan(285);
  expect(arcsecToPixels(arcsec)).toBeGreaterThan(43);
  expect(arcsecToPixels(arcsec)).toBeLessThan(46);
});

test('смещение нулевое при той же эпохе и пропорционально времени', () => {
  expect(displacementArcsec(barnard, 2016, 2016)).toBeCloseTo(0, 9);
  const one = displacementArcsec(barnard, 2016, 2017);
  const two = displacementArcsec(barnard, 2016, 2018);
  expect(two / one).toBeCloseTo(2, 3);
});

test('detectability: пороги в пикселях', () => {
  expect(detectability(3)).toBe('clear');
  expect(detectability(1)).toBe('marginal');
  expect(detectability(0.1)).toBe('subpixel');
});

test('distancePc из параллакса', () => {
  expect(distancePc(546.98)).toBeCloseTo(1.828, 2);
  expect(distancePc(-1)).toBeNull();
  expect(distancePc(null)).toBeNull();
});

test('MJD ↔ год/дата', () => {
  expect(mjdToYear(51544.5)).toBeCloseTo(2000, 6);
  expect(mjdToIso(60676)).toBe('2025-01-01');
});

test('clusterVisits группирует наблюдения в проходы по разрыву', () => {
  const v = clusterVisits([60800, 60801, 60805, 60990, 60991, 61170], 20);
  expect(v).toHaveLength(3);
  expect(v[0]).toEqual({ startMjd: 60800, endMjd: 60805, count: 3 });
  expect(v[2].count).toBe(1);
});

test('parseCsv: заголовки в нижнем регистре, кавычки и запятые в полях', () => {
  const rows = parseCsv('SOURCE_ID,Band,note\n1,SPHEREx-D2,"a, b"\r\n2,SPHEREx-D4,"say ""hi"""\n');
  expect(rows).toEqual([
    { source_id: '1', band: 'SPHEREx-D2', note: 'a, b' },
    { source_id: '2', band: 'SPHEREx-D4', note: 'say "hi"' },
  ]);
});
