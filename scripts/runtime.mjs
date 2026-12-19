import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const repo = path.resolve(process.env.KNOLO_REPO || path.join(root, '../knolo-core'));
export const bin = (name) => path.join(repo, `packages/${name}/bin/${name === 'cli' ? 'knolo' : `knolo-${name}`}.mjs`);
export const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
export function checkRuntime() {
  for (const file of [bin('box'), bin('cli'), bin('mcp'), path.join(repo, 'packages/core/dist/index.js'),
    path.join(repo, 'packages/box/dist/index.js'), path.join(repo, 'packages/mcp/dist/index.js')]) {
    if (!existsSync(file)) throw new Error(`Missing built Knolo runtime: ${file}`);
  }
  mkdirSync(path.join(root, '.work'), { recursive: true });
  mkdirSync(path.join(root, 'verification'), { recursive: true });
}
export function run(binary, args, options = {}) {
  const result = spawnSync(process.execPath, [binary, ...args], {
    cwd: root, encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, ...options.env },
  });
  if (options.expectFailure ? result.status === 0 || result.status === null : result.status !== 0) {
    throw new Error(`${path.basename(binary)} ${args[0]} exited ${result.status}: ${result.stderr || result.error || result.stdout}`);
  }
  return { exit: result.status, stdout: result.stdout || '', stderr: result.stderr || '' };
}
