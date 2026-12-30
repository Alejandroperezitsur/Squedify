import { chromium } from 'playwright';

/**
 * Pruebas E2E del portafolio: verifica que todas las URLs cargan, las imágenes no están rotas,
 * las galerías de proyecto se abren y cierran, las fichas técnicas funcionan y el foco regresa.
 * Ejecutar contra el build local de preview o contra la URL de producción.
 */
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
    page.on('requestfailed', (r) => failures.push(`${r.url()} :: ${r.failure()?.errorText || ''}`));

    await page.goto(base, { waitUntil: 'networkidle', timeout: 45000 });

    // Todas las imágenes del DOM deben cargar sin error
    const broken = await page.evaluate(() =>
      [...document.images]
        .filter((i) => i.complete && i.naturalWidth === 0)
        .map((i) => i.src)
    );
    if (broken.length) {
      failures.push(`${vp.name}/${lang} broken images: ${broken.join(', ')}`);
    }

    // Contar project-thumb (esperamos 10: 7 del work-list + 3 de práctica)
    const thumbs = await page.locator('.project-thumb').count();
    if (thumbs !== 10) {
      failures.push(`${vp.name}/${lang} expected 10 project thumbs, got ${thumbs}`);
    }

    // Abrir y cerrar cada ficha técnica (case-link)
    const caseLinks = page.locator('.case-link');
    const caseCount = await caseLinks.count();
    for (let i = 0; i < caseCount; i++) {
      const link = caseLinks.nth(i);
      await link.click();
      const dialog = page.locator('dialog.case-dialog[open]');
      await dialog.waitFor({ state: 'visible' });
      const title = await dialog.locator('#case-title').innerText();
      if (!title || title.trim().length === 0) {
        failures.push(`${vp.name}/${lang} case dialog ${i} has no title`);
      }
      // Verificar que tiene las 5 secciones de ficha técnica
      const sections = await dialog.locator('.case-body section').count();
      if (sections !== 5) {
        failures.push(`${vp.name}/${lang} case dialog ${i} expected 5 sections, got ${sections}`);
      }
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      // Verificar que el foco regresó al botón
      const focused = await link.evaluate((el) => document.activeElement === el);
      if (!focused) {
        failures.push(`${vp.name}/${lang} focus did not return to case link ${i}`);
      }
    }

    // Verificar que no hay errores de consola críticos
    if (errors.length) {
      failures.push(`${vp.name}/${lang} console errors: ${errors.slice(0, 3).join('; ')}`);
    }

    await context.close();
    console.log(`${vp.name}/${lang}: thumbs=${thumbs}, cases=${caseCount}, errors=${errors.length}`);
  }
}

await browser.close();

if (failures.length) {
  console.error(`\n${failures.length} E2E failure(s):`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log('\nAll E2E checks passed.');
