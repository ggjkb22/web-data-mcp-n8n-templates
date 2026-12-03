# Web Data MCP Servers & n8n Automation Templates

Production-ready **Remote Streamable HTTP MCP Servers (`/mcp`)** and **copy-paste n8n workflow templates** for competitive ad intelligence, YouTube transcripts, App Store sentiment/pain-point mining, real-time Google News monitoring, and Shopify catalog tracking — powered by pure-HTTP, Pay-Per-Event (PPE) Apify Actors.

> **Zero wasted spend:** Every tool validates extracted data before charging (`Pay-Per-Event`). Empty pages, blocked targets, or videos without transcripts cost **$0**.

---

## Available Remote MCP Servers (Live & Public)

All servers speak standard **Streamable HTTP MCP** over HTTPS and accept your personal Apify API token via `Authorization: Bearer <APIFY_TOKEN>` (works on Apify's Free tier — includes $5/month free platform credit).

**Option A — Single Unified Endpoint (all 5 tools in one URL):**
```text
https://mcp.apify.com/?tools=furry_mead/google-ads-transparency-scraper,furry_mead/youtube-transcript-extractor,furry_mead/apple-app-store-scraper,furry_mead/google-news-rss-scraper,furry_mead/shopify-store-products-scraper
```

**Option B — Direct Per-Tool Standby `/mcp` Endpoints:**

| Server | Primary Use Cases | Remote MCP Endpoint | Pricing (Free Tier) | Apify Store |
|---|---|---|---|---|
| **Google Ads Transparency Center** | Competitor Search, Display & YouTube ad creatives, ad copy, landing pages | `https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp` | `$2.00 / 1k` ads | [Open Actor](https://apify.com/furry_mead/google-ads-transparency-scraper) |
| **YouTube & Shorts Transcripts** | Clean multilingual spoken transcripts + timestamps (`<15 KB/video`) for RAG & AI summaries | `https://furry-mead--youtube-transcript-extractor.apify.actor/mcp` | `$2.50 / 1k` videos | [Open Actor](https://apify.com/furry_mead/youtube-transcript-extractor) |
| **Apple App Store & Reviews (NLP)** | App metadata + 1–5 star reviews with built-in **sentiment & 10 pain-point tags** | `https://furry-mead--apple-app-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/apple-app-store-scraper) |
| **Google News Real-Time Monitor** | Brand, ticker & keyword alerts across `1h / 1d / 7d / 30d` windows (deduplicated) | `https://furry-mead--google-news-rss-scraper.apify.actor/mcp` | `$2.00 / 1k` articles | [Open Actor](https://apify.com/furry_mead/google-news-rss-scraper) |
| **Shopify Store Products & Stock** | Full catalog, SKU variants, min/max price, discount % & live stock status | `https://furry-mead--shopify-store-products-scraper.apify.actor/mcp` | `$2.50 / 1k` products | [Open Actor](https://apify.com/furry_mead/shopify-store-products-scraper) |

Full creator catalog (new tools rolling out daily): **[apify.com/furry_mead](https://apify.com/furry_mead)**

---

## Quick Setup for Cursor, Claude Desktop & Windsurf

1. Get a free API token from [Apify Console → Integrations](https://console.apify.com/settings/integrations).
2. Add any (or all) of the remote servers to your MCP client config (see [`mcp-configs/cursor-and-claude.json`](./mcp-configs/cursor-and-claude.json)):

```json
{
  "mcpServers": {
    "google-ads-transparency": {
      "url": "https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    },
    "youtube-transcript": {
      "url": "https://furry-mead--youtube-transcript-extractor.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    },
    "apple-app-store-reviews": {
      "url": "https://furry-mead--apple-app-store-scraper.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    },
    "google-news-monitor": {
      "url": "https://furry-mead--google-news-rss-scraper.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    },
    "shopify-store-products": {
      "url": "https://furry-mead--shopify-store-products-scraper.apify.actor/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Exposed MCP Tools
- `search_google_ads_by_domain` — Fetch active Google Search, Display & YouTube video ads for any domain or advertiser ID (`AR...`).
- `extract_youtube_transcript` — Extract clean text and timestamped segments from YouTube videos and Shorts.
- `search_app_store_and_reviews` — Search iOS apps and extract reviews annotated with sentiment polarity and product pain-point categories (`crash_bug`, `pricing_paywall`, `ads_spam`, `login_account`, `performance_battery`, `customer_support`, `ui_ux`, `privacy_security`, `sync_data_loss`, `feature_request`).
- `search_google_news` — Pull fresh multi-region news articles with time-window filtering.
- `scrape_shopify_store_products` — Extract SKU variants, prices, discounts, and inventory status from public Shopify stores.

---

## Free Ready-to-Import n8n Workflow Templates

Import any JSON file below via **n8n → Workflows → Import from File**:

1. **[`n8n-templates/google-ads-competitor-monitor.json`](./n8n-templates/google-ads-competitor-monitor.json)**
   - Daily schedule that pulls active Google Search/Display/YouTube creatives for competitor domains (e.g. `shopify.com`), normalizes creative metadata, and formats a digest ready for Slack, Telegram, or Notion.
2. **[`n8n-templates/youtube-transcript-ai-summarizer.json`](./n8n-templates/youtube-transcript-ai-summarizer.json)**
   - Webhook-triggered workflow that extracts clean transcripts from any YouTube or Shorts URL (`<15 KB/video`) and prepares structured text chunks for LLM summarization or RAG indexing.
3. **[`n8n-templates/app-store-pain-points-weekly.json`](./n8n-templates/app-store-pain-points-weekly.json)**
   - Weekly product-research digest that pulls negative iOS App Store reviews (`onlyWithPainPoints: true`) and aggregates top user complaints by pain-point category.

Replace `YOUR_APIFY_API_TOKEN` in the HTTP Request node header (`Authorization: Bearer YOUR_APIFY_API_TOKEN`) and click **Test Workflow**.

---

## Direct REST API Example (cURL)

```bash
curl -X POST \
  "https://api.apify.com/v2/acts/furry_mead~google-ads-transparency-scraper/run-sync-get-dataset-items?token=YOUR_APIFY_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "targets": ["shopify.com"],
    "region": "US",
    "maxAdsPerTarget": 10
  }'
```

---

## License

MIT License for all configuration files, documentation, and n8n workflow templates in this repository.
