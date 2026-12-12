import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import semver from 'semver';
import * as prettier from 'prettier';
import { documentation } from './copy-assets.js';

export const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const formatOptions = readJSON(new URL('../.prettierrc.json', import.meta.url));

export function formatSource(filepath, source) {
  return prettier.format(source, { ...formatOptions, filepath });
}
export const packagePattern = /^@todovue\/tv-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const header = '// Generated from components.json by components:sync.\n';

export function validateCatalog(catalog) {
  if (!Array.isArray(catalog) || !catalog.length) throw new Error('Empty component registry');
  const seen = new Set(['TvUi']);
  for (const item of catalog) {
    const { packageName, name, slug, composables = [] } = item;
    if (
      typeof slug !== 'string' ||
      !packagePattern.test(packageName) ||
      !/^Tv[A-Z]\w*$/.test(name) ||
      !/^[a-z][a-z0-9-]*$/.test(slug) ||
      slug === 'constructor' ||
      !Array.isArray(composables) ||
      composables.some((key) => !/^use[A-Z]\w*$/.test(key))
    ) {
      throw new Error(`Invalid component identifier: ${name} / ${packageName} / ${slug}`);
    }
    for (const key of [name, packageName, slug, ...composables]) {
      if (seen.has(key)) throw new Error(`Duplicate component identifier: ${key}`);
      seen.add(key);
    }
    for (const key of ['description', 'image', 'source']) {
      if (typeof item[key] !== 'string' || !item[key].trim())
        throw new Error(`${name}: missing ${key}`);
    }
    if (
      !item.source.startsWith('https://') ||
      typeof item.demo !== 'boolean' ||
      typeof item.styles !== 'boolean'
    )
      throw new Error(`Invalid metadata for ${name}`);
  }
}

export function installed(root, packageName) {
  const file = path.join(root, 'node_modules', packageName, 'package.json');
  if (!fs.existsSync(file)) throw new Error(`Install ${packageName} first`);
  const pkg = readJSON(file);
  if (pkg.name !== packageName) throw new Error(`Unexpected package in ${file}`);
  return pkg;
}

function entry(catalog) {
  const imports = catalog.map(
    ({ name, packageName, composables = [] }) =>
      `import { ${[name, ...composables].join(', ')} } from '${packageName}';`
  );
  const names = catalog.map(({ name }) => name);
  const exports = [...names, ...catalog.flatMap((item) => item.composables ?? [])];
  return (
    header +
    `import type { Plugin } from 'vue';
${imports.join('\n')}

const components = {
  ${names.join(',\n  ')},
};

export {
  ${exports.join(',\n  ')},
};

export const TvUi: Plugin = {
  install(app) {
    for (const [name, component] of Object.entries(components)) {
      app.component(name, component);
    }
  },
};

export default TvUi;

declare module 'vue' {
  export interface GlobalComponents {
${names.map((name) => '    ' + name + ': typeof ' + name + ';').join('\n')}
  }
}
`
  );
}

function demos(catalog) {
  const active = catalog.filter((item) => item.demo);
  const cards = active.map(
    ({ slug, name, packageName, category, image, description, source, version }) => ({
      id: 'tv-' + slug,
      title: name,
      link: slug,
      folder: packageName.split('/')[1],
      category: category ?? 'Other',
      image,
      description,
      source,
      version,
    })
  );
  const loaders = active.map(
    ({ slug, packageName }) => `  '${slug}': () => import('${packageName}/demo'),`
  );
  return (
    header +
    `export const components = ${JSON.stringify(cards, null, 2)};

export const componentRegistry = {
${loaders.join('\n')}
};
`
  );
}

export async function sync(root, { check = false, library = false } = {}) {
  const catalog = readJSON(path.join(root, 'components.json'));
  validateCatalog(catalog);
  const pkg = readJSON(path.join(root, 'package.json'));
  const require = createRequire(path.join(root, 'package.json'));
  for (const key of Object.keys(pkg.dependencies)) {
    if (packagePattern.test(key) && !catalog.some((item) => item.packageName === key)) {
      throw new Error(`Missing registry entry for ${key}`);
    }
  }
  for (const item of catalog) {
    const { packageName, name, styles, demo, composables = [] } = item;
    if (!pkg.dependencies[packageName]) throw new Error(`Missing dependency: ${packageName}`);
    const meta = installed(root, packageName);
    const range = pkg.dependencies[packageName];
    if (semver.validRange(range) && !semver.satisfies(meta.version, range)) {
      throw new Error(
        `${packageName}: installed ${meta.version}, expected ${range}. Run pnpm install.`
      );
    }
    item.version = meta.version;
    for (const [key, enabled] of [
      ['./style.css', styles],
      ['./demo', demo],
    ]) {
      if (!enabled) continue;
      const target = meta.exports?.[key];
      const file = typeof target === 'string' ? target : (target?.import ?? target?.default);
      if (!file || !fs.existsSync(path.join(root, 'node_modules', packageName, file))) {
        throw new Error(`Missing ${key} export for ${packageName}`);
      }
    }
    if (check) {
      const target = meta.exports?.['.']?.import ?? meta.module;
      const url = target
        ? pathToFileURL(path.join(root, 'node_modules', packageName, target))
        : pathToFileURL(require.resolve(packageName));
      const module = await import(url.href);
      for (const key of [name, ...composables]) {
        if (!module[key]) throw new Error(`Missing export ${key} in ${packageName}`);
      }
    }
  }

  const styles = catalog
    .filter((item) => item.styles)
    .map((item) => item.packageName + '/style.css');
  const outputs = new Map([
    ['src/entry.ts', entry(catalog)],
    ['src/_component-styles.scss', header + styles.map((s) => `@import "${s}";`).join('\n') + '\n'],
  ]);
  if (pkg.name === '@todovue/tv-ui') {
    const css = (file) => ({ types: './dist/css.d.ts', default: file });
    const exports = {
      '.': { types: './' + pkg.types, import: './' + pkg.module, require: './' + pkg.main },
      './style.css': css('./dist/tv-ui.css'),
      './nuxt': { types: './dist/nuxt.d.ts', default: './nuxt.js' },
    };
    for (const { packageName, styles } of catalog) {
      const key = './' + subpath(packageName);
      const dir = './dist/' + subpath(packageName);
      exports[key] = {
        types: dir + '/index.d.ts',
        import: dir + '/index.js',
        require: dir + '/index.cjs',
      };
      if (styles) exports[key + '/style.css'] = css(dir + '/style.css');
    }
    if (JSON.stringify(exports) !== JSON.stringify(pkg.exports)) {
      outputs.set('package.json', JSON.stringify({ ...pkg, exports }, null, 2) + '\n');
    }
  }
  if (!library) outputs.set('src/generated-catalog.js', demos(catalog));
  const stale = library ? [] : documentation(root, catalog, outputs);
  const changes = [...stale];
  for (const [file, source] of outputs) {
    const data = file.startsWith('src/') ? await formatSource(file, source) : source;
    const target = path.join(root, file);
    if (
      fs.existsSync(target) &&
      fs.readFileSync(target, 'utf8').replaceAll('\r\n', '\n') === data
    ) {
      continue;
    }
    changes.push(file);
    if (!check) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data);
    }
  }
  if (check && changes.length) throw new Error('Run components:sync for ' + changes.join(', '));
  for (const file of stale) fs.unlinkSync(path.join(root, file));
  return { count: catalog.length, changes };
}

export function subpath(packageName) {
  return packageName.slice('@todovue/tv-'.length);
}
