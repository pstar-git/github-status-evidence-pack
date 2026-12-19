import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { analyzeEvidence } from './evidence.mjs';

try {
  if (process.argv.length !== 3) throw new Error('Usage: node src/cli.mjs <saved-envelope.json>');
  const bytes = readFileSync(process.argv[2]);
  const result = analyzeEvidence(JSON.parse(bytes.toString('utf8')));
  console.log(JSON.stringify({ ...result, inputSha256: createHash('sha256').update(bytes).digest('hex') }, null, 2));
  process.exitCode = result.state === 'known' ? 0 : 2;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
