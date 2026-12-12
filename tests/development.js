import { createServer } from 'vite';

// Exercise the dev dependency optimizer separately from Rollup's production build.
export async function developmentTest(browser, project, catalog) {
  const server = await createServer({
    root: project,
    server: { host: '127.0.0.1', port: 0, open: false },
    optimizeDeps: { force: true },
  });
  try {
    await server.listen();
    const page = await browser.newPage();
    try {
      const origin = server.resolvedUrls.local[0];
      await page.route('**/*', (route) =>
        route.request().url().startsWith(origin) ? route.continue() : route.abort()
      );
      await checkDevelopmentDemos(page, origin, catalog);
    } finally {
      await page.close();
    }
  } finally {
    await server.close();
  }
}

export async function checkDevelopmentDemos(page, origin, catalog) {
  const demos = catalog.filter((item) => item.demo);
  await page.goto(new URL('alert', origin).href);
  for (const { name, slug } of demos) {
    await page.evaluate((slug) => {
      history.pushState({}, '', '/' + slug);
      window.dispatchEvent(new window.PopStateEvent('popstate'));
    }, slug);
    await page
      .locator('.tv-demo-footer-brand-text')
      .filter({ hasText: name })
      .first()
      .waitFor({ timeout: 20000 });
  }
  console.log('Vite development server OK:', demos.length, 'demos');
}
