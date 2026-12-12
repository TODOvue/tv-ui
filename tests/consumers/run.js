import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { catalogTest } from './catalog.js';
import { nuxtTest } from './nuxt.js';
import { vueTest } from '../vue/vue.js';

const project = process.argv[2];
const catalog = JSON.parse(fs.readFileSync(path.join(project, 'components.json'), 'utf8'));
const browser = await chromium.launch({ channel: process.env.TV_UI_BROWSER_CHANNEL });
try {
  const { developmentTest } = await import(
    pathToFileURL(path.join(project, 'tests/development.js')).href
  );
  await developmentTest(browser, project, catalog);
  const { version } = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8'));
  await catalogTest(
    browser,
    path.join(project, 'dist-demo'),
    catalog.filter((item) => item.demo),
    version
  );
  const cwd = process.cwd();
  try {
    process.chdir(path.resolve(cwd, '../vue'));
    await vueTest(browser, catalog);
  } finally {
    process.chdir(cwd);
  }
  await nuxtTest(browser);
} finally {
  await browser.close();
}
