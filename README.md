# Web Data MCP Server & n8n Workflows

[![Latest release](https://img.shields.io/github/v/release/ggjkb22/web-data-mcp-n8n-templates)](https://github.com/ggjkb22/web-data-mcp-n8n-templates/releases/latest)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/ggjkb22/web-data-mcp-n8n-templates/actions/workflows/ci.yml/badge.svg)](https://github.com/ggjkb22/web-data-mcp-n8n-templates/actions/workflows/ci.yml)
[![ggjkb22/web-data-mcp-n8n-templates MCP server](https://glama.ai/mcp/servers/ggjkb22/web-data-mcp-n8n-templates/badges/score.svg)](https://glama.ai/mcp/servers/ggjkb22/web-data-mcp-n8n-templates)

Turn web pages into Markdown locally or use nine [DataForge Labs Actors](https://apify.com/furry_mead) for search, product data, reviews and transcripts. This [MIT-licensed](./LICENSE) repository includes the MCP server, client configurations and nine n8n workflows. Hosted Actors run on Apify and have separate usage charges.

[Run locally](#run-locally) · [Connect to hosted tools](#hosted-tools) · [Import n8n workflows](#9-ready-to-import-n8n-workflows) · [Contribute](./CONTRIBUTING.md)

**Try it without a token.** Call `extract_webpage_markdown` with `{"url":"https://example.org"}`. The other nine tools require an Apify token and explicit targets. Set `maxTotalChargeUsd` to limit a run. Check each Actor’s current pricing before running it, including start and metadata charges.

For `extract_webpage_markdown`, set `maxChars` to limit the returned `markdown` field (500–100,000, default 30,000). The limit and `charCount` use UTF-16 code units and include the truncation marker. Check `truncated` to see whether content was cut.

HTML code blocks retain indentation and line breaks. Markdown fences expand to accommodate backticks inside code samples.

For JSON responses (including `application/ld+json` and `application/vnd.api+json`), `markdown` contains the JSON text. The tool leaves markup inside strings untouched. Check that `truncated` is false before parsing the result as JSON.

---

## Available Web Data Tools (10 Live Tools)

| MCP Tool | Auth | Primary Use Cases | Remote `/mcp` Endpoint | Pricing (Free / Gold) | Apify Store |
|---|---|---|---|---|---|
| **`extract_webpage_markdown`** | **None (Zero-Token)** | Fetch any public URL into clean RAG-ready Markdown (SSRF-hardened, code-block preserving) | Local `stdio` / Docker | **Free (local pure-HTTP)** | — |
| `expand_google_autocomplete_keywords` | `APIFY_TOKEN` | Real-time Google Web, YouTube, News & Shopping long-tail keywords (`QUESTIONS` & `A–Z`) | `https://furry-mead--google-autocomplete-scraper.apify.actor/mcp` | **`$0.25 / 1k`** (`$0.18` Gold) | [Open Actor](https://apify.com/furry_mead/google-autocomplete-scraper) |
| `search_google_news` | `APIFY_TOKEN` | Brand, ticker & keyword alerts across `1h / 1d / 7d / 30d` windows (50+ countries, deduped) | `https://furry-mead--google-news-rss-scraper.apify.actor/mcp` | **`$0.40 / 1k`** (`$0.28` Gold) | [Open Actor](https://apify.com/furry_mead/google-news-rss-scraper) |
| `scrape_shopify_store_products` | `APIFY_TOKEN` | Full Shopify product catalogs, SKU variants, min/max price, discount % & live stock status | `https://furry-mead--shopify-store-products-scraper.apify.actor/mcp` | **`$0.50 / 1k`** (`$0.35` Gold) | [Open Actor](https://apify.com/furry_mead/shopify-store-products-scraper) |
| `extract_website_contacts` | `APIFY_TOKEN` | Public business emails (Cloudflare `data-cfemail` decoded), phones, LinkedIn/X & 33+ tech signals | `https://furry-mead--website-contact-email-scraper.apify.actor/mcp` | **`$0.80 / 1k`** (`$0.56` Gold) | [Open Actor](https://apify.com/furry_mead/website-contact-email-scraper) |
| `search_app_store_and_reviews` | `APIFY_TOKEN` | iOS app metadata + 1–5 star reviews with **sentiment & 10 pain-point NLP tags** | `https://furry-mead--apple-app-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/apple-app-store-scraper) |
| `scrape_google_play_and_reviews` | `APIFY_TOKEN` | Android app metadata, installs & paginated reviews with **sentiment & 10 pain-point NLP tags** | `https://furry-mead--google-play-store-scraper.apify.actor/mcp` | `$0.50 / 1k` reviews | [Open Actor](https://apify.com/furry_mead/google-play-store-scraper) |
| `search_google_ads_by_domain` | `APIFY_TOKEN` | Competitor Search, Display & YouTube ad creatives, ad copy, advertiser IDs & landing pages | `https://furry-mead--google-ads-transparency-scraper.apify.actor/mcp` | `$2.00 / 1k` ads | [Open Actor](https://apify.com/furry_mead/google-ads-transparency-scraper) |
| `extract_youtube_transcript` | `APIFY_TOKEN` | Clean multilingual spoken transcripts + timestamps (`<15 KB/video`) for RAG & AI summaries | `https://furry-mead--youtube-transcript-extractor.apify.actor/mcp` | `$2.50 / 1k` videos | [Open Actor](https://apify.com/furry_mead/youtube-transcript-extractor) |
| `search_youtube_and_comments` | `APIFY_TOKEN` | Keyword video discovery + paginated viewer comments, likes & reply counts (no YouTube API key) | `https://furry-mead--youtube-search-comments-scraper.apify.actor/mcp` | `$1.50 / 1k` videos · `$0.50 / 1k` comments | [Open Actor](https://apify.com/furry_mead/youtube-search-comments-scraper) |

Full creator catalog & pre-configured Actor Tasks: **[apify.com/furry_mead](https://apify.com/furry_mead)**

---

## Run locally

Install Git and Node.js 20 or newer. Node.js 24 is recommended.

### 1. Local Node.js (`stdio`)
```bash
git clone https://github.com/ggjkb22/web-data-mcp-n8n-templates.git
cd web-data-mcp-n8n-templates
npm ci
# Set APIFY_TOKEN in your environment to enable the nine cloud tools.
npm start
```

The server waits for MCP messages on standard input. To test without a client, run `npm test` instead.

For Claude Desktop or Cursor, replace the path below with the absolute path to your checkout. This example starts without any token. To enable Apify tools, pass `APIFY_TOKEN` through your client’s environment settings.
```json
{
  "mcpServers": {
    "dataforge-web-data": {
      "command": "node",
      "args": ["/path/to/web-data-mcp-n8n-templates/src/index.mjs"]
    }
  }
}
```

### 2. Docker
```bash
docker build -t web-data-mcp-server .
docker run -i --rm -e APIFY_TOKEN web-data-mcp-server
```

For app reviews, supply `appIdsOrUrls`. The `searchTerms` field returns app metadata only. For YouTube comments, supply `videoUrls`. The `searchQueries` field returns matching videos.

This server also exposes:
- **2 MCP Prompts**: `competitor-intelligence-brief`, `b2b-lead-enrichment-workflow`
- **1 MCP Resource**: `webdata://catalog/endpoints`

---

## Hosted tools

Hosted tools expose their own parameter schemas. Check the connected server’s tool list before reusing local arguments. Connect Claude Desktop, Cursor, Windsurf, or n8n directly over HTTPS with a free API token from [Apify Console → Integrations](https://console.apify.com/settings/integrations):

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

## 9 ready-to-import n8n workflows

[Download the v1.3.1 workflow ZIP](https://github.com/ggjkb22/web-data-mcp-n8n-templates/releases/download/v1.3.1/n8n-workflows-v1.3.1.zip) and extract it before importing an individual JSON file.

Each workflow calls one Actor directly over HTTPS. The templates are free to import. Running an Actor can cost money, including when you test a workflow.

1. Import the JSON file into n8n. In the **HTTP Request** node, select a [Header Auth credential](https://docs.n8n.io/integrations/builtin/credentials/httprequest/) with name `Authorization` and value `Bearer <your Apify token>`. Keep the credential in n8n so it stays out of the workflow JSON.
2. For scheduled workflows, edit the sample targets in the HTTP Request JSON body and check the workflow timezone. For webhooks, select a **separate** Header Auth credential on the trigger, for example `X-Workflow-Key` with your own random value. Send that key from your client.
3. Review the [per-run limit](https://docs.apify.com/api/v2/actor-run-sync-get-dataset-items-post) in the HTTP Request URL. The templates request `maxTotalChargeUsd=0.05` by default. Large requests can return partial results. Each invocation has its own limit.
4. Test manually, inspect the last node's JSON output, and connect your preferred destination. Publish only when ready. All templates start inactive.

### Scheduled digests

| Workflow | Schedule | Output |
|---|---|---|
| [Google News](./n8n-templates/google-news-daily-digest.json) | Daily at 09:00 | Latest version of each article from the last day, with all matching queries |
| [Shopify prices and stock](./n8n-templates/shopify-competitor-price-stock-monitor.json) | Daily at 09:00 | Current discounts and stock levels, price drops, restocks and new stockouts |
| [Google Ads](./n8n-templates/google-ads-competitor-monitor.json) | Daily at 09:00 | Ad formats, advertisers and creative links |
| [App Store pain points](./n8n-templates/app-store-pain-points-weekly.json) | Monday at 10:00 | Ranked complaint tags and examples from 1–3 star reviews |
| [Google Play triage](./n8n-templates/google-play-review-triage.json) | Monday at 10:00 | Complaint tags and unanswered reviews ranked by helpful votes |

Google News groups rows that share a GUID or Google News URL and sorts articles newest first. Each article keeps the first matching `query` and lists all distinct matches in `matchedQueries`. To upgrade from the v1.3.0 ZIP, copy the **Deduplicate and Sort Headlines** code from the [current template](./n8n-templates/google-news-daily-digest.json) into the existing node.

Shopify compares the product's minimum price and stock status by store domain and product ID. The first nonempty scheduled run establishes a baseline. Subsequent comparisons cover products present in both snapshots. Empty results preserve the last snapshot. [n8n stores workflow static data](https://docs.n8n.io/code/cookbook/builtin/get-workflow-static-data/) after successful published executions. Manual tests can show current deals but do not save a baseline.

### Webhooks

Send a JSON POST to the URL shown on the Webhook node. Use the test URL while listening for a test event. Use the production URL after publishing.

| Workflow | Example JSON body | Output |
|---|---|---|
| [SEO keyword clusters](./n8n-templates/google-autocomplete-seo-keyword-cluster.json) | `{"seedKeywords":["workflow automation"]}` | Suggestions grouped by modifier |
| [Business contacts](./n8n-templates/website-contact-lead-enricher.json) | `{"urls":["https://example.org"]}` | Company contact details and technology signals |
| [YouTube transcript](./n8n-templates/youtube-transcript-ai-summarizer.json) | `{"videoUrl":"https://youtu.be/jNQXAC9IVRw"}` | A summary prompt with `truncated` set to true for an excerpt, or `llmPrompt: null` for a missing or blank transcript |
| [YouTube audience questions](./n8n-templates/youtube-comment-questions.json) | `{"videoUrl":"https://youtu.be/jNQXAC9IVRw"}` | Up to ten comments containing `?` or `？`, ranked by reply count with links |

```bash
curl "$N8N_WEBHOOK_URL" \
  -H "X-Workflow-Key: $WORKFLOW_KEY" \
  -H "Content-Type: application/json" \
  -d '{"seedKeywords":["workflow automation"]}'
```

The YouTube transcript workflow limits the transcript in the prompt to 12,000 UTF-16 code units. If `truncated` is true, the prompt identifies the text as an excerpt. The `wordCount` field still describes the full transcript. To upgrade from v1.3.0, copy the **Prepare LLM Prompt** code from the [updated template](./n8n-templates/youtube-transcript-ai-summarizer.json) into the existing node.

The keyword and contact webhooks accept 1–50 nonblank strings. Both YouTube webhooks accept a single video URL or ID. Missing targets stop the workflow before the Actor request.

## Local verification

Run `npm ci` and `npm test` with Node.js 20 or newer. The suite starts the stdio server, checks the nine cloud tools against mocked HTTP responses, and executes the workflow Code nodes with sample data. No Apify account or n8n instance is required. These checks do not exercise a live n8n installation.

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

## Contribute

See the [contribution guide](./CONTRIBUTING.md) for the project layout and testing instructions. Read the [changelog](./CHANGELOG.md) for recent changes and use the [security policy](./SECURITY.md) for private reports.

## License

MIT License — see [`LICENSE`](./LICENSE).
