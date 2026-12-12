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

test('useAlert creates, removes and clears alerts through the public API', () => {
  const alerts = ui.useAlert();
  try {
    const id = alerts.api().success('Saved', { duration: 0 });
    assert.equal(alerts.alerts.value[0].message, 'Saved');
    assert.equal(alerts.alerts.value[0].type, 'success');
    alerts.removeAlert(id);
    assert.equal(alerts.alerts.value.length, 0);
    alerts.addAlert({ message: 'Other', duration: 0 });
  } finally {
    alerts.clearAll();
  }
  assert.equal(alerts.alerts.value.length, 0);
});

function configure(options) {
  const entries = [];
  const imports = [];
  const nuxt = {
    options: { css: ['app.css'] },
    hook(name, fn) {
      fn(name === 'components:extend' ? entries : imports);
    },
  };
  tvUiModule(options, nuxt);
  tvUiModule(options, nuxt);
  return { entries, imports, css: nuxt.options.css };
}

test('Nuxt registers components, imports and nested styles once', () => {
  const { entries, imports, css } = configure({ components: ['TvCard', 'TvAlert'] });
  assert.deepEqual(
    entries.map((item) => item.pascalName),
    ['TvAlert', 'TvCard']
  );
  assert.deepEqual(
    imports.map((item) => item.name),
    ['useAlert']
  );
  assert.equal(css[0], 'app.css');
  assert.equal(css.length, 5);
  assert.ok(css.some((file) => file.endsWith('/button/component.css')));
  assert.ok(!css.some((file) => file.endsWith('/demo/component.css')));
  assert.equal(new Set(css).size, css.length);
});

test('Nuxt supports manual CSS and composables', () => {
  const { entries, imports, css } = configure({ css: false, composables: false });
  assert.equal(entries.length, Object.keys(ui).filter((key) => /^Tv(?!Ui$)/.test(key)).length);
  assert.deepEqual(css, ['app.css']);
  assert.deepEqual(imports, []);
});

test('direct imports match the plugin in ESM and CommonJS', async () => {
  const require = createRequire(import.meta.url);
  const registry = JSON.parse(readFileSync(new URL('../components.json', import.meta.url)));
  for (const { name, packageName, styles } of registry) {
    const key = packageName.replace('@todovue/tv-', '@todovue/tv-ui/');
    const module = await import(key);
    assert.equal(module[name], ui[name]);
    assert.equal(module.default, ui[name]);
    assert.equal(require(key)[name], ui[name]);
    if (styles) assert.ok(require.resolve(key + '/style.css'));
  }
});

test('the complete stylesheet leaves the host document alone', () => {
  const css = readFileSync(new URL('../dist/tv-ui.css', import.meta.url), 'utf8');
  assert.doesNotMatch(
    css,
    /(?:^|[},\n])(?:body|html|\*|:root|h[1-6]|\.dark-mode|\.light-mode)\s*[{,]/
  );
  assert.doesNotMatch(css, /fonts\.googleapis\.com/);
  assert.doesNotMatch(css, /:deep\(/);
  assert.match(css, /\.tv-btn\{/);
});
