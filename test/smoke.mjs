import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Validate all JSON files in n8n-templates/ and mcp-configs/
for (const dir of ['n8n-templates', 'mcp-configs']) {
  const fullDir = path.join(rootDir, dir);
  const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length > 0, `Expected JSON files in ${dir}`);
  for (const file of files) {
    const parsed = JSON.parse(fs.readFileSync(path.join(fullDir, file), 'utf8'));
    assert.ok(parsed && typeof parsed === 'object', `Invalid JSON in ${dir}/${file}`);
  }
}

// 2. Spawn stdio MCP server with NO APIFY_TOKEN (same environment as automated Docker inspectors)
const env = { ...process.env };
delete env.APIFY_TOKEN;
delete env.APIFY_API_TOKEN;

const child = spawn(process.execPath, [path.join(rootDir, 'src/index.mjs')], {
  env,
  stdio: ['pipe', 'pipe', 'pipe'],
});

let stderr = '';
child.stderr.on('data', (chunk) => {
  stderr += chunk.toString();
});

const pending = new Map();
let buffer = '';
child.stdout.on('data', (chunk) => {
  buffer += chunk.toString('utf8');
  let newlineIdx;
  while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, newlineIdx).trim();
    buffer = buffer.slice(newlineIdx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});

let nextId = 1;
function request(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for ${method} (stderr: ${stderr})`));
    }, 10_000);
    pending.set(id, {
      resolve: (msg) => {
        clearTimeout(timer);
        resolve(msg);
      },
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}

function notify(method, params = {}) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

try {
  const init = await request('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'smoke-test', version: '1.0.0' },
  });
  assert.equal(init.result.serverInfo.name, 'web-data-mcp-server');

  notify('notifications/initialized');

  const toolsRes = await request('tools/list');
  assert.equal(toolsRes.result.tools.length, 9, `Expected 9 tools, got ${toolsRes.result.tools.length}`);

  const promptsRes = await request('prompts/list');
  assert.equal(promptsRes.result.prompts.length, 2, `Expected 2 prompts, got ${promptsRes.result.prompts.length}`);

  const resourcesRes = await request('resources/list');
  assert.equal(resourcesRes.result.resources.length, 1, `Expected 1 resource, got ${resourcesRes.result.resources.length}`);

  const unauthCall = await request('tools/call', {
    name: 'expand_google_autocomplete_keywords',
    arguments: { seedKeywords: ['ai agent'] },
  });
  assert.equal(unauthCall.result.isError, true);
  assert.match(unauthCall.result.content[0].text, /APIFY_TOKEN/);

  console.log(
    `[OK] web-data-mcp-server smoke passed: ${toolsRes.result.tools.length} tools, ${promptsRes.result.prompts.length} prompts, ${resourcesRes.result.resources.length} resource, graceful missing-token guard.`,
  );
} finally {
  child.kill('SIGTERM');
}
