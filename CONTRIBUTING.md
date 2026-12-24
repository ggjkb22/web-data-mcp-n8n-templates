# Contributing

Bug fixes, reproducible examples, documentation improvements and workflow contributions are welcome. For changes to tool names, input fields or billing behavior, please describe the proposed behavior in an issue first so existing clients can be considered.

## Run the project locally

Use Node.js 24 or another version in the [CI matrix](./.github/workflows/ci.yml). From the repository root, run

```sh
npm ci
npm test
```

The tests run offline after installation. They do not need an Apify token or a running n8n instance.

## Where to make changes

| Change | Implementation | Verification |
|---|---|---|
| MCP tools, prompts, resources and configuration | `src/index.mjs`, `server.json`, `mcp-configs/` | `test/smoke.mjs` |
| Apify input mapping and error handling | `src/index.mjs` | `test/actors.mjs`, `test/mock-apify.mjs` |
| Local Markdown extraction | `src/webpage-markdown.mjs` | `test/smoke.mjs` |
| n8n workflows | `n8n-templates/` | `test/workflows.mjs` |

Keep workflow exports inactive. Remove saved credentials, instance IDs, pinned data and personal information. Use n8n credential selectors and small, synthetic test samples. Include an empty-result case for any new data transformation.

## Send a pull request

Describe what changed, how you tested it, and any steps existing users need to take. Update the README and the Unreleased section of the changelog for user-facing changes. Indicate whether you exercised a live integration. Never include real API tokens or private webhook URLs in examples, logs or screenshots.

Use the [security reporting instructions](./SECURITY.md) for sensitive reports. Contributions are published under this project's [MIT License](./LICENSE).
