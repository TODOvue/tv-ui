import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { candidates, run } from '../scripts/components.js';
import { readJSON, sync, validateCatalog } from '../scripts/registry.js';
import { components, componentRegistry, resolvePath } from '../src/registry.js';

const catalog = readJSON('components.json');

test('every demo retains its public slug and both TV-Demo URLs', () => {
  const active = catalog.filter((item) => item.demo);
  assert.deepEqual(
    Object.keys(componentRegistry),
    active.map((item) => item.slug)
  );
  for (const { name, slug, packageName } of active) {
    const folder = packageName.split('/')[1];
    const card = components.find((item) => item.title === name);
    assert.equal(card.link, slug);
    assert.equal(card.version, readJSON(`node_modules/${packageName}/package.json`).version);
    for (const type of ['readme', 'changelog']) {
      const url = resolvePath(name, type);
      assert.equal(url, `/demos/${folder}/${type.toUpperCase()}.md`);
      assert.ok(fs.existsSync('public' + url));
    }
  }
  assert.equal(resolvePath('Other', 'readme', 'fallback'), 'fallback');
});

test('duplicates identify the conflicting name, slug or package', () => {
  for (const key of ['name', 'slug', 'packageName']) {
    const duplicate = { ...catalog[1], [key]: catalog[0][key] };
    assert.throws(() => validateCatalog([catalog[0], duplicate]), {
      message: 'Duplicate component identifier: ' + duplicate[key],
    });
  }
});

test('compatible updates ignore majors, prereleases and deprecated versions', () => {
  const metadata = {
    'dist-tags': { latest: '2.0.0' },
    versions: { '1.3.0': {}, '1.4.0': { deprecated: 'old' }, '1.5.0-beta.1': {}, '2.0.0': {} },
  };
  assert.equal(candidates(metadata, '1.2.0').target, '1.3.0');
  assert.equal(candidates(metadata, '1.6.0').target, '1.6.0');
});

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-ui-registry-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name, data) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  };
  const pkg = { version: '1.0.0', dependencies: {} };
  const install = (_, specs) => {
    for (const spec of specs) {
      const index = spec.lastIndexOf('@');
      const name = spec.slice(0, index);
      const version = spec.slice(index + 1);
      const folder = 'node_modules/' + name + '/';
      pkg.dependencies[name] = version;
      write(folder + 'package.json', {
        name,
        version,
        type: 'module',
        exports: { '.': { import: './index.js' }, './demo': './demo.vue' },
      });
      write(folder + 'index.js', 'export const TvInput = {}; export const TvCard = {};');
      write(folder + 'demo.vue', '<template><div /></template>');
      write(folder + 'README.md', version);
      write(folder + 'CHANGELOG.md', version);
    }
    write('package.json', pkg);
  };
  install(root, ['@todovue/tv-card@1.0.0']);
  write('components.json', [{ ...catalog.find((item) => item.name === 'TvCard'), styles: false }]);
  return { root, install, write };
}

test('add, update, repeat sync, validate drift and safely retire generated docs', async (t) => {
  const { root, install, write } = fixture(t);
  const lookup = async () => ({
    'dist-tags': { latest: '1.1.0' },
    versions: { '1.1.0': {} },
  });
  await run(root, ['add', 'tv-input', '--image', '/input.png'], { lookup, install });
  assert.match(fs.readFileSync(path.join(root, 'src/entry.ts'), 'utf8'), /TvInput/);
  await run(root, ['update', '--all'], { lookup, install });
  const docs = 'public/demos/tv-card/';
  assert.equal(fs.readFileSync(path.join(root, docs, 'README.md'), 'utf8'), '1.1.0');
  assert.deepEqual((await sync(root)).changes, []);
  assert.deepEqual((await sync(root)).changes, []);
  write('src/entry.ts', 'stale');
  await assert.rejects(sync(root, { check: true }), /entry.ts/);
  write(docs + 'CHANGELOG.md', 'manual');
  write(docs + 'other.txt', 'manual');
  const items = readJSON(path.join(root, 'components.json'));
  items[0].demo = false;
  write('components.json', items);
  await sync(root);
  assert.ok(!fs.existsSync(path.join(root, docs, 'README.md')));
  assert.ok(fs.existsSync(path.join(root, docs, 'CHANGELOG.md')));
  assert.ok(fs.existsSync(path.join(root, docs, 'other.txt')));
  fs.unlinkSync(path.join(root, 'node_modules/@todovue/tv-input/README.md'));
  await assert.rejects(sync(root), /tv-input\/README.md/);
});
