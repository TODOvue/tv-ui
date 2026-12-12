import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { candidate, releaseState, shouldPublish } from '../scripts/release.js';

test('PR markers use major, minor, then patch priority without matching partial words', () => {
  for (const [title, version] of [
    ['(patch) fix footer', '1.0.2'],
    ['(MINOR) new component', '1.1.0'],
    ['(minor) (major) migration', '2.0.0'],
    ['Update docs', '1.0.2'],
    ['Fix majority and minority labels', '1.0.2'],
    ['(patch) $(echo untrusted) "title"', '1.0.2'],
  ]) {
    assert.equal(candidate('1.0.1', title).tag, 'v' + version);
  }
  assert.throws(() => candidate('invalid', '(minor)'), /Invalid package version/);
});

test('only the current merge can create a new release', () => {
  const event = { tag: 'v1.0.2', merge: 'merged', main: 'merged' };
  assert.equal(releaseState(event), 'new');
  assert.throws(() => releaseState({ ...event, main: 'later' }), /Stale/);
  assert.throws(() => releaseState({ ...event, tagged: 'unrelated' }), /conflicting/);
});

test('a retry must match the release commit, parent and exact tag', () => {
  const retry = {
    tag: 'v1.0.2',
    merge: 'merged',
    main: 'release',
    tagged: 'release',
    parent: 'merged',
    subject: 'chore(release): v1.0.2',
  };
  assert.equal(releaseState(retry), 'resume');
  for (const field of ['subject', 'parent', 'tagged', 'main']) {
    assert.throws(() => releaseState({ ...retry, [field]: 'other' }), /conflicting/);
  }
});

test('never republishes an existing version or treats registry failures as missing versions', () => {
  const archive = Buffer.from('tested package');
  const digest = 'sha512-' + createHash('sha512').update(archive).digest('base64');
  assert.equal(shouldPublish(404, undefined, archive, 'new'), true);
  assert.equal(shouldPublish(404, undefined, archive, 'resume'), true);
  assert.equal(shouldPublish(200, digest, archive, 'resume'), false);
  assert.throws(() => shouldPublish(200, digest, archive, 'new'), /already exists/);
  assert.throws(() => shouldPublish(200, 'different', archive, 'resume'), /already exists/);
  for (const status of [401, 403, 429, 500]) {
    assert.throws(() => shouldPublish(status, undefined, archive, 'new'), /HTTP/);
  }
});
