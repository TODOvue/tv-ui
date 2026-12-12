import { components } from './generated-catalog.js';

export { components, componentRegistry } from './generated-catalog.js';

const folders = new Map(components.map(({ title, folder }) => [title, folder]));

export function resolvePath(componentName, type, defaultPath) {
  const folder = folders.get(componentName);
  if (!folder || !['readme', 'changelog'].includes(type)) return defaultPath;
  return `/demos/${folder}/${type.toUpperCase()}.md`;
}
