import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPublicHttpUrl, convertHtmlToMarkdown, extractWebpageMarkdown, isBlockedIp } from '../src/webpage-markdown.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Validate all JSON files in n8n-templates/, mcp-configs/, and top-level manifests
for (const dir of ['n8n-templates', 'mcp-configs']) {
  const fullDir = path.join(rootDir, dir);
  const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length > 0, `Expected JSON files in ${dir}`);
  for (const file of files) {
    const parsed = JSON.parse(fs.readFileSync(path.join(fullDir, file), 'utf8'));
    assert.ok(parsed && typeof parsed === 'object', `Invalid JSON in ${dir}/${file}`);
  }
}
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const serverJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'server.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(rootDir, 'package-lock.json'), 'utf8'));
assert.equal(lock.version, pkg.version);
assert.equal(lock.packages[''].version, pkg.version);
assert.equal(pkg.license, 'MIT');
assert.equal(serverJson.version_detail.version, pkg.version);

// 2. Unit-test offline HTML -> Markdown conversion (including generics inside <code> & fenced <pre><code>)
const sampleHtml = `<!doctype html>
<html lang="en">
  <head>
    <title>DataForge Docs &amp; Guide</title>
    <meta name="description" content="Clean RAG Markdown extractor">
    <link rel="canonical" href="https://docs.example.com/guide">
  </head>
  <body>
    <nav><a href="/login">Sign in</a></nav>
    <main>
      <h1>Getting Started</h1>
      <p>Use <code>Promise&lt;Record&lt;string, any&gt;&gt;</code> with <a href="/api">the REST API</a>.</p>
      <pre><code class="language-ts">const out: Promise&lt;Record&lt;string, any&gt;&gt; = run();</code></pre>
      <ul><li>Fast pure HTTP</li><li>Zero credentials</li></ul>
      <script>window.__secret = "never-leak";</script>
    </main>
  </body>
</html>`;
const converted = convertHtmlToMarkdown(sampleHtml, 'https://docs.example.com/start');
assert.equal(converted.title, 'DataForge Docs & Guide');
assert.equal(converted.description, 'Clean RAG Markdown extractor');
assert.equal(converted.canonicalUrl, 'https://docs.example.com/guide');
assert.equal(converted.language, 'en');
assert.ok(converted.markdown.includes('`Promise<Record<string, any>>`'), 'Inline generic code must be preserved');
assert.ok(
  converted.markdown.includes('```ts\nconst out: Promise<Record<string, any>> = run();\n```'),
  'Fenced code block must be preserved',
);
assert.ok(!converted.markdown.includes('never-leak'), 'Script contents must be stripped');
assert.ok(converted.links.some((l) => l.url === 'https://docs.example.com/api'));

// Code examples must survive indentation, literal delimiters and placeholder-like text.
const render = html => convertHtmlToMarkdown(html, 'https://docs.example.com/').markdown;
assert.equal(
  render('<pre><code class="language-python">    print(42)\r\n    return True\n</code></pre>'),
  '```python\n    print(42)\n    return True\n```',
);
assert.equal(render('<pre>\n\tfirst\n\tsecond  </pre>'), '```\n\tfirst\n\tsecond  \n```');
assert.equal(render('<pre><code>  <span>first</span><br>  second</code></pre>'), '```\n  first\n  second\n```');
assert.equal(render('<pre>  <code>first</code>\n  second</pre>'), '```\n  first\n  second\n```');
const nested = 'Example\n```js\nconst x = 2;\n```\nEnd';
assert.equal(render('<pre><code class="lang-md">' + nested + '</code></pre>'), '````md\n' + nested + '\n````');
assert.equal(render('<code>a``b</code>'), '```a``b```');
assert.equal(render('<code>`quoted`</code>'), '`` `quoted` ``');
assert.equal(render('<code>key  value</code>'), '`key  value`');
assert.equal(render('<code> a </code>'), '`  a  `');
assert.equal(render('Literal @@MCPMDTOKEN0@@ and <code>actual</code>.'), 'Literal @@MCPMDTOKEN0@@ and `actual`.');
assert.equal(render('@@MCPMDTOKEN999@@'), '@@MCPMDTOKEN999@@');

// maxChars covers the entire returned Markdown, including the truncation marker.
const marker = '\n\n…[truncated]';
const limit = 500;
const prefix = 'a'.repeat(limit - marker.length);
const originalFetch = globalThis.fetch;
try {
  for (const type of ['text/html', 'text/plain', 'text/markdown']) {
    for (const [text, expected] of [
      ['a'.repeat(limit), 'a'.repeat(limit)],
      ['a'.repeat(limit + 1), prefix + marker],
      [prefix.slice(1) + '😀' + 'x'.repeat(limit), prefix.slice(1) + marker],
      [prefix.slice(2) + '😀' + 'x'.repeat(limit), prefix.slice(2) + '😀' + marker],
    ]) {
      const body = type === 'text/html' ? '<p>' + text + '</p>' : text;
      globalThis.fetch = async (_url, options) => {
        assert.ok(options.headers['user-agent'].startsWith('DataForge-WebData-MCP/' + pkg.version + ' '));
        return new Response(body, { headers: { 'content-type': type } });
      };
      const result = await extractWebpageMarkdown('https://93.184.216.34/', { maxChars: limit });
      assert.equal(result.truncated, text.length > limit, type);
      assert.equal(result.charCount, expected.length, type);
      assert.equal(result.markdown, expected, type);
      assert.equal(result.wordCount, result.truncated ? 2 : 1, type);
    }
  }

  // JSON strings can contain markup, entities and significant whitespace.
  const data = {
    sample: "<title>Not a page title</title><a href='/demo'>A &amp; B</a>",
    type: 'Map<K, V>',
    text: 'keep  both spaces',
  };
  const json = JSON.stringify(data, null, 2);
  for (const type of ['Application/JSON; charset=UTF-8', 'application/ld+json', 'application/vnd.api+json', 'text/json']) {
    globalThis.fetch = async () => new Response(json, { headers: { 'content-type': type } });
    const result = await extractWebpageMarkdown('https://93.184.216.34/');
    assert.equal(result.markdown, json, type);
    assert.deepEqual(JSON.parse(result.markdown), data);
    assert.equal(result.contentType, type.toLowerCase());
    assert.equal(result.title, '');
    assert.deepEqual(result.links, []);
  }

  const longJson = JSON.stringify({ value: 'x'.repeat(limit) });
  globalThis.fetch = async () => new Response(longJson, { headers: { 'content-type': 'application/json' } });
  const clipped = await extractWebpageMarkdown('https://93.184.216.34/', { maxChars: limit, includeLinks: false });
  assert.equal(clipped.truncated, true);
  assert.equal(clipped.markdown, longJson.slice(0, prefix.length) + marker);
  assert.ok(!('links' in clipped));

  // Only the media type, not a parameter value, determines how to handle the body.
  globalThis.fetch = async () => new Response('<p>A &amp; B</p>', {
    headers: { 'content-type': 'text/html; profile="text/plain"' },
  });
  assert.equal((await extractWebpageMarkdown('https://93.184.216.34/')).markdown, 'A & B');
} finally {
  globalThis.fetch = originalFetch;
}

// 3. Unit-test SSRF IP blocklist directly
for (const badIp of ['127.0.0.1', '10.0.0.1', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '198.18.0.1', '::1', 'fe80::1', 'fc00::1', '::ffff:127.0.0.1', '::ffff:7f00:1']) {
  assert.equal(isBlockedIp(badIp), true, `Expected ${badIp} to be blocked`);
}
assert.equal(isBlockedIp('93.184.216.34'), false, 'Expected public IPv4 to be allowed');
await assert.rejects(() => assertPublicHttpUrl('file:///etc/passwd'), /non-HTTP/i);

// 4. Spawn stdio MCP server with NO APIFY_TOKEN (same environment as Glama / Docker inspectors)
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
    clientInfo: { name: 'smoke-test', version: pkg.version },
  });
  assert.equal(init.result.serverInfo.name, 'web-data-mcp-server');
  assert.equal(init.result.serverInfo.version, pkg.version);

  notify('notifications/initialized');

  const toolsRes = await request('tools/list');
  const tools = toolsRes.result.tools;
  assert.equal(tools.length, 10, `Expected 10 tools, got ${tools.length}`);

  const toolMap = new Map(tools.map((t) => [t.name, t]));
  for (const t of tools) {
    assert.ok(t.description && t.description.includes('Returns JSON:'), `Tool ${t.name} must document Returns JSON contract`);
  }

  // Verify fixed & expanded parameter schemas
  assert.ok(toolMap.get('search_youtube_and_comments').inputSchema.properties.videoUrls, 'Missing videoUrls');
  assert.ok(toolMap.get('search_youtube_and_comments').inputSchema.properties.country, 'Missing country');
  assert.ok(toolMap.get('search_youtube_and_comments').inputSchema.properties.language, 'Missing language');
  assert.ok(toolMap.get('search_google_ads_by_domain').inputSchema.properties.advertiserIds, 'Missing advertiserIds');
  assert.ok(toolMap.get('extract_website_contacts').inputSchema.properties.bulkDomainsText, 'Missing bulkDomainsText');
  assert.ok(toolMap.get('scrape_google_play_and_reviews').inputSchema.properties.maxRating, 'Missing maxRating');
  assert.ok(toolMap.get('extract_webpage_markdown'), 'Missing extract_webpage_markdown');

  const promptsRes = await request('prompts/list');
  assert.equal(promptsRes.result.prompts.length, 2, `Expected 2 prompts, got ${promptsRes.result.prompts.length}`);

  const resourcesRes = await request('resources/list');
  assert.equal(resourcesRes.result.resources.length, 1, `Expected 1 resource, got ${resourcesRes.result.resources.length}`);

  const catalogRes = await request('resources/read', { uri: 'webdata://catalog/endpoints' });
  const catalogData = JSON.parse(catalogRes.result.contents[0].text);
  assert.equal(catalogData.version, pkg.version);
  assert.deepEqual(catalogData.tools.map(t => t.tool).sort(), tools.map(t => t.name).sort());
  const remote = catalogData.tools.filter(t => t.actor);
  const config = JSON.parse(fs.readFileSync(path.join(rootDir, 'mcp-configs/cursor-and-claude.json'), 'utf8'));
  assert.deepEqual(Object.values(config.mcpServers).map(c => c.url).sort(), remote.map(t => t.remoteMcpUrl).sort());
  const actorList = remote.map(t => t.actor).sort();
  for (const url of [catalogData.unifiedRemoteMcpUrl, serverJson.remotes[0].url]) {
    assert.deepEqual(new URL(url).searchParams.get('tools').split(',').sort(), actorList);
  }

  // Apify tool without APIFY_TOKEN returns graceful guidance
  const unauthCall = await request('tools/call', {
    name: 'expand_google_autocomplete_keywords',
    arguments: { seedKeywords: ['ai agent'] },
  });
  assert.equal(unauthCall.result.isError, true);
  assert.match(unauthCall.result.content[0].text, /APIFY_TOKEN/);

  // Zero-token extract_webpage_markdown rejects SSRF URLs directly over MCP without needing APIFY_TOKEN
  for (const ssrfUrl of [
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://198.18.0.1/',
    'file:///etc/passwd',
  ]) {
    const ssrfRes = await request('tools/call', {
      name: 'extract_webpage_markdown',
      arguments: { url: ssrfUrl },
    });
    assert.equal(ssrfRes.result.isError, true, `Expected SSRF block for ${ssrfUrl}`);
    assert.match(ssrfRes.result.content[0].text, /Blocked/i, `Expected Blocked error message for ${ssrfUrl}`);
  }

  console.log(
    `[OK] web-data-mcp-server v${pkg.version} smoke passed: ${tools.length} tools, ${promptsRes.result.prompts.length} prompts, ${resourcesRes.result.resources.length} resource, HTML->Markdown generics, and 5/5 SSRF blocks verified.`,
  );
} finally {
  child.kill('SIGTERM');
}
