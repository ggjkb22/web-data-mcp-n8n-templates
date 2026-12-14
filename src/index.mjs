#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { extractWebpageMarkdown } from './webpage-markdown.mjs';

const SERVER_VERSION = '1.2.0';
const APIFY_API_BASE = 'https://api.apify.com/v2';
const CREATOR = 'furry_mead';

const REMOTE_CATALOG = [
  {
    tool: 'extract_webpage_markdown',
    actor: null,
    authRequired: false,
    remoteMcpUrl: null,
    pricingFreeTier: 'Free (local pure-HTTP, zero API token required)',
    pricingGoldTier: 'Free (local pure-HTTP, zero API token required)',
    storeUrl: `https://apify.com/${CREATOR}`,
  },
  {
    tool: 'expand_google_autocomplete_keywords',
    actor: `${CREATOR}/google-autocomplete-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--google-autocomplete-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.25 / 1,000 keywords',
    pricingGoldTier: '$0.18 / 1,000 keywords',
    storeUrl: `https://apify.com/${CREATOR}/google-autocomplete-scraper`,
  },
  {
    tool: 'search_google_news',
    actor: `${CREATOR}/google-news-rss-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--google-news-rss-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.40 / 1,000 articles',
    pricingGoldTier: '$0.28 / 1,000 articles',
    storeUrl: `https://apify.com/${CREATOR}/google-news-rss-scraper`,
  },
  {
    tool: 'scrape_shopify_store_products',
    actor: `${CREATOR}/shopify-store-products-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--shopify-store-products-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 products',
    pricingGoldTier: '$0.35 / 1,000 products',
    storeUrl: `https://apify.com/${CREATOR}/shopify-store-products-scraper`,
  },
  {
    tool: 'extract_website_contacts',
    actor: `${CREATOR}/website-contact-email-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--website-contact-email-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.80 / 1,000 domains',
    pricingGoldTier: '$0.56 / 1,000 domains',
    storeUrl: `https://apify.com/${CREATOR}/website-contact-email-scraper`,
  },
  {
    tool: 'search_google_ads_by_domain',
    actor: `${CREATOR}/google-ads-transparency-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp',
    pricingFreeTier: '$2.00 / 1,000 ads',
    pricingGoldTier: '$1.40 / 1,000 ads',
    storeUrl: `https://apify.com/${CREATOR}/google-ads-transparency-scraper`,
  },
  {
    tool: 'extract_youtube_transcript',
    actor: `${CREATOR}/youtube-transcript-extractor`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--youtube-transcript-extractor.apify.actor/mcp',
    pricingFreeTier: '$2.50 / 1,000 videos',
    pricingGoldTier: '$1.75 / 1,000 videos',
    storeUrl: `https://apify.com/${CREATOR}/youtube-transcript-extractor`,
  },
  {
    tool: 'search_app_store_and_reviews',
    actor: `${CREATOR}/apple-app-store-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--apple-app-store-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 reviews',
    pricingGoldTier: '$0.35 / 1,000 reviews',
    storeUrl: `https://apify.com/${CREATOR}/apple-app-store-scraper`,
  },
  {
    tool: 'scrape_google_play_and_reviews',
    actor: `${CREATOR}/google-play-store-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--google-play-store-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 reviews',
    pricingGoldTier: '$0.35 / 1,000 reviews',
    storeUrl: `https://apify.com/${CREATOR}/google-play-store-scraper`,
  },
  {
    tool: 'search_youtube_and_comments',
    actor: `${CREATOR}/youtube-search-comments-scraper`,
    authRequired: true,
    remoteMcpUrl: 'https://furry-mead--youtube-search-comments-scraper.apify.actor/mcp',
    pricingFreeTier: '$1.50 / 1k videos, $0.50 / 1k comments',
    pricingGoldTier: '$1.05 / 1k videos, $0.35 / 1k comments',
    storeUrl: `https://apify.com/${CREATOR}/youtube-search-comments-scraper`,
  },
];

function getApifyToken() {
  const token = (process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN || '').trim();
  return token.length > 0 ? token : null;
}

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

async function runApifyActor(actorSlug, input, timeoutSecs = 90) {
  const token = getApifyToken();
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text:
            'Missing APIFY_TOKEN environment variable. Set APIFY_TOKEN (or APIFY_API_TOKEN) using a free Apify account ($5/month free platform credit included) from https://console.apify.com/settings/integrations — or use the zero-token tool extract_webpage_markdown right away, or connect directly to the hosted Standby Streamable HTTP endpoint at https://furry-mead--' +
            actorSlug +
            '.apify.actor/mcp.',
        },
      ],
    };
  }

  const cleanInput = stripUndefined(input);
  const chargeCapParam =
    typeof cleanInput.maxTotalChargeUsd === 'number' && Number.isFinite(cleanInput.maxTotalChargeUsd)
      ? `&maxTotalChargeUsd=${encodeURIComponent(String(cleanInput.maxTotalChargeUsd))}`
      : '';
  const url = `${APIFY_API_BASE}/acts/${CREATOR}~${encodeURIComponent(actorSlug)}/run-sync-get-dataset-items?clean=true&format=json&timeout=${timeoutSecs}${chargeCapParam}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), (timeoutSecs + 15) * 1000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(cleanInput),
      signal: controller.signal,
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Apify Actor ${CREATOR}/${actorSlug} returned HTTP ${res.status}: ${text.slice(0, 500)}`,
          },
        ],
      };
    }

    let items;
    try {
      items = JSON.parse(text);
    } catch {
      items = text;
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              actor: `${CREATOR}/${actorSlug}`,
              count: Array.isArray(items) ? items.length : 1,
              items,
            },
            null,
            2,
          ),
        },
      ],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: `Failed calling ${CREATOR}/${actorSlug}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  } finally {
    clearTimeout(timer);
  }
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

const MAX_CHARGE_USD_FIELD = z
  .number()
  .min(0.0001)
  .max(1000)
  .optional()
  .describe('Optional hard USD spend cap for this Apify Actor run (e.g., 0.05)');

const server = new McpServer({
  name: 'web-data-mcp-server',
  version: SERVER_VERSION,
});

// 1. Zero-Token Local Webpage-to-Markdown Converter (SSRF-Hardened)
server.tool(
  'extract_webpage_markdown',
  'Fetch any public HTTP/HTTPS webpage directly (no APIFY_TOKEN required) and convert it into clean, LLM/RAG-ready Markdown with SSRF protection, 2 MB byte ceiling, and preserved code blocks. Returns JSON: { url, finalUrl, statusCode, contentType, title, description, canonicalUrl, language, wordCount, charCount, truncated, markdown, links? }.',
  {
    url: z
      .string()
      .min(1)
      .describe(
        'Public HTTP or HTTPS webpage URL to fetch and convert to Markdown (e.g., "https://example.com"). Private, loopback, link-local, and cloud metadata targets are blocked.',
      ),
    maxChars: z
      .number()
      .int()
      .min(500)
      .max(100_000)
      .default(30_000)
      .describe('Maximum Markdown length in characters before truncation (500–100000, default 30000)'),
    includeLinks: z
      .boolean()
      .default(true)
      .describe('Include deduplicated array of primary-content links ({ text, url }) alongside the Markdown body'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => {
    try {
      const result = await extractWebpageMarkdown(args.url, {
        maxChars: args.maxChars,
        includeLinks: args.includeLinks,
      });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `extract_webpage_markdown failed: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
      };
    }
  },
);

// 2. Google Autocomplete & Long-Tail SEO Keywords ($0.25/1k)
server.tool(
  'expand_google_autocomplete_keywords',
  'Expand seed SEO keywords via real-time Google Web, YouTube, News & Shopping autocomplete with buyer-intent QUESTIONS and A-Z alphabet modifiers ($0.25/1k keywords; $0 on empty suggestions). Returns JSON: { actor, count, items: [{ seedKeyword, suggestion, modifier, source, country, language, rank, scrapedAt }] }.',
  {
    seedKeywords: z
      .array(z.string().min(1))
      .min(1)
      .max(50)
      .describe('Seed keywords to expand (e.g., ["ai agent", "shopify seo"])'),
    source: z
      .enum(['web', 'youtube', 'news', 'shopping'])
      .default('web')
      .describe('Google autocomplete vertical: web, youtube, news, or shopping'),
    expansionMode: z
      .enum(['NONE', 'QUESTIONS', 'ALPHABET_AZ', 'BOTH'])
      .default('QUESTIONS')
      .describe('Modifier expansion mode: NONE, QUESTIONS (how/what/best/vs), ALPHABET_AZ (a-z), or BOTH'),
    country: z
      .string()
      .regex(/^[A-Za-z]{2}$/, 'Must be a 2-letter ISO country code')
      .default('US')
      .describe('2-letter ISO country code (e.g., US, GB, DE, JP)'),
    language: z
      .string()
      .min(2)
      .max(10)
      .default('en')
      .describe('Language code (e.g., en, es, de, ja, zh-CN)'),
    maxSuggestionsPerSeed: z
      .number()
      .int()
      .min(1)
      .max(500)
      .default(25)
      .describe('Maximum deduplicated keyword suggestions per seed (1–500, default 25)'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-autocomplete-scraper', args),
);

// 3. Google News Real-Time Monitor ($0.40/1k)
server.tool(
  'search_google_news',
  'Fetch deduplicated real-time Google News headlines, publishers, summaries, and ISO timestamps across 50+ countries with 1h/1d/7d/30d recency windows ($0.40/1k articles; $0 on empty results). Returns JSON: { actor, count, items: [{ query, title, url, publisher, publisherUrl, publishedAt, summary, country, language, scrapedAt }] }.',
  {
    queries: z
      .array(z.string().min(1))
      .min(1)
      .max(50)
      .describe('Keywords, company names, or boolean queries (e.g., ["OpenAI OR Anthropic", "AI agents"])'),
    country: z
      .string()
      .regex(/^[A-Za-z]{2}$/, 'Must be a 2-letter ISO country code')
      .default('US')
      .describe('2-letter ISO country code (e.g., US, GB, DE, BR)'),
    language: z
      .string()
      .min(2)
      .max(15)
      .optional()
      .describe('Optional BCP-47 language override (e.g., en-US, es-419, pt-BR, zh-CN, ja)'),
    timeWindow: z
      .enum(['ANY', '1h', '1d', '7d', '30d'])
      .default('7d')
      .describe('Publication recency filter: ANY, 1h, 1d, 7d, or 30d'),
    maxArticlesPerQuery: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(15)
      .describe('Maximum deduplicated articles per query (1–100, default 15)'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-news-rss-scraper', args),
);

// 4. Shopify Store Products, Prices & Stock ($0.50/1k)
server.tool(
  'scrape_shopify_store_products',
  'Extract full Shopify product catalogs, SKU variants, min/max prices, discount percentages, tags, and live stock availability from any public Shopify storefront ($0.50/1k products; $0 charged on non-Shopify domains). Returns JSON: { actor, count, items: [{ storeOrigin, productId, handle, title, vendor, productType, url, minPrice, maxPrice, compareAtPrice, discountPct, inStock, variantCount, variants, images, tags, scrapedAt }] }.',
  {
    storeUrls: z
      .array(z.string().min(1))
      .min(1)
      .max(50)
      .describe('Public Shopify store URLs or domains (e.g., ["https://www.allbirds.com"])'),
    collectionHandle: z
      .string()
      .min(1)
      .optional()
      .describe('Optional Shopify collection handle to scope extraction (e.g., "best-sellers")'),
    maxProductsPerStore: z
      .number()
      .int()
      .min(1)
      .max(2000)
      .default(20)
      .describe('Maximum products to extract per store (1–2000, default 20)'),
    onlyInStock: z
      .boolean()
      .default(false)
      .describe('When true, return only products with at least one in-stock variant'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('shopify-store-products-scraper', args),
);

// 5. B2B Website Contact, Email & Tech Stack Enricher ($0.80/1k)
server.tool(
  'extract_website_contacts',
  'Enrich B2B company websites with verified business emails (including Cloudflare data-cfemail decoding), phone numbers, LinkedIn/X/social profiles, contact form URLs, and 33+ detected tech stack signals ($0.80/1k domains; $0 when no contacts or signals found). Supply urls, bulkDomainsText, or both. Returns JSON: { actor, count, items: [{ domain, startUrl, primaryEmail, emails, phones, socialLinks, contactPageUrls, techStack, pagesVisited, scrapedAt }] }.',
  {
    urls: z
      .array(z.string().min(1))
      .max(200)
      .optional()
      .describe('Company domains or URLs (e.g., ["https://apify.com", "https://www.shopify.com"]). Provide urls and/or bulkDomainsText.'),
    bulkDomainsText: z
      .string()
      .optional()
      .describe('Optional newline- or comma-separated bulk list of company domains/URLs merged with urls'),
    maxPagesPerDomain: z
      .number()
      .int()
      .min(1)
      .max(8)
      .default(3)
      .describe('Maximum subpages (/contact, /about, /team) to inspect per domain (1–8, default 3)'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => {
    const hasUrls = Array.isArray(args.urls) && args.urls.length > 0;
    const hasBulk = typeof args.bulkDomainsText === 'string' && args.bulkDomainsText.trim().length > 0;
    return runApifyActor('website-contact-email-scraper', {
      urls: hasUrls ? args.urls : hasBulk ? [] : ['https://apify.com'],
      bulkDomainsText: args.bulkDomainsText,
      maxPagesPerDomain: args.maxPagesPerDomain,
      maxTotalChargeUsd: args.maxTotalChargeUsd,
    });
  },
);

// 6. Google Ads Transparency Center Scraper ($2.00/1k ads)
server.tool(
  'search_google_ads_by_domain',
  'Extract active Google Search, Display, and YouTube ad creatives, ad copy, advertiser legal names, and landing pages from Google Ads Transparency Center ($2.00/1k ads; +$3.00/1k when enrichDetails=true; $0 on advertisers with no ads). Supply domains, advertiserNames, and/or advertiserIds (AR...). Returns JSON: { actor, count, items: [{ creativeId, advertiserId, advertiserName, domain, format, adText, landingPageUrl, imageUrl, youtubeVideoUrl, region, firstShownAt, lastShownAt, scrapedAt }] }.',
  {
    domains: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('Advertiser domains (e.g., ["shopify.com"]). Optional if advertiserNames or advertiserIds are provided.'),
    advertiserNames: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('Optional brand or legal advertiser names to resolve in Ads Transparency Center'),
    advertiserIds: z
      .array(z.string().regex(/^AR\d+$/, 'Must be a Google Ads Transparency advertiser ID like AR12345678901234567890'))
      .max(50)
      .optional()
      .describe('Optional Google Ads Transparency advertiser IDs (format: AR followed by digits)'),
    region: z
      .string()
      .min(2)
      .max(3)
      .default('US')
      .describe('Target 2-letter ISO country code (e.g., US, GB, DE) or "ALL"'),
    adFormat: z
      .enum(['ALL', 'TEXT', 'IMAGE', 'VIDEO'])
      .default('ALL')
      .describe('Ad creative format filter: ALL, TEXT, IMAGE, or VIDEO'),
    maxAdsPerTarget: z
      .number()
      .int()
      .min(1)
      .max(500)
      .default(15)
      .describe('Maximum ads to extract per domain/advertiser target (1–500, default 15)'),
    enrichDetails: z
      .boolean()
      .default(false)
      .describe('When true, performs deep per-creative lookup for full ad copy, YouTube video link, and regional impressions'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => {
    const hasDomains = Array.isArray(args.domains) && args.domains.length > 0;
    const hasNames = Array.isArray(args.advertiserNames) && args.advertiserNames.length > 0;
    const hasIds = Array.isArray(args.advertiserIds) && args.advertiserIds.length > 0;
    return runApifyActor('google-ads-transparency-scraper', {
      domains: hasDomains ? args.domains : hasNames || hasIds ? [] : ['shopify.com'],
      advertiserNames: hasNames ? args.advertiserNames : undefined,
      advertiserIds: hasIds ? args.advertiserIds : undefined,
      region: args.region,
      adFormat: args.adFormat,
      maxAdsPerTarget: args.maxAdsPerTarget,
      enrichDetails: args.enrichDetails,
      maxTotalChargeUsd: args.maxTotalChargeUsd,
    });
  },
);

// 7. YouTube & Shorts Transcript Extractor ($2.50/1k videos)
server.tool(
  'extract_youtube_transcript',
  'Extract clean multilingual spoken transcripts and millisecond-accurate timestamps from YouTube videos and Shorts (<15 KB/video; $2.50/1k videos; $0 charged on private or captionless videos). Returns JSON: { actor, count, items: [{ videoId, videoUrl, isShortsInput, title, channelName, durationSeconds, viewCount, languageCode, languageName, isAutoGenerated, availableLanguages, segmentCount, wordCount, fullText, segments, scrapedAt }] }.',
  {
    videoUrls: z
      .array(z.string().min(1))
      .min(1)
      .max(100)
      .describe('YouTube watch URLs, Shorts URLs, youtu.be links, or 11-character video IDs'),
    preferredLanguage: z
      .string()
      .min(2)
      .max(15)
      .default('en')
      .describe('Preferred ISO language code (e.g., en, es, zh-Hans, ja, de, fr, or "auto")'),
    fallbackToAnyLanguage: z
      .boolean()
      .default(true)
      .describe('Fall back to the primary available subtitle track if preferredLanguage is absent'),
    translateToLanguage: z
      .string()
      .min(2)
      .max(15)
      .optional()
      .describe('Optional target language code to select native or auto-translated captions into'),
    includeSegments: z
      .boolean()
      .default(true)
      .describe('Include millisecond timestamped segments array alongside merged fullText'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('youtube-transcript-extractor', args),
);

// 8. Apple App Store & Reviews Pain-Point NLP ($0.50/1k reviews)
server.tool(
  'search_app_store_and_reviews',
  'Search Apple App Store iOS apps and extract 1–5 star customer reviews enriched with sentiment polarity and 10 product pain-point NLP tags ($0.50/1k reviews; $0 on empty results). Supply appIdsOrUrls, searchTerms, or both. Returns JSON: { actor, count, items: [{ recordType, appId, appName, developer, rating, reviewId, author, title, text, sentiment, painPoints, version, publishedAt, scrapedAt }] }.',
  {
    appIdsOrUrls: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('Apple App Store URLs or numeric App IDs (e.g., ["389801252"]). Optional if searchTerms is provided.'),
    searchTerms: z
      .array(z.string().min(1))
      .max(25)
      .optional()
      .describe('Optional App Store ASO keyword searches (e.g., ["ai note taker"])'),
    country: z
      .string()
      .regex(/^[A-Za-z]{2}$/, 'Must be a 2-letter ISO storefront country code')
      .default('us')
      .describe('2-letter ISO App Store storefront country code (e.g., us, gb, de, jp)'),
    includeReviews: z
      .boolean()
      .default(true)
      .describe('Fetch customer reviews enriched with sentiment and 10 pain-point NLP tags'),
    maxAppsPerSearch: z
      .number()
      .int()
      .min(1)
      .max(50)
      .default(5)
      .describe('Maximum apps to inspect per search term (1–50, default 5)'),
    maxReviewsPerApp: z
      .number()
      .int()
      .min(1)
      .max(2000)
      .default(25)
      .describe('Maximum reviews to extract per app (1–2000, default 25)'),
    reviewSortBy: z
      .enum(['mostRecent', 'mostHelpful'])
      .default('mostRecent')
      .describe('Review sort order: mostRecent or mostHelpful'),
    minRating: z
      .number()
      .int()
      .min(1)
      .max(5)
      .optional()
      .describe('Optional minimum star rating filter (1–5)'),
    maxRating: z
      .number()
      .int()
      .min(1)
      .max(5)
      .optional()
      .describe('Optional maximum star rating filter (set to 3 to mine negative pain-point reviews)'),
    onlyWithPainPoints: z
      .boolean()
      .default(false)
      .describe('When true, return only reviews tagged with actionable product pain points'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('apple-app-store-scraper', args),
);

// 9. Google Play Store & Reviews Pain-Point NLP ($0.50/1k reviews)
server.tool(
  'scrape_google_play_and_reviews',
  'Extract Google Play Android app metadata, install counts, ASO search results, and paginated customer reviews enriched with sentiment polarity and 10 pain-point NLP tags ($0.50/1k reviews; $0 on empty results). Supply appIdsOrUrls, searchTerms, or both. Returns JSON: { actor, count, items: [{ recordType, appId, title, developer, installs, rating, reviewId, author, score, text, sentiment, painPoints, thumbsUpCount, publishedAt, scrapedAt }] }.',
  {
    appIdsOrUrls: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('Google Play URLs or Android package IDs (e.g., ["com.instagram.android"]). Optional if searchTerms is provided.'),
    searchTerms: z
      .array(z.string().min(1))
      .max(25)
      .optional()
      .describe('Optional Android ASO search keywords'),
    country: z
      .string()
      .regex(/^[A-Za-z]{2}$/, 'Must be a 2-letter ISO country code')
      .default('US')
      .describe('2-letter ISO country code (e.g., US, GB, DE, IN)'),
    language: z
      .string()
      .min(2)
      .max(10)
      .default('en')
      .describe('Language code (e.g., en, es, de, ja)'),
    includeReviews: z
      .boolean()
      .default(true)
      .describe('Fetch paginated user reviews with sentiment & pain-point NLP tags'),
    maxAppsPerSearch: z
      .number()
      .int()
      .min(1)
      .max(50)
      .default(5)
      .describe('Maximum apps to inspect per search term (1–50, default 5)'),
    maxReviewsPerApp: z
      .number()
      .int()
      .min(1)
      .max(2000)
      .default(25)
      .describe('Maximum reviews per app (1–2000, default 25)'),
    reviewSortBy: z
      .enum(['newest', 'mostRelevant'])
      .default('newest')
      .describe('Review sort order: newest or mostRelevant'),
    minRating: z
      .number()
      .int()
      .min(1)
      .max(5)
      .optional()
      .describe('Optional minimum star rating filter (1–5)'),
    maxRating: z
      .number()
      .int()
      .min(1)
      .max(5)
      .optional()
      .describe('Optional maximum star rating filter (set to 3 to mine negative pain-point reviews)'),
    onlyWithPainPoints: z
      .boolean()
      .default(false)
      .describe('When true, return only reviews tagged with actionable pain points'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-play-store-scraper', args),
);

// 10. YouTube Search & Comments Scraper ($1.50/1k videos, $0.50/1k comments)
server.tool(
  'search_youtube_and_comments',
  'Search YouTube videos by keyword and/or extract paginated viewer comments, like counts, and reply counts without YouTube Data API quotas ($1.50/1k videos, $0.50/1k comments; $0 on empty results). Supply searchQueries, videoUrls, or both. Returns JSON: { actor, count, items: [{ recordType, videoId, videoUrl, title?, channelName, viewCountText?, publishedTimeText?, commentId?, text?, likeCountText?, replyCount?, scrapedAt }] }.',
  {
    searchQueries: z
      .array(z.string().min(1))
      .max(25)
      .optional()
      .describe('YouTube search keywords (e.g., ["ai agents tutorial"]). Optional if videoUrls is provided.'),
    videoUrls: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('YouTube watch URLs, Shorts URLs, or 11-character video IDs to extract viewer comments from'),
    videoUrlsForComments: z
      .array(z.string().min(1))
      .max(50)
      .optional()
      .describe('Deprecated alias for videoUrls; automatically merged into videoUrls for backward compatibility'),
    maxVideosPerQuery: z
      .number()
      .int()
      .min(1)
      .max(200)
      .default(10)
      .describe('Maximum videos to extract per search query (1–200, default 10)'),
    maxCommentsPerVideo: z
      .number()
      .int()
      .min(1)
      .max(1000)
      .default(20)
      .describe('Maximum viewer comments to extract per video URL (1–1000, default 20)'),
    country: z
      .string()
      .regex(/^[A-Za-z]{2}$/, 'Must be a 2-letter ISO country code')
      .default('US')
      .describe('2-letter ISO country code for localized YouTube results (e.g., US, GB, JP)'),
    language: z
      .string()
      .min(2)
      .max(10)
      .default('en')
      .describe('Language code for YouTube UI metadata (e.g., en, es, ja)'),
    maxTotalChargeUsd: MAX_CHARGE_USD_FIELD,
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => {
    const mergedVideoUrls = Array.from(
      new Set([...(args.videoUrls ?? []), ...(args.videoUrlsForComments ?? [])]),
    );
    const hasQueries = Array.isArray(args.searchQueries) && args.searchQueries.length > 0;
    const hasVideos = mergedVideoUrls.length > 0;
    return runApifyActor('youtube-search-comments-scraper', {
      searchQueries: hasQueries ? args.searchQueries : hasVideos ? [] : ['AI agents tutorial'],
      videoUrls: mergedVideoUrls,
      maxVideosPerQuery: args.maxVideosPerQuery,
      maxCommentsPerVideo: args.maxCommentsPerVideo,
      country: args.country,
      language: args.language,
      maxTotalChargeUsd: args.maxTotalChargeUsd,
    });
  },
);

// Prompts for guided AI agent workflows
server.prompt(
  'competitor-intelligence-brief',
  'Generate a multi-source competitor intelligence report using Google Ads Transparency, Google News, Shopify catalog pricing, and direct webpage Markdown extraction.',
  {
    domain: z.string().describe('Competitor domain (e.g., allbirds.com or shopify.com)'),
    brandName: z.string().describe('Competitor brand name for news monitoring'),
  },
  ({ domain, brandName }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Run a concise competitive intelligence audit for ${brandName} (${domain}):`,
            `1. Call extract_webpage_markdown on "https://${domain}" to capture homepage positioning and messaging (zero API token required).`,
            `2. Call search_google_ads_by_domain with domains: ["${domain}"] to inspect active ad formats and messaging.`,
            `3. Call search_google_news with queries: ["${brandName}"], timeWindow: "7d" for recent press & launches.`,
            `4. If it is an e-commerce store, call scrape_shopify_store_products with storeUrls: ["https://${domain}"] to benchmark pricing & discounts.`,
            `5. Summarize positioning, active ad angles, pricing strategy, and top opportunities in a markdown table.`,
          ].join('\n'),
        },
      },
    ],
  }),
);

server.prompt(
  'b2b-lead-enrichment-workflow',
  'Enrich target B2B domains with verified contact emails, social profiles, tech stack signals, and recent company news.',
  {
    domains: z.string().describe('Comma-separated list of company domains (e.g., apify.com, shopify.com)'),
  },
  ({ domains }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Enrich these B2B prospect domains: ${domains}`,
            `1. Call extract_website_contacts with bulkDomainsText to retrieve primaryEmail, emails, LinkedIn/X handles, and detected techStack.`,
            `2. Call search_google_news (timeWindow: "30d") on each company name to find personalization hooks (funding, product launches, hiring).`,
            `3. Output a structured outreach table with Domain, Primary Email, LinkedIn, Key Tech Stack, and Personalization Hook.`,
          ].join('\n'),
        },
      },
    ],
  }),
);

// Resource exposing direct Streamable HTTP Standby endpoints & transparent pricing
server.resource(
  'remote-endpoints-catalog',
  'webdata://catalog/endpoints',
  {
    description:
      'Catalog of all 10 DataForge Labs MCP tools (1 zero-credential local Markdown tool + 9 hosted Apify Standby Streamable HTTP /mcp endpoints with Pay-Per-Event pricing).',
    mimeType: 'application/json',
  },
  async () => ({
    contents: [
      {
        uri: 'webdata://catalog/endpoints',
        mimeType: 'application/json',
        text: JSON.stringify(
          {
            provider: 'DataForge Labs',
            version: SERVER_VERSION,
            creatorProfile: `https://apify.com/${CREATOR}`,
            unifiedRemoteMcpUrl: `https://mcp.apify.com/?tools=${REMOTE_CATALOG.filter((c) => c.actor)
              .map((c) => c.actor)
              .join(',')}`,
            tools: REMOTE_CATALOG,
          },
          null,
          2,
        ),
      },
    ],
  }),
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[web-data-mcp-server] Fatal error:', err);
  process.exit(1);
});
