// Stdio request pattern adapted from Knolo's Windows Node CI example (NOTICE).
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { bin, checkRuntime } from './runtime.mjs';

export async function searchPack(query, configPath) {
  checkRuntime();
  if (!configPath) throw new Error('Set KNOLO_MCP_CONFIG to the generated mount config.');
  const child = spawn(process.execPath, [bin('mcp'), '--config', configPath], { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-65536); });
  const closed = new Promise((resolve) => child.once('close', resolve));
  const lines = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  let nextId = 1;
  function failAll(error) { for (const entry of pending.values()) entry.reject(error); pending.clear(); }
  child.on('error', failAll);
  child.stdin.on('error', failAll);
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
      const entry = { resolve: (value) => { clearTimeout(timer); resolve(value); },
        reject: (error) => { clearTimeout(timer); reject(error); } };
      pending.set(id, entry);
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`, (error) => {
        if (error) { pending.delete(id); entry.reject(error); }
      });
    });
  }
  try {
    await request('initialize', { protocolVersion: '2025-03-26', capabilities: {},
      clientInfo: { name: 'github-status-evidence-pack', version: '1.0.0' } });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
    const search = await request('tools/call', { name: 'knolo_search', arguments: { query, limit: 3 } });
    if (search.isError) throw new Error(JSON.stringify(search));
    const text = (search.content || []).find((part) => part.type === 'text')?.text;
    const payload = search.structuredContent || JSON.parse(text);
    const receiptId = payload.receipts?.[0]?.receiptId || payload.hits?.[0]?.receiptId;
    if (!receiptId?.startsWith('qr_') || !Array.isArray(payload.hits)) {
      throw new Error(`Missing receipt or hits array: ${JSON.stringify(payload)}`);
    }
    return { query, hitCount: payload.hits.length, receiptId, receipts: payload.receipts, hits: payload.hits,
      objectIds: payload.hits.map((hit) => hit.objectId) };
  } catch (error) {
    throw new Error(`${error.message}\n${stderr}`.trim());
  } finally {
    lines.close();
    child.stdin.destroy();
    if (child.exitCode === null) child.kill();
    let timer;
    await Promise.race([closed, new Promise((resolve) => { timer = setTimeout(resolve, 2000); })]);
    clearTimeout(timer);
  }
}
