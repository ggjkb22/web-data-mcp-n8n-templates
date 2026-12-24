import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'contract-tests', version: '1' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [
    '--import', new URL('./mock-apify.mjs', import.meta.url).href,
    fileURLToPath(new URL('../src/index.mjs', import.meta.url)),
  ],
  env: { APIFY_TOKEN: 'offline-test' },
});
const call = (name, args) => client.callTool({ name, arguments: args });

async function send(name, args, slug) {
  const result = await call(name, { ...args, maxTotalChargeUsd: 0.05 });
  assert.ok(!result.isError, result.content[0].text);
  const { actor, count, items: [request] } = JSON.parse(result.content[0].text);
  assert.equal(count, 1);
  assert.equal(actor, 'furry_mead/' + slug);
  const url = new URL(request.url);
  assert.equal(url.origin, 'https://api.apify.com');
  assert.equal(url.pathname, '/v2/acts/furry_mead~' + slug + '/run-sync-get-dataset-items');
  assert.equal(request.method, 'POST');
  assert.equal(request.authenticated, true);
  assert.equal(url.searchParams.get('maxTotalChargeUsd'), '0.05');
  assert.equal(request.input.maxTotalChargeUsd, 0.05);
  return request.input;
}

const apple = 'search_app_store_and_reviews';
const play = 'scrape_google_play_and_reviews';
const youtube = 'search_youtube_and_comments';
const ads = 'search_google_ads_by_domain';
const contacts = 'extract_website_contacts';
const news = 'search_google_news';
const searchTerms = ['notes'];

try {
  await client.connect(transport);
  for (const [name, args] of [
    ...[apple, play, youtube, ads, contacts].map(name => [name, {}]),
    [apple, { searchTerms, minRating: 4, maxRating: 2 }],
    [play, { searchTerms, maxAppsPerSearch: 31 }],
    [youtube, { searchQueries: ['tutorial'], maxCommentsPerVideo: 501 }],
    [youtube, { videoUrls: Array.from({ length: 50 }, (_, i) => String(i)), videoUrlsForComments: ['more'] }],
    [ads, { domains: ['  '] }],
    [contacts, { urls: [], bulkDomainsText: ' , ' }],
    [news, { queries: ['  '] }],
  ]) {
    const response = await call(name, args);
    assert.equal(response.isError, true, name + ' must reject invalid input before sending');
  }

  const ios = await send(apple, { searchTerms }, 'apple-app-store-scraper');
  assert.equal(ios.reviewSortBy, 'mostrecent');
  assert.equal(ios.appIdsOrUrls, undefined);
  const helpful = await send(apple, { searchTerms, reviewSortBy: 'mostHelpful' }, 'apple-app-store-scraper');
  assert.equal(helpful.reviewSortBy, 'mosthelpful');
  const android = await send(play, { searchTerms, reviewSortBy: 'mostRelevant' }, 'google-play-store-scraper');
  assert.equal(android.reviewSortBy, 'relevant');

  const ad = await send(ads, { advertiserIds: ['AR123'] }, 'google-ads-transparency-scraper');
  assert.deepEqual(ad.domains, []);
  assert.deepEqual(ad.advertiserIds, ['AR123']);
  const companies = await send(contacts, { bulkDomainsText: 'example.org' }, 'website-contact-email-scraper');
  assert.deepEqual(companies.urls, []);
  const video = await send(youtube, {
    videoUrls: ['abc12345678'], videoUrlsForComments: ['abc12345678', 'xyz12345678'],
  }, 'youtube-search-comments-scraper');
  assert.deepEqual(video.videoUrls, ['abc12345678', 'xyz12345678']);
  assert.deepEqual(video.searchQueries, []);
  assert.equal(video.videoUrlsForComments, undefined);

  await send('extract_youtube_transcript', { videoUrls: ['abc12345678'] }, 'youtube-transcript-extractor');
  await send('scrape_shopify_store_products', { storeUrls: ['example.org'] }, 'shopify-store-products-scraper');
  await send('expand_google_autocomplete_keywords', { seedKeywords: ['tools'] }, 'google-autocomplete-scraper');
  await send(news, { queries: ['n8n'] }, 'google-news-rss-scraper');
  const empty = await call(news, { queries: ['empty'] });
  assert.equal(JSON.parse(empty.content[0].text).count, 0);
  for (const [query, pattern] of [['malformed', /invalid JSON/], ['unexpected', /dataset array/], ['failed', /503/]]) {
    const error = await call(news, { queries: [query] });
    assert.equal(error.isError, true);
    assert.match(error.content[0].text, pattern);
  }
  console.log('[OK] 9 Actor request mappings, input checks, charge caps and dataset handling (offline).');
} finally {
  await client.close();
}
