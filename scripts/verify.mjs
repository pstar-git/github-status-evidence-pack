import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { root, bin, checkRuntime, run, writeJson } from './runtime.mjs';

checkRuntime();
const verification = path.join(root, 'verification');
const work = mkdtempSync(path.join(root, '.work/reader-'));
const image = path.join(verification, 'skills.v5');
const before = readFileSync(image);
const firstPins = JSON.parse(readFileSync(path.join(verification, 'pins.json'), 'utf8')).scopes.skills;
const rebuild = run(path.join(root, 'scripts/build.mjs'), []);
const after = readFileSync(image);
assert.ok(before.equals(after), 'Two clean publisher homes must produce identical image bytes');
const pins = JSON.parse(readFileSync(path.join(verification, 'pins.json'), 'utf8')).scopes.skills;
assert.equal(firstPins.sha256, pins.sha256);
assert.equal(firstPins.stateRoot, pins.stateRoot);
const config = path.join(work, 'knolo-mcp.json');
const makeConfig = (sha256) => ({ agentId: 'pack-reader', auditDir: path.join(work, 'audit'),
  mounts: [{ id: 'skills', path: image, sha256, stateRoot: pins.stateRoot,
    policyPath: path.join(verification, 'policy.json'), agents: ['pack-reader'], principal: 'box:reader' }] });
writeJson(config, makeConfig(pins.sha256));
const query = run(path.join(root, 'scripts/query.mjs'), ['unknown counts'], { env: { KNOLO_MCP_CONFIG: config } });
const result = JSON.parse(query.stdout);
writeJson(path.join(verification, 'search-result.json'), result);
const receipt = path.join(work, 'search.receipt.json');
const exported = run(bin('cli'), ['receipt', 'export', result.receiptId, '--config', config, '--redact', '--out', receipt]);
const verified = run(bin('cli'), ['receipt', 'verify', receipt, '--pack', image]);
writeFileSync(path.join(verification, 'search.verify.json'), verified.stdout);
const answer = path.join(work, 'verified-answer.json');
const cited = run(bin('cli'), ['receipt', 'cite', receipt, '--pack', image, '--out', answer]);
copyFileSync(receipt, path.join(verification, 'search.receipt.json'));
copyFileSync(answer, path.join(verification, 'verified-answer.json'));
const tampered = path.join(work, 'tampered.v5');
const changed = Buffer.from(after); changed[Math.floor(changed.length / 2)] ^= 1;
writeFileSync(tampered, changed);
const rejected = run(bin('cli'), ['receipt', 'verify', receipt, '--pack', tampered], { expectFailure: true });
assert.match(rejected.stderr, /digest mismatch|sha256|hash mismatch/i);
writeJson(path.join(verification, 'tamper-result.json'), {
  exit: rejected.exit, stderr: rejected.stderr.replaceAll(work, '<temporary-reader>'),
});
const wrongConfig = path.join(work, 'wrong-pin.json');
writeJson(wrongConfig, makeConfig('0'.repeat(64)));
const wrongPin = run(path.join(root, 'scripts/query.mjs'), ['unknown counts'], {
  env: { KNOLO_MCP_CONFIG: wrongConfig }, expectFailure: true });
assert.match(wrongPin.stderr, /sha256|digest|pin|hash/i);
writeJson(path.join(verification, 'wrong-pin-result.json'), {
  exit: wrongPin.exit, rejected: true, reason: 'MCP rejected a mount with an incorrect byte pin',
});
const test = run(path.join(root, 'scripts/test-record.mjs'), []);
const summary = { node: process.version, deterministicImage: true,
  byteSha256: createHash('sha256').update(after).digest('hex'), stateRoot: pins.stateRoot,
  query: result.query, hitCount: result.hitCount, receiptId: result.receiptId,
  commands: { rebuild: rebuild.exit, query: query.exit, receiptExport: exported.exit,
    receiptVerify: verified.exit, receiptCite: cited.exit, tamperedVerify: rejected.exit,
    wrongPinQuery: wrongPin.exit, tests: test.exit },
  limits: 'Integrity of this guidance and replay only; no live GitHub state or payout is proven.' };
writeJson(path.join(verification, 'summary.json'), summary);
console.log(JSON.stringify(summary, null, 2));
