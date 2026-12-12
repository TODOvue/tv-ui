import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import semver from 'semver';
import {
  formatSource,
  installed,
  packagePattern,
  readJSON,
  sync,
  validateCatalog,
} from './registry.js';

async function lookup(name) {
  try {
    const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(name), {
      signal: AbortSignal.timeout(15000),
      headers: { Accept: 'application/vnd.npm.install-v1+json' },
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return await response.json();
  } catch (error) {
    throw new Error(`${name}: ${error.cause?.message ?? error.message}`, { cause: error });
  }
}

function install(root, packages) {
  const cli = process.env.npm_execpath;
  if (!cli || !/pnpm/i.test(path.basename(cli))) {
    throw new Error('Run this command via pnpm run components:add or components:update');
  }
  const args = ['add', '--save-exact', ...packages];
  const native = /\.exe$/i.test(cli) || !path.extname(cli);
  const result = spawnSync(native ? cli : process.execPath, native ? args : [cli, ...args], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('pnpm add failed');
}

export function candidates(metadata, current) {
  const latest = semver.valid(metadata['dist-tags']?.latest);
  if (!latest) throw new Error('Missing latest version');
  const compatible = Object.keys(metadata.versions).filter(
    (version) =>
      semver.valid(version) && !metadata.versions[version].deprecated && semver.lte(version, latest)
  );
  const target = semver.maxSatisfying(compatible, '^' + current);
  return { latest, target: target && semver.gt(target, current) ? target : current };
}

export async function run(root, [command, ...args], services = {}) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      all: { type: 'boolean' },
      library: { type: 'boolean' },
      image: { type: 'string' },
      slug: { type: 'string' },
      name: { type: 'string' },
      description: { type: 'string' },
      category: { type: 'string' },
    },
  });
  if (command === 'sync' || command === 'validate') {
    const result = await sync(root, { check: command === 'validate', library: values.library });
    console.log(`${result.count} components, ${result.changes.length} changes`);
    return;
  }
  const registry = path.join(root, 'components.json');
  const catalog = readJSON(registry);
  validateCatalog(catalog);
  const input = positionals[0];
  const key = input?.startsWith('@') ? input : '@todovue/' + input;
  const bulk = values.all || (command === 'check' && !input);
  if (
    !['check', 'add', 'update'].includes(command) ||
    positionals.length > 1 ||
    (bulk && (input || command === 'add')) ||
    (!bulk && !packagePattern.test(key))
  ) {
    throw new Error('Expected check [tv-name], add tv-name --image URL, or update tv-name|--all');
  }

  const get = services.lookup ?? lookup;
  const add = services.install ?? install;
  const list = bulk ? catalog : catalog.filter((item) => item.packageName === key);
  const packages = [];
  if (command === 'add') {
    if (list.length) throw new Error(`Already registered: ${key}`);
    if (!values.image) throw new Error('Specify --image URL for the catalog card');
    const metadata = await get(key);
    const version = semver.valid(metadata['dist-tags']?.latest);
    const release = metadata.versions[version];
    if (!version || !release || release.deprecated) throw new Error(`Invalid release: ${key}`);
    const folder = key.split('/')[1];
    const item = {
      name:
        values.name ??
        folder
          .split('-')
          .map((part) => part[0].toUpperCase() + part.slice(1))
          .join(''),
      packageName: key,
      slug: values.slug ?? folder.slice(3).replaceAll('-', ''),
      description: values.description ?? release.description ?? metadata.description ?? folder,
      image: values.image,
      category: values.category?.trim() || 'Other',
      source: 'https://github.com/TODOvue/' + folder,
      styles: false,
      demo: true,
    };
    catalog.push(item);
    validateCatalog(catalog);
    packages.push(key + '@' + version);
  } else {
    if (!list.length) throw new Error(`Not registered: ${key}`);
    const rows = await Promise.all(
      list.map(async ({ packageName }) => {
        const current = installed(root, packageName).version;
        const { target, latest } = candidates(await get(packageName), current);
        return { packageName, current, target, latest };
      })
    );
    console.table(rows);
    if (command === 'check') return rows;
    for (const { packageName, current, target } of rows) {
      if (current !== target) packages.push(packageName + '@' + target);
    }
  }
  if (!packages.length) return;

  await add(root, packages);
  if (command === 'add') {
    const item = catalog.at(-1);
    const meta = installed(root, key);
    item.styles = Boolean(meta.exports?.['./style.css']);
    item.demo = Boolean(meta.exports?.['./demo']);
    item.description = values.description ?? meta.description ?? item.description;
    fs.writeFileSync(registry, await formatSource(registry, JSON.stringify(catalog)));
  }
  await sync(root);
  await sync(root, { check: true });
  console.log('Synchronized ' + packages.join(', '));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.cwd(), process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
