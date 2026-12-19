import { searchPack } from './mcp-client.mjs';

try {
  const query = process.argv.slice(2).join(' ') || 'unknown counts';
  console.log(JSON.stringify(await searchPack(query, process.env.KNOLO_MCP_CONFIG), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
