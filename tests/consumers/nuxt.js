import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build, loadNuxt } from 'nuxt';
import { checkInteraction, openPage, origin } from './browser.js';

export async function nuxtTest(browser) {
  const module = '@todovue/tv-ui/nuxt';
  for (const selective of [true, false]) {
    const cwd = fs.mkdtempSync(selective ? 'selective-' : 'full-');
    fs.mkdirSync(cwd + '/app');
    fs.copyFileSync('App.vue', cwd + '/app/app.vue');
    const nuxt = await loadNuxt({
      cwd,
      dev: false,
      overrides: {
        modules: [selective ? [module, { components: ['TvButton', 'TvCard', 'TvAlert'] }] : module],
        compatibilityDate: '2025-01-01',
        telemetry: false,
        devtools: { enabled: false },
        nitro: { preset: 'static', prerender: { routes: ['/'], failOnError: true } },
      },
    });
    try {
      await build(nuxt);
    } finally {
      await nuxt.close();
    }
    const root = cwd + '/.output/public';
    const html = fs.readFileSync(root + '/index.html', 'utf8');
    assert.match(html, /<button[^>]*>[\s\S]*?Increment[\s\S]*?<\/button>/);
    assert.match(html, /Example card/);
    const { page, check } = await openPage(browser, root);
    await page.goto(origin, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#alerts').textContent(), '0');
    await checkInteraction(page);
    check();
    await page.close();
    console.log('Nuxt SSR and hydration OK:', selective ? 'selective' : 'all');
  }
}
