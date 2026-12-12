import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createApp } from 'vue';
import * as ui from '@todovue/tv-ui';
import tvUiModule from '@todovue/tv-ui/nuxt';

test('the plugin registers all public components by export name', () => {
  const app = createApp({});
  app.use(ui.default);
  const names = Object.keys(ui).filter((name) => name.startsWith('Tv') && name !== 'TvUi');
  const registry = JSON.parse(readFileSync(new URL('../components.json', import.meta.url)));
  assert.deepEqual(names.sort(), registry.map(({ name }) => name).sort());
  for (const name of names) {
    assert.ok(ui[name], name);
    assert.equal(app.component(name), ui[name], name);
  }
  assert.equal(ui.default, ui.TvUi);
  assert.equal(typeof ui.useAlert, 'function');
});

test('Node require exposes the same components as import', () => {
  const require = createRequire(import.meta.url);
  const cjs = require('@todovue/tv-ui');
  assert.equal(cjs.TvButton, ui.TvButton);
  assert.equal(cjs.default, ui.default);
});

test('Nuxt setup preserves existing styles and avoids duplicates', () => {
  const nuxt = { options: { css: ['app.css'] } };
  tvUiModule({}, nuxt);
  tvUiModule({}, nuxt);
  const styles = nuxt.options.css;
  assert.equal(styles[0], 'app.css');
  assert.ok(styles.includes('@todovue/tv-button/style.css'));
  assert.equal(new Set(styles).size, styles.length);
});
