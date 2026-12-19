// Uses the upstream windows-node-ci-pack's box/export workflow; see NOTICE.
import { mkdtempSync, readFileSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { root, repo, bin, checkRuntime, writeJson, run } from './runtime.mjs';

checkRuntime();
const publisher = mkdtempSync(path.join(root, '.work/publisher-'));
const config = path.join(publisher, 'box.config.json');
const output = path.join(publisher, 'images');
const exported = path.join(root, 'verification');
writeJson(config, {
  output, grokHome: publisher, agents: ['publisher'], agentId: 'publisher', autoRebuild: false,
  scopes: { skills: { roots: [path.join(root, 'skills')] }, files: { roots: [] },
    memory: { roots: [] }, transcripts: { roots: [] } },
});
const env = { HOME: publisher, USERPROFILE: publisher, GROK_HOME: publisher };
const build = run(bin('box'), ['build', '--config', config], { env });
const status = run(bin('box'), ['status', '--config', config], { env });
const verify = run(bin('cli'), ['verify', path.join(output, 'skills.v5')], { env });
const exportResult = run(bin('box'), ['export', '--config', config, '--out', exported, '--license', 'Apache-2.0'], { env });
copyFileSync(path.join(output, 'pins.json'), path.join(exported, 'pins.json'));
copyFileSync(path.join(output, 'policy.json'), path.join(exported, 'policy.json'));
const report = JSON.parse(readFileSync(path.join(exported, 'export-report.json'), 'utf8'));
if (!report.ok || report.findings.length || report.overrides.length) throw new Error('Export required an override or has findings.');
// Remove machine-specific file locations from the public report; preserve scope/pin/results.
for (const image of report.images) if (image.path) image.path = `${image.scope}.v5`;
writeJson(path.join(exported, 'export-report.json'), report);
const hash = createHash('sha256').update(readFileSync(path.join(exported, 'skills.v5'))).digest('hex');
const pins = JSON.parse(readFileSync(path.join(exported, 'pins.json'), 'utf8'));
if (pins.scopes.skills.sha256 !== hash) throw new Error('Export hash does not match pin.');
writeJson(path.join(exported, 'build-result.json'), {
  node: process.version, knoloRevision: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).stdout.trim(),
  versions: Object.fromEntries(['core', 'cli', 'box', 'mcp', 'knolo-tools'].map((name) =>
    [name, JSON.parse(readFileSync(path.join(repo, `packages/${name}/package.json`), 'utf8')).version])),
  commands: { build: build.exit, status: status.exit, verify: verify.exit, export: exportResult.exit },
  byteSha256: hash, stateRoot: pins.scopes.skills.stateRoot,
  bytes: readFileSync(path.join(exported, 'skills.v5')).length,
});
console.log(JSON.stringify({ byteSha256: hash, stateRoot: pins.scopes.skills.stateRoot, exported: 'verification/skills.v5' }, null, 2));
