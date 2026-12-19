import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root, repo, bin, checkRuntime, run, writeJson } from './runtime.mjs';
import { searchPack } from './mcp-client.mjs';

checkRuntime();
const verification = path.join(root, 'verification');
const work = mkdtempSync(path.join(root, '.work/retrieval-'));
const config = path.join(work, 'knolo-mcp.json');
const imagePath = path.join(verification, 'skills.v5');
const bytes = readFileSync(imagePath);
const pins = JSON.parse(readFileSync(path.join(verification, 'pins.json'), 'utf8')).scopes.skills;
assert.equal(createHash('sha256').update(bytes).digest('hex'), pins.sha256);
const { openKnowledgeImageV5 } = await import(pathToFileURL(path.join(repo, 'packages/core/dist/index.js')).href);
const image = openKnowledgeImageV5(new Uint8Array(bytes));
assert.equal(image.stateRoot, pins.stateRoot);
writeJson(config, { agentId: 'pack-reader', auditDir: path.join(work, 'audit'), mounts: [{ id: 'skills',
  path: imagePath, sha256: pins.sha256, stateRoot: pins.stateRoot,
  policyPath: path.join(verification, 'policy.json'), agents: ['pack-reader'], principal: 'box:reader' }] });
const fixtureBytes = readFileSync(path.join(root, 'fixtures/retrieval-cases.json'));
const cases = JSON.parse(fixtureBytes);
const results = [];
const artifacts = [];
const normalize = (text) => text.replace(/\s+/g, ' ').trim();
for (const item of cases) {
  const result = await searchPack(item.query, config);
  assert.equal(result.hitCount, item.hitCount, `${item.id}: hit count`);
  assert.equal(result.receipts.length, 1, `${item.id}: one image receipt`);
  assert.equal(result.receipts[0].match, item.match, `${item.id}: receipt match`);
  assert.equal(result.receipts[0].stateRoot, pins.stateRoot, `${item.id}: receipt pin`);
  const checkedHits = result.hits.map((hit) => {
    assert.equal(hit.match, item.match, `${item.id}: hit match`);
    assert.equal(hit.stateRoot, pins.stateRoot, `${item.id}: hit pin`);
    const object = image.getObject(hit.objectId);
    assert.ok(object, `${item.id}: hit object exists in pinned image`);
    assert.equal(object.kind, 'chunk');
    assert.equal(object.meta.path, item.source, `${item.id}: independent object source`);
    assert.ok(hit.excerpt.startsWith(`source: ${item.source}\n`), `${item.id}: actual excerpt source`);
    assert.ok(normalize(hit.excerpt).includes(item.includes), `${item.id}: same-hit guidance sentence`);
    assert.ok(Number.isSafeInteger(hit.start) && Number.isSafeInteger(hit.end) &&
      hit.start >= 0 && hit.end >= hit.start && hit.end <= object.bytes.length, `${item.id}: valid byte range`);
    assert.equal(hit.excerpt, new TextDecoder().decode(object.bytes.slice(hit.start, hit.end)), `${item.id}: exact returned bytes`);
    return { objectId: hit.objectId, source: object.meta.path, start: hit.start, end: hit.end,
      exactExcerpt: true, guidanceSentence: true, excerpt: hit.excerpt };
  });
  const receipt = path.join(work, `${item.id}.receipt.json`);
  const exported = run(bin('cli'), ['receipt', 'export', result.receiptId, '--config', config, '--redact', '--out', receipt]);
  const bundle = JSON.parse(readFileSync(receipt, 'utf8'));
  assert.equal(bundle.receipt.query, item.query);
  assert.equal(bundle.receipt.match, item.match);
  assert.equal(bundle.receipt.hitCount, item.hitCount);
  assert.equal(bundle.receipt.receiptId, result.receiptId);
  assert.deepEqual(bundle.receipt.returned.map((hit) => hit.objectId), result.objectIds);
  const verified = run(bin('cli'), ['receipt', 'verify', receipt, '--pack', imagePath]);
  const verifyReport = JSON.parse(verified.stdout);
  assert.equal(verifyReport.ok, true);
  assert.equal(verifyReport.decision, 'allow');
  assert.equal(verifyReport.redactedCaller, true);
  const verifyPath = path.join(work, `${item.id}.verify.json`);
  writeFileSync(verifyPath, verified.stdout);
  const citedPath = path.join(work, `${item.id}.cite.json`);
  const cited = run(bin('cli'), ['receipt', 'cite', receipt, '--pack', imagePath, '--out', citedPath]);
  const citeReport = JSON.parse(readFileSync(citedPath, 'utf8'));
  assert.equal(citeReport.bundleSha256, `sha256-${createHash('sha256').update(readFileSync(receipt)).digest('hex')}`);
  results.push({ id: item.id, query: item.query, match: result.receipts[0].match, hitCount: result.hitCount,
    receiptId: result.receiptId, querySucceeded: true, checksPassed: true, checkedHits, integrity: verifyReport.integrity,
    authorization: verifyReport.decision, semanticOutcome: item.match === 'all' ? 'expected-guidance' :
      item.match === 'none' ? 'no-evidence' : 'partial-evidence',
    commands: { export: exported.exit, verify: verified.exit, cite: cited.exit } });
  artifacts.push(receipt, verifyPath, citedPath);
}
const output = path.join(verification, 'retrieval');
mkdirSync(output, { recursive: true });
for (const artifact of artifacts) copyFileSync(artifact, path.join(output, path.basename(artifact)));
const summary = { version: 1, node: process.version, byteSha256: pins.sha256, stateRoot: pins.stateRoot,
  fixtureSha256: createHash('sha256').update(fixtureBytes).digest('hex'), cases: results,
  limits: 'Source/content assertions and portable receipt replay are separate checks. None and partial are not confirmed answers.' };
writeJson(path.join(output, 'summary.json'), summary);
console.log(JSON.stringify({ queryCases: results.length, passed: results.length,
  outcomes: results.map(({ id, match, hitCount, semanticOutcome }) => ({ id, match, hitCount, semanticOutcome })) }, null, 2));
