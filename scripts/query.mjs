// Stdio MCP request pattern adapted from Knolo's windows-node-ci-pack (NOTICE).
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { bin, checkRuntime } from './runtime.mjs';

checkRuntime();
if (!process.env.KNOLO_MCP_CONFIG) throw new Error('Set KNOLO_MCP_CONFIG to the generated mount config.');
const child = spawn(process.execPath, [bin('mcp'), '--config', process.env.KNOLO_MCP_CONFIG], { stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
const lines = readline.createInterface({ input: child.stdout });
const pending = new Map();
let nextId = 1;
function failAll(error) { for (const entry of pending.values()) entry.reject(error); pending.clear(); }
child.on('error', failAll);
child.on('exit', (code) => failAll(new Error(`MCP exited ${code}: ${stderr}`)));
lines.on('line', (line) => {
  let message;
  try { message = JSON.parse(line); } catch { return; }
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
  else entry.resolve(message.result);
});
function request(method, params) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`MCP timeout: ${method}; ${stderr}`)); }, 15000);
    pending.set(id, { resolve: (value) => { clearTimeout(timer); resolve(value); },
      reject: (error) => { clearTimeout(timer); reject(error); } });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
}
try {
  await request('initialize', { protocolVersion: '2025-03-26', capabilities: {},
    clientInfo: { name: 'github-status-evidence-pack', version: '1.0.0' } });
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
  const query = process.argv.slice(2).join(' ') || 'unknown counts';
  const search = await request('tools/call', { name: 'knolo_search', arguments: { query, limit: 3 } });
  if (search.isError) throw new Error(JSON.stringify(search));
  const text = (search.content || []).find((part) => part.type === 'text')?.text;
  const payload = search.structuredContent || JSON.parse(text);
  const receiptId = payload.receipts?.[0]?.receiptId || payload.hits?.[0]?.receiptId;
  if (!receiptId?.startsWith('qr_') || !payload.hits?.length) throw new Error(`Missing hits or receipt: ${JSON.stringify(payload)}`);
  console.log(JSON.stringify({ query, hitCount: payload.hitCount ?? payload.hits.length, receiptId,
    objectIds: payload.hits.map((hit) => hit.objectId) }, null, 2));
} catch (error) {
  console.error(`${error.message}\n${stderr}`.trim());
  process.exitCode = 1;
} finally { lines.close(); child.kill(); }
