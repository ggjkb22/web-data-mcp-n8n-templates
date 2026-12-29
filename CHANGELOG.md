# Changelog

All notable changes to `web-data-mcp-server` are documented in this file.

## Unreleased

## [1.3.1] - 2026-12-29

### Markdown and data extraction

- Fixed lost indentation, collapsed spaces, nested backticks and literal placeholder text in code samples. No client changes are required.
- The MCP server and the web request user agent now use the package version.
- Fixed `extract_webpage_markdown` so HTML-like strings, entities and repeated spaces in JSON survive extraction. JSON media types including `application/*+json` return text in the existing `markdown` field without generating page titles or links. No input changes are needed. Check `truncated` before parsing.
- Fixed `extract_webpage_markdown` to keep the truncation marker within `maxChars` and avoid splitting UTF-16 surrogate pairs. HTML, plain text and Markdown now use the same limit. No client changes are required.

### Workflow updates

- Fixed duplicate and stale headlines in the Google News digest when a story appears with different identifiers. The workflow keeps the newest dated version, preserves the first `query` and adds `matchedQueries`. To upgrade, replace the code in **Deduplicate and Sort Headlines** using the [updated template](./n8n-templates/google-news-daily-digest.json).
- Fixed the YouTube transcript workflow to skip blank transcripts, omit missing titles from prompts and preserve Unicode at the length limit. The new `truncated` flag identifies excerpts. Existing webhook inputs still work. To upgrade an imported workflow, copy the updated **Prepare LLM Prompt** node code into your workflow.

[Compare v1.3.0 and v1.3.1](https://github.com/ggjkb22/web-data-mcp-n8n-templates/compare/v1.3.0...v1.3.1)

## [1.3.0] - 2026-12-24

### New workflows

All nine Apify-backed tools now have an [n8n workflow](./n8n-templates/). The local Markdown tool still runs without a token.

- **Google News** builds a daily digest, removes duplicate articles and sorts the results by publication date.
- **Google Play** groups low-rated reviews by complaint and ranks unanswered reviews by helpful votes.
- **YouTube** finds audience questions in comments and links to the ten with the most replies.

### Changes for existing users

- **n8n credentials** — Select a Header Auth credential in each HTTP Request node. The four webhook triggers require a separate inbound credential. Each template requests a USD 0.05 limit per Actor run. Review this limit and the sample targets before publishing.
- **Shopify** — Fixed the price and discount fields. The first nonempty scheduled run establishes a baseline. Later runs report price drops, restocks and new stockouts for products in both snapshots.
- **MCP inputs** — Provide explicit targets. Missing or blank targets and inverted rating ranges now fail before an Actor request. Google Play accepts up to 30 apps per search and YouTube accepts up to 500 comments per video.
- **Compatibility** — Fixed App Store and Google Play review sorting while retaining the legacy camel-case values. YouTube still accepts `videoUrlsForComments` and merges it with `videoUrls` up to 50 unique URLs.
- **Responses** — Updated tool descriptions to match dataset fields. An empty array yields zero results. Malformed JSON and non-array responses return an MCP tool error.

### Development

- Added offline tests for Actor requests, workflow inputs, empty results and comparisons between Shopify snapshots.
- CI covers Node.js 20, 22 and 24. The Docker image uses Node.js 24, runs as a non-root user and includes the MIT license.
- Added a [contribution guide](./CONTRIBUTING.md) and GitHub issue and pull request templates.

[Compare v1.2.0 and v1.3.0](https://github.com/ggjkb22/web-data-mcp-n8n-templates/compare/v1.2.0...v1.3.0)

## [1.2.0] - 2026-12-14

### Added
- **`extract_webpage_markdown`** (10th tool): Zero-credential, SSRF-hardened local webpage-to-Markdown extractor (`node:net` `BlockList` + DNS verification on every manual redirect hop, 15s timeout, 2 MB byte ceiling, preserved fenced/inline code blocks). Works out of the box in Glama **Try in Browser**, local `stdio`, and Docker with no `APIFY_TOKEN`.
- Complete optional parameter schemas across all Apify-backed tools: `advertiserIds` (`^AR\d+$`) on `search_google_ads_by_domain`, `bulkDomainsText` on `extract_website_contacts`, `country` & `language` on `search_youtube_and_comments`, `maxAppsPerSearch` / `reviewSortBy` / `minRating` / `maxRating` on App Store and Google Play tools, and `maxTotalChargeUsd` spend caps across all 9 Apify tools.
- Explicit `Returns JSON:` response contracts in every tool description for stronger AI-agent tool selection.
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) running `npm ci`, `npm audit --audit-level=high`, `npm test`, and `docker build`.
- `SECURITY.md` and expanded SSRF + HTML-to-Markdown test suite in `test/smoke.mjs`.

### Fixed
- **`search_youtube_and_comments`**: Mapped comment video URLs to `videoUrls` (preserving backward-compatible `videoUrlsForComments` alias) instead of forwarding an ignored parameter name.
- **`search_google_ads_by_domain`**: Stopped injecting default `domains: ["shopify.com"]` when callers supply `advertiserNames` or `advertiserIds`.
- Upgraded `@modelcontextprotocol/sdk` (`^1.32.2`) and `zod` (`^4.6.7`), resolving `npm audit` to **0 vulnerabilities**.

## [1.1.0] - 2026-12-14

### Added
- Glama MCP Registry score badge, `glama.json` maintainer manifest, and online inspector backlinks.
- MCP prompts (`competitor-intelligence-brief`, `b2b-lead-enrichment-workflow`) and `webdata://catalog/endpoints` resource.
- Automated `stdio` MCP smoke tests (`test/smoke.mjs`) and Docker container packaging.

## [1.0.0] - 2026-12-13

### Added
- Initial release exposing 9 pure-HTTP DataForge Labs web data MCP tools and 6 copy-paste n8n workflow templates.
