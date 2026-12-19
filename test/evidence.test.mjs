import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyzeEvidence } from '../src/evidence.mjs';

const cases = JSON.parse(readFileSync(new URL('../fixtures/cases.json', import.meta.url), 'utf8'));
for (const item of cases) {
  test(item.name, () => {
    const actual = analyzeEvidence(item.input);
    for (const [key, value] of Object.entries(item.expect)) assert.deepEqual(actual[key], value, key);
    if (actual.state === 'unknown') {
      assert.equal(actual.pageCount, null);
      assert.equal(actual.totalCount, null);
      assert.equal(actual.items, null);
    }
  });
}

test('CLI accepts a saved envelope and binds the exact input bytes', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../src/cli.mjs', import.meta.url)),
    fileURLToPath(new URL('../fixtures/single-page.json', import.meta.url))], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.pageCount, 2);
  assert.equal(payload.totalCount, 2);
  assert.match(payload.inputSha256, /^[a-f0-9]{64}$/);
});

test('CLI unsupported envelope fails with exit 2', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../src/cli.mjs', import.meta.url)),
    fileURLToPath(new URL('../package.json', import.meta.url))], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).state, 'unknown');
});
