import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import semver from 'semver';

export function candidate(version, title) {
  const bump = /\bmajor\b/i.test(title) ? 'major' : /\bminor\b/i.test(title) ? 'minor' : 'patch';
  const next = semver.inc(version, bump);
  if (!next) throw new Error('Invalid package version');
  return { bump, version: next, tag: 'v' + next };
}

export function releaseState({ merge, main, tagged, parent, subject, tag }) {
  if (!merge || !main) throw new Error('Missing merge or main revision');
  if (!tagged && merge === main) return 'new';
  if (tagged === main && parent === merge && subject === 'chore(release): ' + tag) {
    return 'resume';
  }
  throw new Error('Stale merge or conflicting release tag. Check main before retrying.');
}

export function shouldPublish(status, integrity, archive, state) {
  if (status === 404) return true;
  if (status !== 200) throw new Error('npm registry returned HTTP ' + status);
  const digest = 'sha512-' + createHash('sha512').update(archive).digest('base64');
  if (state !== 'resume' || digest !== integrity) {
    throw new Error('This npm version already exists. Refusing to replace it.');
  }
  return false;
}

function output(key, value) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, key + '=' + value + '\n');
}

function prepare() {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const { version, bump, tag } = candidate(pkg.version, process.env.PR_TITLE ?? '');
  pkg.version = version;
  fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
  output('tag', tag);
  console.log(`Release candidate: ${tag} (${bump})`);
}

async function preflight() {
  const { name, version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const tag = 'v' + version;
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const main = git('rev-parse', 'refs/remotes/origin/main');
  const tagged = git('tag', '--list', tag) ? git('rev-parse', tag + '^{commit}') : null;
  const state = releaseState({
    merge: git('rev-parse', 'HEAD'),
    main,
    tagged,
    parent: git('show', '-s', '--format=%P', main),
    subject: git('show', '-s', '--format=%s', main),
    tag,
  });

  const archive = fs.readFileSync(process.env.TV_UI_RELEASE_ARCHIVE);
  const response = await fetch(
    `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`,
    {
      signal: AbortSignal.timeout(15000),
    }
  );
  const integrity = response.ok ? (await response.json()).dist?.integrity : undefined;
  const publish = shouldPublish(response.status, integrity, archive, state);
  output('state', state);
  output('publish', publish);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'prepare') prepare();
  else if (process.argv[2] === 'preflight') await preflight();
  else throw new Error('Expected prepare or preflight');
}
