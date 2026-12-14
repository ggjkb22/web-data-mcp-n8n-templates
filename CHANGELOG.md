# Changelog

All notable changes to `web-data-mcp-server` are documented in this file.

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
