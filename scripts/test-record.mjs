import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { root, writeJson } from './runtime.mjs';
import { analyzeEvidence } from '../src/evidence.mjs';

const tests = spawnSync(process.execPath, ['--test', 'test/evidence.test.mjs'], { cwd: root, encoding: 'utf8', timeout: 60000 });
if (tests.status !== 0) throw new Error(`Tests failed: ${tests.stdout}\n${tests.stderr}`);
writeFileSync(path.join(root, 'verification/tests.stdout.txt'), tests.stdout);
const bytes = readFileSync(path.join(root, 'fixtures/cases.json'));
const cases = JSON.parse(bytes);
writeJson(path.join(root, 'verification/fixture-results.json'), {
  fixtureSha256: createHash('sha256').update(bytes).digest('hex'), exit: tests.status,
  cases: cases.map((item) => ({ name: item.name, result: analyzeEvidence(item.input) })),
});
console.log(tests.stdout);
