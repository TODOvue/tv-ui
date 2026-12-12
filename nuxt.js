import styles from './component-styles.js';

export default function tvUiModule(_options, nuxt) {
  for (const style of styles) {
    if (!nuxt.options.css.includes(style)) nuxt.options.css.push(style);
  }
}
