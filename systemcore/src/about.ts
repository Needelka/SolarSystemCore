import { localized } from './i18n';
// «О проекте» и команда разработчиков для NASA Space Apps Challenge (Planet X & SPHEREx).

export const SHORT_DESCRIPTION =
  localized(
    "Solar Explorer: передовая научная обсерватория и поисковый инструмент NASA Space Apps (Global Nominee), объединяющий реальные ИК-обзоры SPHEREx, кросс-матч Gaia DR3 и трекер космических объектов.",
    "Solar Explorer: advanced NASA Space Apps scientific observatory & discovery tool (Global Nominee) integrating real SPHEREx IR surveys, Gaia DR3 cross-matching, and space object tracking."
  );

export function initAbout() {
  const el = document.createElement('div');
  el.id = 'about';
  el.className = 'hidden';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', localized("О проекте и команда", "About & Team"));
  el.innerHTML = `
    <div class="ab-box ui-panel">
      <header>
        <div>
          <span class="ui-micro">NASA Space Apps Challenge · Global Nominee</span>
          <strong>Solar System Core / Solar Explorer</strong>
        </div>
        <button class="ab-x" aria-label="${localized("Закрыть", "Close")}"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      </header>
      <div class="ab-body">
        <p class="ab-lead">${SHORT_DESCRIPTION}</p>

        <section>
          <h3>${localized("Научное ядро и изюминка концепта", "Scientific Core & Concept Highlights")}</h3>
          <table class="ui-table">
            <tr><td>SPHEREx Sky & Multi-Epochs</td><td><b>Настоящие ИК-карты</b> (QR2, 0.75–5.0 мкм, детекторы D1–D6) из архива NASA/IPAC IRSA. Сравнение проходов в разное время для выявления собственного движения звёзд и поиска кандидатов (Planet X / TNO).</td></tr>
            <tr><td>Astrometry & Gaia DR3</td><td>Кросс-матч с каталогом Gaia DR3, расчёт параллактического сдвига и угловой скорости смещения.</td></tr>
            <tr><td>Spacecraft & Debris Tracker</td><td>Живая орбита SPHEREx (TLE, SGP4) с конусом сканирования и 21 677 объектов CelesTrak.</td></tr>
          </table>
        </section>

        <section>
          <h3>${localized("Команда разработчиков", "The Team")}</h3>
          <p class="ab-subtext">${localized("Участники NASA Space Apps Challenge · Global Nominee", "NASA Space Apps Challenge Participants · Global Nominee")}</p>
          <div class="team-grid">
            <div class="team-card">
              <div class="team-avatar">AA</div>
              <strong>Arslonov Alisher</strong>
              <div class="team-role">Lead Developer & Researcher</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn (Protected)" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub Repository">gh</a>
              </div>
            </div>
            <div class="team-card">
              <div class="team-avatar">SD</div>
              <strong>Shoxrux Daminov</strong>
              <div class="team-role">Astrodynamics & Systems</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn (Protected)" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub Repository">gh</a>
              </div>
            </div>
            <div class="team-card">
              <div class="team-avatar">RJ</div>
              <strong>Rustamov Jafar</strong>
              <div class="team-role">Data Pipelines & UI</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn (Protected)" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub Repository">gh</a>
              </div>
            </div>
            <div class="team-card">
              <div class="team-avatar">KU</div>
              <strong>Kuchkarov Umar</strong>
              <div class="team-role">Simulation & Optics</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn (Protected)" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub Repository">gh</a>
              </div>
            </div>
            <div class="team-card">
              <div class="team-avatar">SB</div>
              <strong>Sherzodov Bobur</strong>
              <div class="team-role">Backend & Integration</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn (Protected)" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub Repository">gh</a>
              </div>
            </div>
            <div class="team-card team-card-empty">
              <div class="team-avatar none">—</div>
              <strong>None</strong>
              <div class="team-role">Contributor</div>
              <div class="team-links">
                <span class="t-icon linkedin" title="LinkedIn" aria-label="LinkedIn">in</span>
                <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="t-icon github" title="GitHub">gh</a>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3>${localized("Источники данных и атрибуция", "Data Sources & Credits")}</h3>
          <table class="ui-table">
            <tr><td>SPHEREx QR2 & IR Surveys</td><td>NASA/JPL-Caltech/IPAC (IRSA), HiPS CDS Strasbourg</td></tr>
            <tr><td>DSS2 · 2MASS · AllWISE</td><td>STScI / Caltech / UMass / IPAC / NASA</td></tr>
            <tr><td>Gaia DR3 Astrometry</td><td>ESA Gaia Mission / CDS</td></tr>
            <tr><td>Satellite Orbits</td><td>CelesTrak GP (USSPACECOM network), 21,677 objects</td></tr>
            <tr><td>Planets & Ephemeris</td><td>Astronomy Engine (VSOP87, ELP/MPP02), JPL Horizons</td></tr>
          </table>

          <div class="credits-footer">
            <p>Background image by Andrew McCarthy.</p>
            <p>Surface of 3D globe from Solar System Scope.</p>
            <p>Topography of 3D globe / SPHEREx HiPS maps from NASA/IPAC IRSA & CDS.</p>
            <p>Data gathered from NASA SPHEREx mission & Gaia DR3 (ESA).</p>
            <p>Virtual Experience developed with Vite & Three.js.</p>
            <div class="footer-bottom-row">
              <span>© 2026 Solar System Core. All rights reserved.</span>
              <a href="https://github.com/arslonovalisher095-create/SolarSystemCore" target="_blank" rel="noopener" class="footer-gh-link" aria-label="GitHub Repository">
                <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.22 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
                <span>GitHub (6 Repos)</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  document.body.appendChild(el);
  const close = () => el.classList.add('hidden');
  el.querySelector('.ab-x')!.addEventListener('click', close);
  el.addEventListener('click', (ev) => { if (ev.target === el) close(); });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') close(); });
  return { open: () => { el.classList.remove('hidden'); document.getElementById('menu')?.classList.add('hidden'); }, close };
}
