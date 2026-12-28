import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../n8n-templates/', import.meta.url);
const workflows = new Map();
const webhooks = new Set();

// Execute repository Code nodes with the parts of the n8n runtime used by the templates.
function execute(node, rows, state = {}) {
  const items = rows.map(json => ({ json }));
  const run = new Function('$input', '$getWorkflowStaticData', node.parameters.jsCode);
  const result = run({ all: () => items, first: () => items[0] }, scope => {
    assert.equal(scope, 'node');
    return state;
  });
  assert.equal(result.length, 1);
  return result[0].json;
}

for (const name of readdirSync(root).filter(f => f.endsWith('.json'))) {
  const flow = JSON.parse(readFileSync(new URL(name, root), 'utf8'));
  const { nodes, connections } = flow;
  assert.equal(flow.active, false);
  assert.equal(new Set(nodes.map(n => n.id)).size, nodes.length);
  assert.equal(new Set(nodes.map(n => n.name)).size, nodes.length);
  for (const [i, node] of nodes.slice(0, -1).entries()) {
    assert.deepEqual(connections[node.name].main, [[{ node: nodes[i+1].name, type: 'main', index: 0 }]]);
  }
  const http = nodes.at(-2);
  assert.equal(http.type, 'n8n-nodes-base.httpRequest');
  assert.equal(http.alwaysOutputData, true);
  const p = http.parameters;
  const url = new URL(p.url);
  assert.equal(url.origin, 'https://api.apify.com');
  const [, slug] = url.pathname.match(/^\/v2\/acts\/furry_mead~([a-z-]+)\/run-sync-get-dataset-items$/);
  assert.equal(url.searchParams.get('maxTotalChargeUsd'), '0.05');
  assert.equal(p.authentication, 'genericCredentialType');
  assert.equal(p.genericAuthType, 'httpHeaderAuth');
  assert.equal(p.headerParameters, undefined);
  assert.equal(p.method, 'POST');
  assert.equal(p.specifyBody, 'json');
  const trigger = nodes[0];
  if (trigger.type === 'n8n-nodes-base.webhook') {
    assert.equal(trigger.parameters.authentication, 'headerAuth');
    assert.ok(!webhooks.has(trigger.parameters.path));
    webhooks.add(trigger.parameters.path);
    assert.equal(p.jsonBody, '={{ JSON.stringify($json) }}');
    const validate = body => execute(nodes[1], [{ body }]);
    assert.throws(() => validate({}), /Provide/);
    const field = slug.startsWith('youtube') ? 'videoUrl' : slug.startsWith('website') ? 'urls' : 'seedKeywords';
    const single = field === 'videoUrl';
    assert.throws(() => validate({ [field]: single ? '  ' : ['  '] }), /Provide/);
    assert.throws(() => validate({ [field]: single ? ['one'] : 'one' }), /Provide/);
    const input = validate({ [field]: single ? ' abc12345678 ' : [' test ', 'test'], maxTotalChargeUsd: 999 });
    assert.deepEqual(input[single ? 'videoUrls' : field], [single ? 'abc12345678' : 'test']);
    assert.equal(input.maxTotalChargeUsd, undefined);
  } else {
    assert.equal(trigger.type, 'n8n-nodes-base.scheduleTrigger');
    assert.ok(Object.keys(JSON.parse(p.jsonBody)).length);
  }
  assert.equal(nodes.at(-1).type, 'n8n-nodes-base.code');
  const summarize = (rows, state) => execute(nodes.at(-1), rows, state);
  summarize([{}]); // n8n's Always Output Data placeholder for an empty dataset
  workflows.set(slug, summarize);
}
assert.equal(workflows.size, 9);
assert.equal(webhooks.size, 4);

const state = {};
const shop = workflows.get('shopify-store-products-scraper');
const item = { storeDomain: 'one.example', productId: '1', title: 'Socks', productUrl: 'https://one.example/socks' };
const first = shop([{ ...item, priceMin: 20, inStock: false }], state);
assert.equal(first.outOfStockCount, 1);
assert.deepEqual(first.stockouts, []);
assert.equal(shop([{}], state).totalTracked, 0);
const next = shop([
  { ...item, inStock: true, priceMin: 15, compareAtPriceMax: 20, discountPct: 25 },
  { ...item, storeDomain: 'two.example', inStock: true, priceMin: 10 },
], state);
assert.equal(next.restocks.length, 1);
assert.equal(next.priceDrops.length, 1);
assert.equal(next.priceDrops[0].previousPrice, 20);
assert.equal(next.topDeals[0].minPrice, 15);
assert.equal(next.topDeals[0].compareAtPrice, 20);
assert.equal(next.topDeals[0].discountPct, 25);
assert.equal(shop([{ ...item, inStock: false, priceMin: null }], state).stockouts.length, 1);

const article = { guid: 'a', headline: 'News', googleNewsUrl: 'https://news.google.com/a' };
const news = workflows.get('google-news-rss-scraper')([article, article, { guid: 'b', publishedAt: '2026-01-01' }]);
assert.equal(news.count, 2);
assert.equal(news.articles[1].url, article.googleNewsUrl);
const digest = workflows.get('google-news-rss-scraper');
const url = 'https://news.example.org/story';
const old = { googleNewsUrl: url, query: 'shop', publisher: 'Example', headline: 'Original', publishedAt: '2026-12-25' };
const latest = { guid: 'story', query: 'checkout', title: 'Latest', publishedAt: '2026-12-27' };
const bridge = { ...old, guid: 'story', query: 'commerce', publishedAt: '2026-12-26' };
for (const rows of [[old, latest, bridge], [bridge, latest, old], [latest, old, bridge]]) {
  const result = digest([...rows, { ...bridge, guid: 'other-id', publishedAt: 'invalid' }]);
  assert.equal(result.count, 1, 'A shared GUID or URL should join article versions across queries');
  const [story] = result.articles;
  assert.equal(story.headline, 'Latest');
  assert.equal(story.publishedAt, latest.publishedAt);
  assert.equal(story.url, url);
  assert.equal(story.publisher, 'Example');
  assert.equal(story.query, rows[0].query);
  assert.deepEqual(story.matchedQueries.slice().sort(), ['checkout', 'commerce', 'shop']);
}
const distinct = digest([
  { guid: 'only-guid', title: 'News', publishedAt: 'invalid' },
  { googleNewsUrl: 'only-guid', title: 'News', publishedAt: '2026-01-01' },
  { guid: '   ', googleNewsUrl: '' },
]);
assert.equal(distinct.count, 2);
assert.equal(distinct.articles[0].url, 'only-guid');
assert.deepEqual(distinct.articles[0].matchedQueries, []);
assert.deepEqual(digest([{}]), { count: 0, articles: [] });

const review = { recordType: 'review', content: 'Slow', painPointTags: ['speed'], thumbsUpCount: 3 };
const reviews = [{ recordType: 'app' }, review, { ...review, developerReplyText: 'Fixed' }];
const play = workflows.get('google-play-store-scraper')(reviews);
assert.equal(play.unansweredCount, 1);
assert.deepEqual(play.topPainPoints, [['speed', 2]]);
assert.equal(play.priorityReviews[0].votes, 3);
assert.equal(workflows.get('apple-app-store-scraper')(reviews).totalPainReviews, 2);
const questions = workflows.get('youtube-search-comments-scraper')([
  { recordType: 'comment', text: 'Thanks' },
  { recordType: 'comment', text: 'When?', replyCount: 1, videoId: 'v', commentId: 'a' },
  { recordType: 'comment', text: '如何使用？', replyCount: 3, videoId: 'v', commentId: 'b' },
]);
assert.equal(questions.commentCount, 3);
assert.equal(questions.questionCount, 2);
assert.match(questions.topQuestions[0].url, /lc=b$/);
const transcript = workflows.get('youtube-transcript-extractor');
for (const row of [{}, { fullText: '  \n ' }, { fullText: null }]) {
  const empty = transcript([row]);
  assert.equal(empty.llmPrompt, null);
  assert.equal(empty.wordCount, 0);
  assert.equal(empty.truncated, false);
}
const untitled = transcript([{ fullText: 'hello there' }]);
assert.equal(untitled.wordCount, 2);
assert.doesNotMatch(untitled.llmPrompt, /undefined|null/);
assert.ok(untitled.llmPrompt.endsWith('hello there'));
const exactText = 'x'.repeat(11998) + '😀';
const exact = transcript([{ fullText: exactText, title: 'Demo' }]);
assert.equal(exact.truncated, false);
assert.ok(exact.llmPrompt.includes('"Demo"'));
assert.ok(exact.llmPrompt.endsWith(exactText));
const excerpt = transcript([{ fullText: 'x'.repeat(11999) + '😀 more', wordCount: 42, videoId: 'v' }]);
assert.equal(excerpt.truncated, true);
assert.equal(excerpt.wordCount, 42);
assert.equal(excerpt.videoId, 'v');
assert.match(excerpt.llmPrompt, /excerpt/i);
assert.equal(excerpt.llmPrompt.split('\n\n').at(-1), 'x'.repeat(11999));
const over = transcript([{ fullText: exactText + '!' }]);
assert.equal(over.truncated, true);
assert.ok(over.llmPrompt.endsWith(exactText));
assert.equal(workflows.get('website-contact-email-scraper')([{ domain: 'example.org' }]).count, 1);
assert.equal(workflows.get('google-ads-transparency-scraper')([{ creativeId: 'ad' }]).count, 1);
assert.deepEqual(workflows.get('google-autocomplete-scraper')([{ suggestion: 'n8n' }]).clusters.direct, ['n8n']);
console.log('[OK] 9 n8n graphs, 4 webhook validators, empty datasets, and sample outputs (offline).');
