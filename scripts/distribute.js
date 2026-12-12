import fs from 'node:fs';
import postcss from 'postcss';
import { installed, readJSON, subpath } from './registry.js';

const catalog = readJSON('components.json');
const write = (file, data) => fs.writeFileSync('dist/' + file, data.trim() + '\n');
const packages = new Map(catalog.map((item) => [item.packageName, item]));
const sheets = new Map();
const manifest = [];

// Keep site-wide resets and hosted font imports confined to the demo application.
function stylesheet(item, meta) {
  const target = meta.exports['./style.css'];
  const file = typeof target === 'string' ? target : (target.import ?? target.default);
  const css = postcss.parse(fs.readFileSync(`node_modules/${item.packageName}/${file}`, 'utf8'));
  css.walkAtRules(/^(charset|import)$/, (rule) => rule.remove());
  css.walkRules((rule) => {
    if (rule.parent.name?.endsWith('keyframes')) return;
    const selectors = [];
    for (const selector of rule.selectors) {
      if (/^(\*|body|html|h[1-6]|\.(light|dark)-mode body)$/.test(selector)) continue;
      if (item.name === 'TvMenu' && selector === ':deep(.tv-search)') {
        selectors.push('.tv-menu-container .tv-search');
      } else if (item.name === 'TvModal' && selector.includes(':deep(button)')) {
        selectors.push(selector.replace(':deep(button)', 'button'));
      } else if (item.name === 'TvPagination' && [':root', '.light-mode'].includes(selector)) {
        selectors.push(selector === ':root' ? '.tv-pagination' : '.light-mode .tv-pagination');
      } else if (item.name === 'TvDemo' && !selector.includes('.tv-')) {
        if (/^\.(dark|light)-mode$/.test(selector)) selectors.push('.tv-demo-body' + selector);
        else selectors.push(':where(.tv-demo-body) ' + selector);
      } else {
        selectors.push(selector);
      }
    }
    if (selectors.length) rule.selectors = selectors;
    else rule.remove();
  });
  return css.toString();
}

// Some upstream packages only ship declarations that refer to missing .vue files.
// Use the public Vue runtime prop definitions to keep consumer types self-contained.
const constructors = new Map([
  [String, 'string'],
  [Boolean, 'boolean'],
  [Number, 'number'],
  [Date, 'Date'],
  [Array, 'unknown[]'],
  [Object, 'object'],
  [Function, 'Function'],
  [Symbol, 'symbol'],
]);

function declaration(item, component) {
  const props = Object.entries(component.props ?? {}).map(([key, prop]) => {
    const types = [prop?.type ?? prop].flat().map((type) => constructors.get(type) ?? 'unknown');
    return `  ${JSON.stringify(key)}${prop?.required ? '' : '?'}: ${types.join(' | ')};`;
  });
  const events = Array.isArray(component.emits)
    ? component.emits
    : Object.keys(component.emits ?? {});
  const composables = (item.composables ?? []).map((key) =>
    fs.readFileSync(`scripts/types/${key}.d.ts`, 'utf8')
  );
  return `import type { DefineComponent, Plugin } from 'vue';
export declare const ${item.name}: DefineComponent<{
${props.join('\n')}
}, {}, {}, {}, {}, {}, {}, ${JSON.stringify(events)}> & Plugin;
export default ${item.name};
${composables.join('\n')}`;
}

let declarations = fs.readFileSync('dist/tv-ui.d.ts', 'utf8');
for (const item of catalog) {
  const { name, packageName, styles, composables = [] } = item;
  const dir = subpath(packageName);
  const meta = installed(process.cwd(), packageName);
  const component = (await import(packageName))[name];
  const names = [name + ' as default', name, ...composables];
  fs.mkdirSync('dist/' + dir, { recursive: true });
  write(dir + '/index.js', `export { ${names.join(', ')} } from '${packageName}';`);
  write(dir + '/index.cjs', "module.exports = require('./index.js');");
  write(dir + '/index.d.ts', declaration(item, component));
  declarations = declarations.replaceAll(`'${packageName}'`, `'./${dir}/index.js'`);
  if (styles) {
    sheets.set(packageName, stylesheet(item, meta));
    write(dir + '/component.css', sheets.get(packageName));
  }
  const dependencies = Object.keys({ ...meta.dependencies, ...meta.peerDependencies }).filter(
    (key) => packages.has(key)
  );
  manifest.push({ name, dir, styles, composables, dependencies });
}

// A standalone card also needs the styles of its nested buttons and labels.
const byPackage = new Map(manifest.map((item) => ['@todovue/tv-' + item.dir, item]));
for (const item of manifest) {
  const included = new Set();
  function include(key) {
    if (included.has(key)) return;
    included.add(key);
    byPackage.get(key).dependencies.forEach(include);
  }
  include('@todovue/tv-' + item.dir);
  item.sheets = [...sheets.keys()].filter((key) => included.has(key));
  if (item.styles) {
    write(item.dir + '/style.css', item.sheets.map((key) => sheets.get(key)).join('\n'));
  }
  item.sheets = item.sheets.map(subpath);
}
write('tv-ui.css', [...sheets.values()].join('\n'));
write('tv-ui.d.ts', declarations);
write('css.d.ts', 'export {};');
const entries = manifest.map(({ name, dir, composables, sheets }) => ({
  name,
  dir,
  composables,
  sheets,
}));
write('components.js', 'export default ' + JSON.stringify(entries, null, 2) + ';');
write(
  'nuxt.d.ts',
  `export interface TvUiOptions {
  components?: false | Array<${manifest.map((item) => "'" + item.name + "'").join(' | ')}>;
  css?: boolean;
  composables?: boolean;
}
declare function tvUiModule(options: TvUiOptions, nuxt: unknown): void;
export default tvUiModule;`
);
