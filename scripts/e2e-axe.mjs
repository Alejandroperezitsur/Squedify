import { chromium } from 'playwright';
import fs from 'node:fs';

/**
 * Auditoría de accesibilidad con axe-core (WCAG 2.1 A/AA) contra el build local de preview.
 * Requiere que el servidor de preview esté corriendo en PORTFOLIO_URL o localhost:4173.
 */
const axeSource = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const base = process.env.PORTFOLIO_URL || 'http://localhost:4173/';
const viewports = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];
const locales = ['es', 'en'];

const browser = await chromium.launch();
let failures = 0;

for (const vp of viewports) {
  for (const lang of locales) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      locale: lang === 'es' ? 'es-MX' : 'en-US',
    });
    await context.addInitScript((l) => localStorage.setItem('i18nextLng', l), lang === 'es' ? 'es' : 'en');
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

    await page.goto(base, { waitUntil: 'networkidle', timeout: 45000 });
    await page.evaluate(axeSource);

    const result = await page.evaluate(async () =>
      await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
    );

    const violations = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    if (violations.length) {
      failures++;
      console.log(`\n${vp.name}/${lang} - ${violations.length} axe violation(s):`);
      for (const v of violations) {
        console.log(`  - ${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
        for (const n of v.nodes.slice(0, 3)) {
          console.log(`      ${n.target.join(', ')} :: ${(n.failureSummary || '').split('\n')[0]}`);
        }
      }
    } else {
      console.log(`${vp.name}/${lang}: axe clean (0 violations)`);
    }

    if (errors.length) {
      failures++;
      failures.push(`${vp.name}/${lang} console errors: ${errors.slice(0, 3).join('; ')}`);
    }

    await context.close();
  }
}

await browser.close();

if (failures) {
  console.error(`\n${failures} axe/accessibility failure(s).`);
  process.exit(1);
}
console.log('\nAll accessibility checks passed.');
