import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'vite';
import { checkInteraction, openPage, origin } from './browser.js';

export async function vueTest(browser, catalog) {
  const require = createRequire(import.meta.url);
  const ui = await import('@todovue/tv-ui');
  for (const { name, packageName, styles } of catalog) {
    const key = packageName.replace('tv-', 'tv-ui/');
    assert.ok(ui[name], name);
    assert.equal(require(key)[name], ui[name]);
    assert.equal((await import(key)).default, ui[name]);
    if (styles) require.resolve(key + '/style.css');
  }
  const sizes = {};
  for (const mode of ['button', 'pair', 'plugin']) {
    const single = mode === 'button';
    const global = mode === 'plugin';
    const imports = {
      button: "import { TvButton } from '@todovue/tv-ui/button';",
      pair: "import { TvButton, TvCard } from '@todovue/tv-ui';",
      plugin: "import TvUi from '@todovue/tv-ui';",
    };
    fs.writeFileSync(
      'index.html',
      `<!doctype html>
      <style>body{margin:13px} h1{font-size:27px}</style>
      <h1>Consumer</h1><div id="app"></div><script type="module" src="/main.js"></script>`
    );
    fs.writeFileSync(
      'main.js',
      `${imports[mode]}
      import '@todovue/tv-ui/${single ? 'button/' : global ? '' : 'card/'}style.css';
      import { createApp, h, ref, resolveComponent } from 'vue';
      const app = createApp({
        setup() {
          const count = ref(0);
          return () => h('section', [
            h(${global ? "resolveComponent('TvButton')" : 'TvButton'}, {
              buttonText: 'Increment', onClickButton: () => count.value++
            }),
            h('output', String(count.value)),
            ${
              single
                ? ''
                : `h(${global ? "resolveComponent('TvCard')" : 'TvCard'}, {
              configCard: { title: 'Card' }
            })`
            }
          ]);
        }
      });
      ${global ? 'app.use(TvUi);' : ''}
      app.mount('#app');`
    );
    const outDir = 'dist-' + mode;
    const { output } = await build({
      configFile: false,
      logLevel: 'error',
      define: {
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
      },
      build: { outDir },
    });
    sizes[mode] = output
      .filter((file) => file.fileName.endsWith('.css'))
      .reduce((size, file) => size + Buffer.byteLength(file.source), 0);
    if (!global) {
      const modules = output.flatMap((file) => Object.keys(file.modules ?? {}));
      assert.ok(!modules.some((id) => id.includes('/tv-demo/')), 'Unexpected demo in bundle');
      if (single) assert.ok(!modules.some((id) => id.includes('/tv-card/')));
    }

    const { page, check } = await openPage(browser, outDir);
    await page.goto(origin);
    await checkInteraction(page);
    assert.equal(await page.locator('.tv-card').count(), single ? 0 : 1);
    check();
    await page.close();
  }
  assert.ok(sizes.button > 0 && sizes.button < sizes.pair && sizes.pair < sizes.plugin);
  console.log('Vue CSS bytes', sizes);
}
