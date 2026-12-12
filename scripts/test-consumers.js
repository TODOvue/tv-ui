import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cli = process.env.npm_execpath;
if (!cli || !/pnpm/i.test(path.basename(cli))) {
  throw new Error('Run pnpm test:consumers to test the packed library.');
}

const project = process.cwd();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-ui-test-'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const env = { ...process.env, NUXT_TELEMETRY_DISABLED: '1' };
delete env.NODE_PATH;

function pnpm(cwd, ...args) {
  const native = /\.exe$/i.test(cli) || !path.extname(cli);
  execFileSync(native ? cli : process.execPath, native ? args : [cli, ...args], {
    cwd,
    env,
    stdio: 'inherit',
  });
}

function install(name, tarball, tools) {
  const cwd = path.join(temp, name);
  fs.mkdirSync(cwd);
  const manifest = {
    name: 'tv-ui-test-' + name,
    type: 'module',
    private: true,
    packageManager: pkg.packageManager,
    dependencies: {
      '@todovue/tv-ui': 'file:../' + tarball,
      vue: '3.5.47',
      ...tools,
    },
  };
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(
    path.join(cwd, 'pnpm-workspace.yaml'),
    [
      'allowBuilds:',
      '  esbuild: true',
      "  '@parcel/watcher': true",
      '  vue-demi: false',
      '  sharp: false',
      '  unrs-resolver: false',
    ].join('\n')
  );
  pnpm(cwd, 'install', '--no-frozen-lockfile');
  return cwd;
}

try {
  pnpm(project, 'pack', '--pack-destination', temp);
  const archive = fs.readdirSync(temp).find((name) => name.endsWith('.tgz'));
  if (!archive) throw new Error('pnpm pack did not create a tarball');

  const vue = install('vue', archive, { vite: '7.3.8', typescript: '6.0.3' });
  for (const file of ['vue.js', 'browser.js']) {
    fs.copyFileSync('tests/consumers/' + file, path.join(vue, file));
  }
  fs.copyFileSync('tests/consumer.ts', path.join(vue, 'consumer.ts'));
  pnpm(
    vue,
    'exec',
    'tsc',
    '--ignoreConfig',
    '--noEmit',
    '--strict',
    '--noUncheckedSideEffectImports',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--target',
    'esnext',
    'consumer.ts'
  );

  const nuxt = install('nuxt', archive, { nuxt: '4.6.4', playwright: '1.64.1' });
  fs.cpSync('tests/consumers', nuxt, { recursive: true });
  if (!env.TV_UI_BROWSER_CHANNEL) {
    pnpm(nuxt, 'exec', 'playwright', 'install', 'chromium');
  }
  execFileSync(process.execPath, ['run.js', project], { cwd: nuxt, env, stdio: 'inherit' });
  if (env.TV_UI_RELEASE_ARCHIVE) {
    fs.copyFileSync(path.join(temp, archive), env.TV_UI_RELEASE_ARCHIVE);
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
}
