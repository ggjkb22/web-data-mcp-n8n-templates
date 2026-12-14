# DataForge Labs — Web Data MCP Server & Free n8n Templates

[![CI](https://github.com/ggjkb22/web-data-mcp-n8n-templates/actions/workflows/ci.yml/badge.svg)](https://github.com/ggjkb22/web-data-mcp-n8n-templates/actions/workflows/ci.yml)
[![ggjkb22/web-data-mcp-n8n-templates MCP server](https://glama.ai/mcp/servers/ggjkb22/web-data-mcp-n8n-templates/badges/score.svg)](https://glama.ai/mcp/servers/ggjkb22/web-data-mcp-n8n-templates)

Open-source **Model Context Protocol (MCP) Server** (`stdio` + `Docker` + hosted **Streamable HTTP `/mcp`**) exposing **10 fast pure-HTTP web data tools** (including a **zero-credential, SSRF-hardened `extract_webpage_markdown` tool** that works immediately without any API key) and **6 copy-paste n8n workflow templates** for competitive ad intelligence, YouTube transcripts & comments, iOS/Android review pain-point NLP, Google News & SEO long-tail keyword expansion, Shopify catalog price tracking, and B2B website contact enrichment — powered by **DataForge Labs** ([`apify.com/furry_mead`](https://apify.com/furry_mead)).

> **Zero-credential instant try + zero wasted spend:** `extract_webpage_markdown` runs locally with **no `APIFY_TOKEN` required**. All 9 cloud-scale Apify Actor tools validate extracted data before charging (`Pay-Per-Event`) so empty pages, non-Shopify domains, dead links, or captionless videos incur **$0 result-event charges** — and work out of the box with Apify's free `$5/month` credit tier.

---

## Available Web Data Tools (10 Live Tools)

| MCP Tool | Auth | Primary Use Cases | Remote `/mcp` Endpoint | Pricing (Free / Gold) | Apify Store |
|---|---|---|---|---|---|
| **`extract_webpage_markdown`** | **None (Zero-Token)** | Fetch any public URL into clean RAG-ready Markdown (SSRF-hardened, code-block preserving) | Local `stdio` / Docker | **Free (local pure-HTTP)** | — |
| `expand_google_autocomplete_keywords` | `APIFY_TOKEN` | Real-time Google Web, YouTube, News & Shopping long-tail keywords (`QUESTIONS` & `A–Z`) | `https://furry-mead--google-autocomplete-scraper.apify.actor/mcp` | **`$0.25 / 1k`** (`$0.18` Gold) | [Open Actor](https://apify.com/furry_mead/google-autocomplete-scraper) |
| `search_google_news` | `APIFY_TOKEN` | Brand, ticker & keyword alerts across `1h / 1d / 7d / 30d` windows (50+ countries, deduped) | `https://furry-mead--google-news-rss-scraper.apify.actor/mcp` | **`$0.40 / 1k`** (`$0.28` Gold) | [Open Actor](https://apify.com/furry_mead/google-news-rss-scraper) |
| `scrape_shopify_store_products` | `APIFY_TOKEN` | Full Shopify product catalogs, SKU variants, min/max price, discount % & live stock status | `https://furry-mead--shopify-store-products-scraper.apify.actor/mcp` | **`$0.50 / 1k`** (`$0.35` Gold) | [Open Actor](https://apify.com/furry_mead/shopify-store-products-scraper) |
| `extract_website_contacts` | `APIFY_TOKEN` | Verified business emails (Cloudflare `data-cfemail` decoded), phones, LinkedIn/X & 33+ tech signals | `https://furry-mead--website-contact-email-scraper.apify.actor/mcp` | **`$0.80 / 1k`** (`$0.56` Gold) | [Open Actor](https://apify.com/furry_mead/website-contact-email-scraper) |
| `search_app_store_and_reviews` | `APIFY_TOKEN` | iOS app metadata + 1–5 star reviews with **sentiment & 10 pain-point NLP tags** | `https://furry-mead--apple-app-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/apple-app-store-scraper) |
| `scrape_google_play_and_reviews` | `APIFY_TOKEN` | Android app metadata, installs & paginated reviews with **sentiment & 10 pain-point NLP tags** | `https://furry-mead--google-play-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/google-play-store-scraper) |
| `search_google_ads_by_domain` | `APIFY_TOKEN` | Competitor Search, Display & YouTube ad creatives, ad copy, advertiser IDs & landing pages | `https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp` | `$2.00 / 1k` ads | [Open Actor](https://apify.com/furry_mead/google-ads-transparency-scraper) |
| `extract_youtube_transcript` | `APIFY_TOKEN` | Clean multilingual spoken transcripts + timestamps (`<15 KB/video`) for RAG & AI summaries | `https://furry-mead--youtube-transcript-extractor.apify.actor/mcp` | `$2.50 / 1k` videos | [Open Actor](https://apify.com/furry_mead/youtube-transcript-extractor) |
| `search_youtube_and_comments` | `APIFY_TOKEN` | Keyword video discovery + paginated viewer comments, likes & reply counts (no API key) | `https://furry-mead--youtube-search-comments-scraper.apify.actor/mcp` | `$1.50 / 1k` videos · `$0.50 / 1k` comments | [Open Actor](https://apify.com/furry_mead/youtube-search-comments-scraper) |

Full creator catalog & pre-configured Actor Tasks: **[apify.com/furry_mead](https://apify.com/furry_mead)**

---

## Option A — Run Locally as an Open-Source Stdio / Docker MCP Server

### 1. Local Node.js (`stdio`)
```bash
git clone https://github.com/ggjkb22/web-data-mcp-n8n-templates.git
cd web-data-mcp-n8n-templates
npm install
# Start immediately (extract_webpage_markdown works with zero token; set APIFY_TOKEN for all 10 tools)
APIFY_TOKEN=YOUR_APIFY_API_TOKEN npm start
```

Claude Desktop / Cursor (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "dataforge-web-data": {
      "command": "node",
      "args": ["/path/to/web-data-mcp-n8n-templates/src/index.mjs"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### 2. Docker
```bash
docker build -t web-data-mcp-server .
docker run -i --rm -e APIFY_TOKEN=YOUR_APIFY_API_TOKEN web-data-mcp-server
```

This server also exposes:
- **2 MCP Prompts**: `competitor-intelligence-brief`, `b2b-lead-enrichment-workflow`
- **1 MCP Resource**: `webdata://catalog/endpoints`

---

## Option B — Zero-Install Hosted Streamable HTTP MCP (`/mcp`)

No local install required — connect Claude Desktop, Cursor, Windsurf, or n8n directly over HTTPS with a free API token from [Apify Console → Integrations](https://console.apify.com/settings/integrations):

**Single Unified URL (all 9 hosted Apify tools):**
```text
https://mcp.apify.com/?tools=furry_mead/google-ads-transparency-scraper,furry_mead/youtube-transcript-extractor,furry_mead/apple-app-store-scraper,furry_mead/google-play-store-scraper,furry_mead/google-news-rss-scraper,furry_mead/shopify-store-products-scraper,furry_mead/website-contact-email-scraper,furry_mead/youtube-search-comments-scraper,furry_mead/google-autocomplete-scraper
```

Or connect any individual server directly (see [`mcp-configs/cursor-and-claude.json`](./mcp-configs/cursor-and-claude.json)):
```json
{
  "mcpServers": {
    "google-autocomplete-seo": {
      "type": "streamable-http",
      "url": "https://furry-mead--google-autocomplete-scraper.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    },
    "shopify-products": {
      "type": "streamable-http",
      "url": "https://furry-mead--shopify-store-products-scraper.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    }
  }
}
```

---

## 6 Free Ready-to-Import n8n Workflow Templates

Import any JSON file below via **n8n → Workflows → Import from File**, replace `YOUR_APIFY_API_TOKEN`, and click **Test Workflow**:

1. **[`n8n-templates/google-autocomplete-seo-keyword-cluster.json`](./n8n-templates/google-autocomplete-seo-keyword-cluster.json)** — Webhook SEO pipeline that expands seed keywords with `QUESTIONS` buyer-intent modifiers and clusters them (`$0.25/1k`).
2. **[`n8n-templates/shopify-competitor-price-stock-monitor.json`](./n8n-templates/shopify-competitor-price-stock-monitor.json)** — Daily Shopify competitor tracker detecting discounts, price drops, and stockouts (`$0.50/1k`).
3. **[`n8n-templates/website-contact-lead-enricher.json`](./n8n-templates/website-contact-lead-enricher.json)** — Webhook B2B lead enricher turning domain lists into verified contact emails, LinkedIn/X links & tech stacks (`$0.80/1k`).
4. **[`n8n-templates/google-ads-competitor-monitor.json`](./n8n-templates/google-ads-competitor-monitor.json)** — Daily schedule pulling active Google Search/Display/YouTube ad creatives for competitor domains.
5. **[`n8n-templates/youtube-transcript-ai-summarizer.json`](./n8n-templates/youtube-transcript-ai-summarizer.json)** — Webhook workflow extracting `<15 KB/video` clean YouTube/Shorts transcripts ready for LLM summaries or RAG.
6. **[`n8n-templates/app-store-pain-points-weekly.json`](./n8n-templates/app-store-pain-points-weekly.json)** — Weekly product-research digest mining 1–3 star App Store reviews grouped by pain-point category.

---

## Direct REST API Example (cURL)

```bash
curl -X POST \
  "https://api.apify.com/v2/acts/furry_mead~google-autocomplete-scraper/run-sync-get-dataset-items?clean=true&format=json" \
  -H "Authorization: Bearer YOUR_APIFY_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "seedKeywords": ["ai agent", "n8n automation"],
    "source": "web",
    "expansionMode": "QUESTIONS",
    "country": "US",
    "maxSuggestionsPerSeed": 30
  }'
```

---

## Glama MCP Registry & Online Inspector

View this server on the [Glama MCP Server Registry](https://glama.ai/mcp/servers/ggjkb22/web-data-mcp-n8n-templates) where you can:

- Browse all 10 exposed MCP tools, 2 workflow prompts, and resource catalog, and verify the automated quality & security score.
- Test **`extract_webpage_markdown`** directly in your browser with **zero credentials** using [Glama MCP Inspector](https://glama.ai/mcp/inspector).

---

## Security & Changelog

- Security policy & SSRF controls: [`SECURITY.md`](./SECURITY.md)
- Release history: [`CHANGELOG.md`](./CHANGELOG.md)

## License

MIT License — see [`LICENSE`](./LICENSE).
