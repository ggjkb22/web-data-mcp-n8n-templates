#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const APIFY_API_BASE = 'https://api.apify.com/v2';
const CREATOR = 'furry_mead';

const REMOTE_CATALOG = [
  {
    tool: 'expand_google_autocomplete_keywords',
    actor: `${CREATOR}/google-autocomplete-scraper`,
    remoteMcpUrl: 'https://furry-mead--google-autocomplete-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.25 / 1,000 keywords',
    pricingGoldTier: '$0.18 / 1,000 keywords',
    storeUrl: `https://apify.com/${CREATOR}/google-autocomplete-scraper`,
  },
  {
    tool: 'search_google_news',
    actor: `${CREATOR}/google-news-rss-scraper`,
    remoteMcpUrl: 'https://furry-mead--google-news-rss-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.40 / 1,000 articles',
    pricingGoldTier: '$0.28 / 1,000 articles',
    storeUrl: `https://apify.com/${CREATOR}/google-news-rss-scraper`,
  },
  {
    tool: 'scrape_shopify_store_products',
    actor: `${CREATOR}/shopify-store-products-scraper`,
    remoteMcpUrl: 'https://furry-mead--shopify-store-products-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 products',
    pricingGoldTier: '$0.35 / 1,000 products',
    storeUrl: `https://apify.com/${CREATOR}/shopify-store-products-scraper`,
  },
  {
    tool: 'extract_website_contacts',
    actor: `${CREATOR}/website-contact-email-scraper`,
    remoteMcpUrl: 'https://furry-mead--website-contact-email-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.80 / 1,000 domains',
    pricingGoldTier: '$0.56 / 1,000 domains',
    storeUrl: `https://apify.com/${CREATOR}/website-contact-email-scraper`,
  },
  {
    tool: 'search_google_ads_by_domain',
    actor: `${CREATOR}/google-ads-transparency-scraper`,
    remoteMcpUrl: 'https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp',
    pricingFreeTier: '$2.00 / 1,000 ads',
    pricingGoldTier: '$1.40 / 1,000 ads',
    storeUrl: `https://apify.com/${CREATOR}/google-ads-transparency-scraper`,
  },
  {
    tool: 'extract_youtube_transcript',
    actor: `${CREATOR}/youtube-transcript-extractor`,
    remoteMcpUrl: 'https://furry-mead--youtube-transcript-extractor.apify.actor/mcp',
    pricingFreeTier: '$2.50 / 1,000 videos',
    pricingGoldTier: '$1.75 / 1,000 videos',
    storeUrl: `https://apify.com/${CREATOR}/youtube-transcript-extractor`,
  },
  {
    tool: 'search_app_store_and_reviews',
    actor: `${CREATOR}/apple-app-store-scraper`,
    remoteMcpUrl: 'https://furry-mead--apple-app-store-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 reviews',
    pricingGoldTier: '$0.35 / 1,000 reviews',
    storeUrl: `https://apify.com/${CREATOR}/apple-app-store-scraper`,
  },
  {
    tool: 'scrape_google_play_and_reviews',
    actor: `${CREATOR}/google-play-store-scraper`,
    remoteMcpUrl: 'https://furry-mead--google-play-store-scraper.apify.actor/mcp',
    pricingFreeTier: '$0.50 / 1,000 reviews',
    pricingGoldTier: '$0.35 / 1,000 reviews',
    storeUrl: `https://apify.com/${CREATOR}/google-play-store-scraper`,
  },
  {
    tool: 'search_youtube_and_comments',
    actor: `${CREATOR}/youtube-search-comments-scraper`,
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

async function runApifyActor(actorSlug, input, timeoutSecs = 90) {
  const token = getApifyToken();
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text:
            'Missing APIFY_TOKEN environment variable. Set APIFY_TOKEN (or APIFY_API_TOKEN) using a free Apify account ($5/month free platform credit included) from https://console.apify.com/settings/integrations — or connect directly to the hosted Standby Streamable HTTP endpoint at https://furry-mead--' +
            actorSlug +
            '.apify.actor/mcp.',
        },
      ],
    };
  }

  const url = `${APIFY_API_BASE}/acts/${CREATOR}~${encodeURIComponent(actorSlug)}/run-sync-get-dataset-items?clean=true&format=json&timeout=${timeoutSecs}`;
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
      body: JSON.stringify(input),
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

const server = new McpServer({
  name: 'web-data-mcp-server',
  version: '1.1.0',
});

// 1. Google Autocomplete & Long-Tail SEO Keywords ($0.25/1k)
server.tool(
  'expand_google_autocomplete_keywords',
  'Expand seed SEO keywords via real-time Google Web, YouTube, News & Shopping autocomplete with buyer-intent QUESTIONS and A-Z alphabet modifiers ($0.25/1k, deduped).',
  {
    seedKeywords: z.array(z.string().min(1)).min(1).describe('Seed keywords to expand (e.g., ["ai agent", "shopify"])'),
    source: z.enum(['web', 'youtube', 'news', 'shopping']).default('web').describe('Autocomplete engine vertical'),
    expansionMode: z.enum(['NONE', 'QUESTIONS', 'ALPHABET_AZ', 'BOTH']).default('QUESTIONS').describe('Modifier expansion mode'),
    country: z.string().length(2).default('US').describe('2-letter ISO country code'),
    language: z.string().min(2).max(10).default('en').describe('Language code (e.g., en, es, de, ja)'),
    maxSuggestionsPerSeed: z.number().int().min(1).max(500).default(25).describe('Max deduplicated keywords per seed'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-autocomplete-scraper', args),
);

// 2. Google News Real-Time Monitor ($0.40/1k)
server.tool(
  'search_google_news',
  'Fetch deduplicated real-time Google News headlines, publishers, summaries & timestamps across 50+ countries with 1h/1d/7d/30d recency windows ($0.40/1k).',
  {
    queries: z.array(z.string().min(1)).min(1).describe('Keywords, brands, or boolean queries (e.g., ["OpenAI OR Anthropic"])'),
    country: z.string().length(2).default('US').describe('2-letter ISO country code'),
    language: z.string().optional().describe('Optional BCP-47 language override (e.g., en-US, zh-CN, ja)'),
    timeWindow: z.enum(['ANY', '1h', '1d', '7d', '30d']).default('7d').describe('Recency window'),
    maxArticlesPerQuery: z.number().int().min(1).max(100).default(15).describe('Max deduplicated articles per query'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-news-rss-scraper', args),
);

// 3. Shopify Store Products, Prices & Stock ($0.50/1k)
server.tool(
  'scrape_shopify_store_products',
  'Extract full product catalogs, SKU variants, min/max prices, discount percentages & live inventory status from any public Shopify store ($0.50/1k, $0 on non-Shopify domains).',
  {
    storeUrls: z.array(z.string().min(1)).min(1).describe('Shopify store domains or URLs (e.g., ["https://www.allbirds.com"])'),
    collectionHandle: z.string().optional().describe('Optional collection handle (e.g., "best-sellers")'),
    maxProductsPerStore: z.number().int().min(1).max(2000).default(20).describe('Max products to extract per store'),
    onlyInStock: z.boolean().default(false).describe('Return only products with at least 1 in-stock variant'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('shopify-store-products-scraper', args),
);

// 4. B2B Website Contact, Email & Tech Stack Enricher ($0.80/1k)
server.tool(
  'extract_website_contacts',
  'Enrich company domains with verified business emails (including Cloudflare data-cfemail decoding), phones, LinkedIn/X/social links, contact forms & 33+ tech stack signals ($0.80/1k).',
  {
    urls: z.array(z.string().min(1)).min(1).describe('Company domains or URLs (e.g., ["https://apify.com", "https://www.shopify.com"])'),
    maxPagesPerDomain: z.number().int().min(1).max(8).default(3).describe('Max subpages (/contact, /about) to inspect per domain'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('website-contact-email-scraper', args),
);

// 5. Google Ads Transparency Center Scraper
server.tool(
  'search_google_ads_by_domain',
  'Extract live Google Search, Display & YouTube ad creatives, ad copy, advertiser legal names & landing pages from Google Ads Transparency Center.',
  {
    domains: z.array(z.string().min(1)).optional().describe('Advertiser domains (e.g., ["shopify.com"])'),
    advertiserNames: z.array(z.string().min(1)).optional().describe('Optional brand or legal advertiser names'),
    region: z.string().default('US').describe('Target country code (e.g., US, GB, DE) or ALL'),
    adFormat: z.enum(['ALL', 'TEXT', 'IMAGE', 'VIDEO']).default('ALL').describe('Ad creative format filter'),
    maxAdsPerTarget: z.number().int().min(1).max(500).default(15).describe('Max ads per target'),
    enrichDetails: z.boolean().default(false).describe('Deep lookup for full ad copy, YouTube video link & regional impressions'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) =>
    runApifyActor('google-ads-transparency-scraper', {
      domains: args.domains?.length ? args.domains : ['shopify.com'],
      ...(args.advertiserNames ? { advertiserNames: args.advertiserNames } : {}),
      region: args.region,
      adFormat: args.adFormat,
      maxAdsPerTarget: args.maxAdsPerTarget,
      enrichDetails: args.enrichDetails,
    }),
);

// 6. YouTube & Shorts Transcript Extractor
server.tool(
  'extract_youtube_transcript',
  'Extract clean multilingual spoken transcripts and millisecond timestamps from YouTube videos and Shorts (<15 KB/video, $0 charged on captionless videos).',
  {
    videoUrls: z.array(z.string().min(1)).min(1).describe('YouTube watch URLs, Shorts URLs, or 11-character video IDs'),
    preferredLanguage: z.string().default('en').describe('Preferred ISO language code (e.g., en, es, zh-Hans, ja)'),
    fallbackToAnyLanguage: z.boolean().default(true).describe('Fall back to primary available subtitle track if preferredLanguage is absent'),
    translateToLanguage: z.string().optional().describe('Optional target language code for auto-translation'),
    includeSegments: z.boolean().default(true).describe('Include timestamped segment array alongside merged fullText'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('youtube-transcript-extractor', args),
);

// 7. Apple App Store & Reviews Pain-Point NLP
server.tool(
  'search_app_store_and_reviews',
  'Search Apple App Store iOS apps and extract 1-5 star customer reviews enriched with sentiment polarity and 10 product pain-point NLP tags ($0.50/1k reviews).',
  {
    appIdsOrUrls: z.array(z.string().min(1)).optional().describe('App Store URLs or numeric App IDs'),
    searchTerms: z.array(z.string().min(1)).optional().describe('Optional ASO keyword searches'),
    country: z.string().length(2).default('us').describe('2-letter storefront country code'),
    includeReviews: z.boolean().default(true).describe('Fetch customer reviews with pain-point NLP tags'),
    maxReviewsPerApp: z.number().int().min(1).max(2000).default(25).describe('Max reviews per app'),
    maxRating: z.number().int().min(1).max(5).optional().describe('Optional max star rating (set to 3 to mine negative pain-point reviews)'),
    onlyWithPainPoints: z.boolean().default(false).describe('Return only reviews tagged with actionable product pain points'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('apple-app-store-scraper', args),
);

// 8. Google Play Store & Reviews Pain-Point NLP
server.tool(
  'scrape_google_play_and_reviews',
  'Extract Android app details, install counts, ASO search results & paginated Google Play customer reviews with sentiment and pain-point NLP tags ($0.50/1k reviews).',
  {
    appIdsOrUrls: z.array(z.string().min(1)).optional().describe('Google Play URLs or Android package IDs (e.g., ["com.instagram.android"])'),
    searchTerms: z.array(z.string().min(1)).optional().describe('Optional Android ASO search keywords'),
    country: z.string().length(2).default('US').describe('2-letter country code'),
    language: z.string().default('en').describe('2-letter language code'),
    includeReviews: z.boolean().default(true).describe('Fetch paginated user reviews'),
    maxReviewsPerApp: z.number().int().min(1).max(2000).default(25).describe('Max reviews per app'),
    onlyWithPainPoints: z.boolean().default(false).describe('Return only reviews tagged with actionable pain points'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('google-play-store-scraper', args),
);

// 9. YouTube Search & Comments Scraper
server.tool(
  'search_youtube_and_comments',
  'Search YouTube videos by keyword and extract paginated viewer comments, likes & reply counts without YouTube Data API quotas.',
  {
    searchQueries: z.array(z.string().min(1)).optional().describe('Search keywords (e.g., ["ai agents tutorial"])'),
    videoUrlsForComments: z.array(z.string().min(1)).optional().describe('YouTube video URLs or IDs to scrape viewer comments from'),
    maxVideosPerQuery: z.number().int().min(1).max(200).default(10).describe('Max videos per search query'),
    maxCommentsPerVideo: z.number().int().min(1).max(1000).default(20).describe('Max comments per video'),
  },
  READ_ONLY_ANNOTATIONS,
  async (args) => runApifyActor('youtube-search-comments-scraper', args),
);

// Prompts for guided AI agent workflows
server.prompt(
  'competitor-intelligence-brief',
  'Generate a multi-source competitor intelligence report using Google Ads Transparency, Google News, and Shopify catalog pricing.',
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
            `1. Call search_google_ads_by_domain with domains: ["${domain}"] to inspect active ad formats and messaging.`,
            `2. Call search_google_news with queries: ["${brandName}"], timeWindow: "7d" for recent press & launches.`,
            `3. If it is an e-commerce store, call scrape_shopify_store_products with storeUrls: ["https://${domain}"] to benchmark pricing & discounts.`,
            `4. Summarize positioning, active ad angles, pricing strategy, and top opportunities in a markdown table.`,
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
            `1. Call extract_website_contacts to retrieve primaryEmail, emails, LinkedIn/X handles, and detected techStack.`,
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
    description: 'Direct Apify Standby Streamable HTTP /mcp endpoints and current Pay-Per-Event pricing for all 9 DataForge Labs tools.',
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
            creatorProfile: `https://apify.com/${CREATOR}`,
            unifiedRemoteMcpUrl: `https://mcp.apify.com/?tools=${REMOTE_CATALOG.map((c) => c.actor).join(',')}`,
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
