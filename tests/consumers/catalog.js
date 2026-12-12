import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openPage, origin } from './browser.js';

async function navigate(page, slug) {
  await page.evaluate((slug) => {
    history.pushState({}, '', '/' + slug);
    window.dispatchEvent(new window.PopStateEvent('popstate'));
  }, slug);
}

async function expectDemo(page, name) {
  await page.locator('.tv-demo-footer-brand-text').filter({ hasText: name }).first().waitFor();
}

export async function catalogTest(browser, root, catalog, version) {
  for (const { slug } of catalog) {
    assert.ok(fs.existsSync(path.join(root, slug, 'index.html')), slug);
  }
  const { page, check } = await openPage(browser, root);
  await page.goto(origin);
  await page.locator('.container-cards .tv-card').first().waitFor();
  assert.equal(await page.locator('.tv-footer__version').textContent(), 'v' + version);
  assert.equal(await page.locator('.container-cards .tv-card').count(), catalog.length);
  await page.getByRole('button', { name: 'Feedback', exact: true }).click();
  assert.equal(
    await page.locator('.entry').count(),
    catalog.filter((item) => item.category === 'Feedback').length
  );
  await page.getByRole('button', { name: /^All/ }).click();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy install command' }).click();
  await page.getByText('Copied', { exact: true }).waitFor();
  assert.equal(
    await page.evaluate(() => window.navigator.clipboard.readText()),
    'pnpm add @todovue/tv-ui'
  );
  await page.getByRole('button', { name: 'Search components' }).press('Enter');
  const input = page.locator('.tv-search-input');
  await input.fill('absent-example');
  await page.locator('.tv-search-no-results').waitFor();
  await input.press('Enter');
  assert.equal(new URL(page.url()).pathname, '/');
  await page.keyboard.press('Control+k');
  await input.fill('TvButton');
  await input.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/button');
  await expectDemo(page, 'TvButton');
  await page.getByRole('button', { name: 'Code', exact: true }).click();
  await page.getByRole('button', { name: 'Copy Code', exact: true }).click();
  await page.waitForFunction(async () =>
    (await window.navigator.clipboard.readText()).includes('TvButton')
  );
  await page.getByRole('button', { name: 'Documentation', exact: true }).click();
  await page.locator('.markdown-body').filter({ hasText: 'TvButton' }).first().waitFor();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.waitForURL(origin + '/');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('combobox').selectOption('Actions');
  await page.getByRole('article', { name: 'TvButton' }).getByText('View demo').click();
  await expectDemo(page, 'TvButton');
  assert.equal((await page.reload()).status(), 200);
  await expectDemo(page, 'TvButton');
  assert.equal((await page.goto(origin + '/button/')).status(), 200);
  await expectDemo(page, 'TvButton');
  assert.equal((await page.goto(origin + '/constructor')).status(), 404);
  await page.getByRole('alert').filter({ hasText: 'does not exist' }).waitFor();
  await page.getByRole('link', { name: 'Back to components' }).click();
  await page.locator('.container-cards .tv-card').first().waitFor();
  assert.ok(await page.locator('.tv-search-icon').first().isVisible());

  for (const { name, slug } of catalog) {
    await navigate(page, slug);
    await expectDemo(page, name);
  }
  check();
  await page.close();

  // Stall a real import until the next route is fully visible.
  let resume;
  const release = new Promise((resolve) => {
    resume = resolve;
  });
  let delayed = false;
  const race = await openPage(browser, root, async (route, file) => {
    if (delayed || !file.includes('/Demo-')) return false;
    delayed = true;
    await release;
    return false;
  });
  await race.page.goto(origin);
  const request = race.page.waitForRequest((item) => item.url().includes('/Demo-'));
  await navigate(race.page, 'button');
  const pending = await request;
  await navigate(race.page, 'card');
  try {
    await expectDemo(race.page, 'TvCard');
  } finally {
    resume();
  }
  await (await pending.response()).finished();
  await race.page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(resolve)));
  await expectDemo(race.page, 'TvCard');
  race.check();
  await race.page.close();

  let failed = false;
  const retry = await openPage(browser, root, async (route, file) => {
    if (failed || !file.includes('/Demo-')) return false;
    failed = true;
    await route.abort();
    return true;
  });
  await retry.page.goto(origin + '/button');
  await retry.page.getByRole('alert').filter({ hasText: 'Could not load' }).waitFor();
  await retry.page.getByRole('button', { name: 'Try again' }).click();
  await expectDemo(retry.page, 'TvButton');
  retry.check();
  await retry.page.close();
  console.log('Catalog OK:', catalog.length, 'demos, search, mobile, reload, race and retry');
}
