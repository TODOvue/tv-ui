import { fileURLToPath } from 'node:url';
import catalog from './dist/components.js';

const resolve = (file) =>
  fileURLToPath(new URL('./dist/' + file, import.meta.url)).replaceAll('\\', '/');

export default function tvUiModule(options = {}, nuxt) {
  const { components, css = true, composables = true } = options;
  const selected = catalog.filter(
    ({ name }) => components === undefined || (components !== false && components.includes(name))
  );

  nuxt.hook('components:extend', (entries) => {
    for (const { name, dir } of selected) {
      if (entries.some((entry) => entry.pascalName === name)) continue;
      entries.push({
        pascalName: name,
        kebabName: 'tv-' + dir,
        export: name,
        filePath: resolve(dir + '/index.js'),
        chunkName: 'components/tv-' + dir,
        mode: 'all',
      });
    }
  });

  if (composables) {
    nuxt.hook('imports:extend', (imports) => {
      for (const { dir, composables: names } of selected) {
        for (const name of names) {
          if (!imports.some((item) => (item.as ?? item.name) === name)) {
            imports.push({ name, from: resolve(dir + '/index.js') });
          }
        }
      }
    });
  }

  if (!css || nuxt.options.css.includes('@todovue/tv-ui/style.css')) return;
  const sheets = new Set(selected.flatMap((item) => item.sheets));
  for (const { dir } of catalog) {
    if (!sheets.has(dir)) continue;
    const file = resolve(dir + '/component.css');
    if (!nuxt.options.css.includes(file)) nuxt.options.css.push(file);
  }
}
