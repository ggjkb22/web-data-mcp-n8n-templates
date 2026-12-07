# Web Data MCP Servers & n8n Automation Templates

Production-ready **Remote Streamable HTTP MCP Servers (`/mcp`)** and **copy-paste n8n workflow templates** for competitive ad intelligence, YouTube transcripts & comments, iOS/Android review pain-point NLP, Google News & SEO keyword expansion, Shopify catalog tracking, and B2B website contact enrichment — powered by pure-HTTP, Pay-Per-Event (PPE) Apify Actors.

> **Zero wasted spend:** Every tool validates extracted data before charging (`Pay-Per-Event`). Empty pages, blocked targets, or videos without transcripts incur **no result-event charges**.

---

## Available Remote MCP Servers (9 Live & Public Tools)

All servers speak standard **Streamable HTTP MCP** over HTTPS and accept your personal Apify API token via `Authorization: Bearer <APIFY_TOKEN>` (works on Apify's Free tier — includes $5/month free platform credit).

**Option A — Single Unified Endpoint (all 9 tools in one URL):**
```text
https://mcp.apify.com/?tools=furry_mead/google-ads-transparency-scraper,furry_mead/youtube-transcript-extractor,furry_mead/apple-app-store-scraper,furry_mead/google-play-store-scraper,furry_mead/google-news-rss-scraper,furry_mead/shopify-store-products-scraper,furry_mead/website-contact-email-scraper,furry_mead/youtube-search-comments-scraper,furry_mead/google-autocomplete-scraper
```

**Option B — Direct Per-Tool Standby `/mcp` Endpoints:**

| Server | Primary Use Cases | Remote MCP Endpoint | Pricing (Free Tier) | Apify Store |
|---|---|---|---|---|
| **Google Ads Transparency Center** | Competitor Search, Display & YouTube ad creatives, ad copy, landing pages | `https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp` | `$2.00 / 1k` ads | [Open Actor](https://apify.com/furry_mead/google-ads-transparency-scraper) |
| **YouTube & Shorts Transcripts** | Clean multilingual spoken transcripts + timestamps (`<15 KB/video`) for RAG & AI summaries | `https://furry-mead--youtube-transcript-extractor.apify.actor/mcp` | `$2.50 / 1k` videos | [Open Actor](https://apify.com/furry_mead/youtube-transcript-extractor) |
| **Apple App Store & Reviews (NLP)** | iOS app metadata + 1–5 star reviews with **sentiment & 10 pain-point tags** | `https://furry-mead--apple-app-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/apple-app-store-scraper) |
| **Google Play Store & Reviews (NLP)** | Android app metadata, installs & paginated reviews with **sentiment & 10 pain-point tags** | `https://furry-mead--google-play-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/google-play-store-scraper) |
| **Google News Real-Time Monitor** | Brand, ticker & keyword alerts across `1h / 1d / 7d / 30d` windows (deduplicated) | `https://furry-mead--google-news-rss-scraper.apify.actor/mcp` | `$2.00 / 1k` articles | [Open Actor](https://apify.com/furry_mead/google-news-rss-scraper) |
| **Shopify Store Products & Stock** | Full catalog, SKU variants, min/max price, discount % & live stock status | `https://furry-mead--shopify-store-products-scraper.apify.actor/mcp` | `$2.50 / 1k` products | [Open Actor](https://apify.com/furry_mead/shopify-store-products-scraper) |
| **Website Contact, Email & Tech Stack** | Verified company emails (incl. Cloudflare decoding), phones, socials & 33+ tech signals | `https://furry-mead--website-contact-email-scraper.apify.actor/mcp` | `$2.50 / 1k` domains | [Open Actor](https://apify.com/furry_mead/website-contact-email-scraper) |
| **YouTube Search & Comments** | Keyword video discovery + paginated viewer comments, likes & reply counts (no API key) | `https://furry-mead--youtube-search-comments-scraper.apify.actor/mcp` | `$1.50 / 1k` videos · `$0.50 / 1k` comments | [Open Actor](https://apify.com/furry_mead/youtube-search-comments-scraper) |
| **Google Autocomplete Keyword Expander** | Real-time Web, YouTube, News & Shopping long-tail keywords with `QUESTIONS` & `A–Z` modifiers | `https://furry-mead--google-autocomplete-scraper.apify.actor/mcp` | `$0.80 / 1k` keywords | [Open Actor](https://apify.com/furry_mead/google-autocomplete-scraper) |

Full creator catalog: **[apify.com/furry_mead](https://apify.com/furry_mead)**

---

## Quick Setup for Cursor, Claude Desktop & Windsurf

1. Get a free API token from [Apify Console → Integrations](https://console.apify.com/settings/integrations).
2. Add any (or all) of the remote servers to your MCP client config (see [`mcp-configs/cursor-and-claude.json`](./mcp-configs/cursor-and-claude.json)):

```json
{
  "mcpServers": {
    "google-ads-transparency": {
      "type": "streamable-http",
      "url": "https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    },
    "youtube-transcript": {
      "type": "streamable-http",
      "url": "https://furry-mead--youtube-transcript-extractor.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    },
    "website-contact-emails": {
      "type": "streamable-http",
      "url": "https://furry-mead--website-contact-email-scraper.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    }
  }
}
```

### Exposed MCP Tools
- `search_google_ads_by_domain` — Fetch active Google Search, Display & YouTube video ads for any domain, brand name, or `AR...` advertiser ID.
- `extract_youtube_transcript` — Extract clean text and timestamped segments from YouTube videos and Shorts.
- `search_app_store_and_reviews` — Search iOS apps and extract reviews annotated with sentiment polarity and 10 product pain-point tags.
- `scrape_google_play_and_reviews` — Search Android apps and extract paginated Google Play reviews with sentiment and pain-point tags.
- `search_google_news` — Pull fresh multi-region news articles with `1h`–`30d` time-window filtering and cross-query deduplication.
- `scrape_shopify_store_products` — Extract SKU variants, prices, discounts, and live stock status from public Shopify stores.
- `extract_website_contacts` — Crawl company homepages and `/contact` subpages to extract emails, social links, contact forms, and 33+ tech stack signatures.
- `search_youtube_and_comments` — Search YouTube videos by keyword or extract paginated viewer comments without YouTube Data API quotas.
- `expand_google_autocomplete_keywords` — Expand seed keywords across Google Web, YouTube, News, and Shopping with buyer-intent and A–Z modifiers.

---

## Free Ready-to-Import n8n Workflow Templates

Import any JSON file below via **n8n → Workflows → Import from File**:

1. **[`n8n-templates/google-ads-competitor-monitor.json`](./n8n-templates/google-ads-competitor-monitor.json)**
   - Daily schedule that pulls active Google Search/Display/YouTube creatives for competitor domains (`shopify.com`) and formats a digest ready for Slack, Telegram, or Notion.
2. **[`n8n-templates/youtube-transcript-ai-summarizer.json`](./n8n-templates/youtube-transcript-ai-summarizer.json)**
   - Webhook-triggered workflow that extracts clean transcripts from any YouTube or Shorts URL (`<15 KB/video`) and prepares structured prompt payloads for LLM summarization or RAG indexing.
3. **[`n8n-templates/app-store-pain-points-weekly.json`](./n8n-templates/app-store-pain-points-weekly.json)**
   - Weekly product-research digest that pulls negative App Store reviews (`onlyWithPainPoints: true`) and ranks top user complaints by pain-point category.
4. **[`n8n-templates/website-contact-lead-enricher.json`](./n8n-templates/website-contact-lead-enricher.json)**
   - Webhook-triggered B2B lead enricher that turns lists of company domains into primary contact emails, LinkedIn/X links, and website tech stacks for CRM ingestion.

Replace `YOUR_APIFY_API_TOKEN` in the HTTP Request node header (`Authorization: Bearer YOUR_APIFY_API_TOKEN`) and click **Test Workflow**.

---

## Direct REST API Example (cURL)

```bash
curl -X POST \
  "https://api.apify.com/v2/acts/furry_mead~google-ads-transparency-scraper/run-sync-get-dataset-items?token=YOUR_APIFY_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "domains": ["shopify.com"],
    "region": "US",
    "maxAdsPerTarget": 10
  }'
```

---

## License

MIT License for all configuration files, documentation, and n8n workflow templates in this repository.
