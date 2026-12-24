# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.3.x` | Yes |
| `1.2.x` | Yes |
| `< 1.2.0` | Upgrade to `1.3.x` |

## Built-in Security Controls

1. **SSRF Defense-in-Depth (`extract_webpage_markdown`)**:
   - Rejects non-`http:` / non-`https:` schemes, URLs with embedded credentials, and internal hostnames (`localhost`, `*.localhost`, `*.local`, `*.internal`).
   - Enforces a `node:net` `BlockList` over both literal IPs and resolved DNS records (`A` and `AAAA`, including `::ffff:` IPv4-mapped IPv6 addresses) covering loopback (`127.0.0.0/8`, `::1`), RFC1918 private networks (`10/8`, `172.16/12`, `192.168/16`), link-local / cloud metadata (`169.254.0.0/16`, `fe80::/10`), CGNAT (`100.64.0.0/10`), benchmark/Fake-IP (`198.18.0.0/15`), and multicast/reserved ranges.
   - Re-validates every manual HTTP redirect hop (capped at 5 hops), enforces a 15-second timeout, rejects binary/media MIME types, and caps response body reads at 2 MB.
2. **Credential Hygiene**:
   - `APIFY_TOKEN` / `APIFY_API_TOKEN` is read solely from process environment variables, sent only over HTTPS `Authorization: Bearer` headers to `https://api.apify.com/v2`, and is never logged or written to disk.
3. **Zero High/Critical Dependency Vulnerabilities**:
   - CI runs `npm audit --audit-level=high` on every commit and pull request.

## Reporting a Vulnerability

Please open a private security advisory via GitHub Security Advisories at:
https://github.com/ggjkb22/web-data-mcp-n8n-templates/security/advisories/new
