import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const manifest = 'scripts/generated-docs.json';
const hash = (data) => createHash('sha256').update(data.replaceAll('\r\n', '\n')).digest('hex');

export function documentation(root, catalog, outputs) {
  const previous = path.join(root, manifest);
  const tracked = fs.existsSync(previous) ? JSON.parse(fs.readFileSync(previous)) : {};
  const current = {};
  const stale = [];

  for (const { packageName, demo } of catalog) {
    if (!demo) continue;
    const folder = packageName.split('/')[1];
    for (const file of ['README.md', 'CHANGELOG.md']) {
      const source = path.join(root, 'node_modules', packageName, file);
      if (!fs.existsSync(source)) throw new Error(`Missing ${packageName}/${file}`);
      const target = `public/demos/${folder}/${file}`;
      const data = fs.readFileSync(source, 'utf8').replaceAll('\r\n', '\n');
      outputs.set(target, data);
      current[target] = hash(data);
    }
  }

  for (const [file, digest] of Object.entries(tracked)) {
    if (Object.hasOwn(current, file)) continue;
    if (!/^public\/demos\/tv-[a-z0-9-]+\/(README|CHANGELOG)\.md$/.test(file)) {
      throw new Error(`Invalid documentation path: ${file}`);
    }
    const target = path.join(root, file);
    if (fs.existsSync(target) && hash(fs.readFileSync(target, 'utf8')) === digest) stale.push(file);
  }
  outputs.set(manifest, JSON.stringify(current, null, 2) + '\n');
  return stale;
}
