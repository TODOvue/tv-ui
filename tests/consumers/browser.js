import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export const origin = 'https://tv-ui.test';

export async function openPage(browser, root, intercept) {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/hydration|mismatch|failed to resolve component/i.test(message.text())) {
      errors.push(message.text());
    }
  });

  // Serve the real build without a listening port or any external requests.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (await intercept?.(route, url.pathname)) return;
    const file = url.pathname.slice(1);
    const target = route.request().isNavigationRequest()
      ? path.resolve(root, file, 'index.html')
      : path.resolve(root, file);
    if (!target.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(target)) {
      if (route.request().isNavigationRequest() && fs.existsSync(path.join(root, '404.html'))) {
        return route.fulfill({ status: 404, path: path.resolve(root, '404.html') });
      }
      return route.fulfill({ status: 404 });
    }
    return route.fulfill({ path: target });
  });
  return { page, check: () => assert.deepEqual(errors, []) };
}

export async function checkInteraction(page) {
  await page.getByRole('button', { name: 'Increment', exact: true }).click();
  await page.locator('output').getByText('1', { exact: true }).waitFor();
  assert.deepEqual(
    await page.evaluate(() => [
      getComputedStyle(document.body).margin,
      getComputedStyle(document.querySelector('h1')).fontSize,
      getComputedStyle(document.querySelector('button')).display,
    ]),
    ['13px', '27px', 'inline-flex']
  );
}
