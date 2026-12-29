import { randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { SERVER_VERSION } from './version.mjs';

const MAX_REDIRECTS = 5;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB hard safety ceiling
const REQUEST_TIMEOUT_MS = 15_000;

const PRIVATE_BLOCKLIST = new BlockList();
// IPv4 non-public ranges: unspecified, private, CGNAT, loopback, link-local/metadata, benchmark/Fake-IP, docs, multicast, reserved
PRIVATE_BLOCKLIST.addSubnet('0.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('100.64.0.0', 10, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('169.254.0.0', 16, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.0.0.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.0.2.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('198.18.0.0', 15, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('198.51.100.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('203.0.113.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('224.0.0.0', 4, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('240.0.0.0', 4, 'ipv4');

// IPv6 non-public ranges: unspecified, loopback, unique-local, link-local, docs, multicast
PRIVATE_BLOCKLIST.addSubnet('::', 128, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('::1', 128, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('fc00::', 7, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('fe80::', 10, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('2001:db8::', 32, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('ff00::', 8, 'ipv6');

function unwrapMappedIpv4(ip) {
  const lower = ip.toLowerCase();
  const dottedMatch = lower.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dottedMatch) return dottedMatch[1];
  const hexMatch = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexMatch) {
    const hi = parseInt(hexMatch[1], 16);
    const lo = parseInt(hexMatch[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return null;
}

export function isBlockedIp(rawIp) {
  const ip = String(rawIp || '').trim().replace(/^\[|\]$/g, '').split('%')[0];
  const family = isIP(ip);
  if (family === 4) {
    return PRIVATE_BLOCKLIST.check(ip, 'ipv4');
  }
  if (family === 6) {
    if (PRIVATE_BLOCKLIST.check(ip, 'ipv6')) return true;
    const mapped = unwrapMappedIpv4(ip);
    if (mapped && isIP(mapped) === 4) {
      return PRIVATE_BLOCKLIST.check(mapped, 'ipv4');
    }
    return false;
  }
  return true;
}

export async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error(`Invalid URL: "${rawUrl}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Blocked non-HTTP(S) URL scheme "${parsed.protocol}"`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('Blocked URL containing embedded credentials');
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '');
  if (!host) {
    throw new Error('URL is missing a hostname');
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error(`Blocked internal hostname "${host}"`);
  }

  if (isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error(`Blocked non-public IP address "${host}"`);
    }
    return parsed;
  }

  let records;
  try {
    records = await lookup(host, { all: true, verbatim: true });
  } catch (err) {
    throw new Error(`DNS resolution failed for "${host}": ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`DNS resolution returned no addresses for "${host}"`);
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error(`Blocked hostname "${host}" resolving to non-public address "${record.address}"`);
    }
  }

  return parsed;
}

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
};

export function decodeHtmlEntities(input) {
  return String(input || '').replace(
    /&(?:#x([0-9a-fA-F]+)|#(\d+)|([a-zA-Z]+));/g,
    (full, hex, dec, named) => {
      if (hex !== undefined || dec !== undefined) {
        const code = hex !== undefined ? parseInt(hex, 16) : Number(dec);
        if (code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)) {
          return String.fromCodePoint(code);
        }
        return '\uFFFD';
      }
      if (named) {
        const mapped = NAMED_ENTITIES[named.toLowerCase()];
        if (mapped !== undefined) return mapped;
      }
      return full;
    },
  );
}

function extractMetaContent(html, attrName, attrVal) {
  const re = new RegExp(
    `<meta\\b[^>]*\\b${attrName}\\s*=\\s*(?:"${attrVal}"|'${attrVal}'|${attrVal})[^>]*\\bcontent\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
    'i',
  );
  const revRe = new RegExp(
    `<meta\\b[^>]*\\bcontent\\s*=\\s*(?:"([^"]*)"|'([^']*)')[^>]*\\b${attrName}\\s*=\\s*(?:"${attrVal}"|'${attrVal}'|${attrVal})`,
    'i',
  );
  const m = html.match(re) || html.match(revRe);
  return m ? decodeHtmlEntities((m[1] ?? m[2] ?? '').trim()) : null;
}

function safeResolveHref(rawHref, baseUrl) {
  const trimmed = decodeHtmlEntities(String(rawHref || '').trim());
  if (!trimmed || /^(?:javascript|data|vbscript):/i.test(trimmed) || trimmed.startsWith('#')) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.href;
    }
    return null;
  } catch {
    return null;
  }
}

const TRUNCATION_MARKER = '\n\n…[truncated]';

function markdownFields(text, maxChars) {
  const limit = Math.max(500, Math.min(100_000, maxChars ?? 30_000));
  const truncated = text.length > limit;
  let markdown = text;
  if (truncated) {
    // A UTF-16 slice can leave the first half of a surrogate pair at the boundary.
    const prefix = text.slice(0, limit - TRUNCATION_MARKER.length).replace(/[\uD800-\uDBFF]$/, '');
    markdown = prefix.trimEnd() + TRUNCATION_MARKER;
  }
  const trimmed = markdown.trim();
  return {
    wordCount: trimmed ? trimmed.split(/\s+/).length : 0,
    charCount: markdown.length,
    truncated,
    markdown,
  };
}

function codeText(html) {
  return decodeHtmlEntities(html.replace(/<br\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/\r\n?/g, '\n');
}

function backtickFence(code, minimum) {
  let length = minimum;
  for (const run of code.matchAll(/`+/g)) length = Math.max(length, run[0].length + 1);
  return '`'.repeat(length);
}

export function convertHtmlToMarkdown(html, baseUrl, options = {}) {
  const includeLinks = options.includeLinks !== false;
  const raw = String(html || '');

  const titleMatch = raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : '';
  const description =
    extractMetaContent(raw, 'name', 'description') ||
    extractMetaContent(raw, 'property', 'og:description');
  const canonicalMatch = raw.match(
    /<link\b[^>]*\brel\s*=\s*(?:"canonical"|'canonical'|canonical)[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/i,
  );
  const canonicalUrl = canonicalMatch
    ? safeResolveHref(canonicalMatch[1] ?? canonicalMatch[2], baseUrl)
    : null;
  const langMatch = raw.match(/<html\b[^>]*\blang\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
  const language = langMatch ? (langMatch[1] ?? langMatch[2] ?? langMatch[3] ?? '').trim() || null : null;

  // Prefer <main> or single <article> when rich, falling back to <body>
  const bodyMatch = raw.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : raw;
  const mainMatch = bodyHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const articleMatches = Array.from(bodyHtml.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi));
  let working =
    mainMatch && mainMatch[1].trim().length >= 120
      ? mainMatch[1]
      : articleMatches.length === 1 && articleMatches[0][1].trim().length >= 120
        ? articleMatches[0][1]
        : bodyHtml;

  const cleanBoilerplate = (fragment) =>
    fragment
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style|noscript|template|svg|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, '');

  working = cleanBoilerplate(working);
  if (working.replace(/<[^>]+>/g, '').trim().length < 40 && working !== bodyHtml) {
    working = cleanBoilerplate(bodyHtml);
  }

  // Extract deduplicated links from primary content before stripping tags
  const links = [];
  const seenLinks = new Set();
  if (includeLinks) {
    for (const m of working.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = safeResolveHref(m[1] ?? m[2], baseUrl);
      if (!href || seenLinks.has(href)) continue;
      seenLinks.add(href);
      const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      links.push({ text: text || href, url: href });
      if (links.length >= 100) break;
    }
  }

  // Private markers keep literal page text separate from stashed Markdown.
  const prefix = '@@' + randomUUID() + ':';
  const placeholders = [];
  const stash = (replacement) => {
    const token = prefix + placeholders.length + '@@';
    placeholders.push(replacement);
    return token;
  };

  working = working.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_m, inner) => {
    const wrapped = inner.match(/^\s*<code\b([^>]*)>/i);
    const lang = wrapped?.[1].match(/class\s*=\s*["'][^"']*(?:language-|lang-)([a-z0-9_+-]+)/i)?.[1] ?? '';
    // Remove the initial HTML pre newline, keeping indentation and trailing spaces.
    const code = codeText(inner.replace(/^\r?\n/, ''));
    const fence = backtickFence(code, 3);
    const newline = code.endsWith('\n') ? '' : '\n';
    return `\n\n${stash(`${fence}${lang}\n${code}${newline}${fence}`)}\n\n`;
  });

  working = working.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_m, inner) => {
    const code = codeText(inner).replace(/\n/g, ' ');
    if (!code.trim()) return '';
    const fence = backtickFence(code, 1);
    const pad = code.startsWith('`') || code.endsWith('`') || (code.startsWith(' ') && code.endsWith(' ')) ? ' ' : '';
    return stash(`${fence}${pad}${code}${pad}${fence}`);
  });

  // Structural HTML -> Markdown conversions
  working = working
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      return text ? `\n\n${'#'.repeat(Number(lvl))} ${text}\n\n` : '';
    })
    .replace(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>/gi, (_m, h1, h2, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      const href = safeResolveHref(h1 ?? h2, baseUrl);
      if (!text) return '';
      return href ? `[${text}](${href})` : text;
    })
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _tag, inner) => {
      const t = inner.replace(/<[^>]+>/g, '').trim();
      return t ? `**${t}**` : '';
    })
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _tag, inner) => {
      const t = inner.replace(/<[^>]+>/g, '').trim();
      return t ? `*${t}*` : '';
    })
    .replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      return text ? `\n\n> ${text}\n\n` : '';
    })
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      return text ? `\n- ${text}` : '';
    })
    .replace(/<hr\b[^>]*\/?>/gi, '\n\n---\n\n')
    .replace(/<br\b[^>]*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|section|article|header|ul|ol|table|tr|dl|dt|dd)>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ');

  let markdown = decodeHtmlEntities(working)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+(?![-*+] |\d+\. )/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Restore protected code blocks & inline code verbatim
  markdown = markdown.replace(new RegExp(prefix + '([0-9]+)@@', 'g'), (_m, idx) => placeholders[Number(idx)]);

  if (title && !markdown.startsWith('# ')) {
    markdown = `# ${title}\n\n${markdown}`.trim();
  }

  return {
    title,
    description,
    canonicalUrl,
    language,
    ...markdownFields(markdown, options.maxChars),
    ...(includeLinks ? { links } : {}),
  };
}

export async function extractWebpageMarkdown(rawUrl, options = {}) {
  let currentUrl = await assertPublicHttpUrl(rawUrl);

  let response;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    response = await fetch(currentUrl.href, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        'user-agent': `DataForge-WebData-MCP/${SERVER_VERSION} (+https://github.com/ggjkb22/web-data-mcp-n8n-templates)`,
        accept: 'text/html,application/xhtml+xml,text/plain,text/markdown;q=0.9,*/*;q=0.5',
        'accept-language': 'en-US,en;q=0.9',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`HTTP ${response.status} redirect missing Location header`);
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error(`Exceeded maximum redirect limit (${MAX_REDIRECTS})`);
      }
      const nextRaw = new URL(location, currentUrl).href;
      currentUrl = await assertPublicHttpUrl(nextRaw);
      continue;
    }
    break;
  }

  if (!response.ok) {
    throw new Error(`Target URL returned HTTP ${response.status}`);
  }

  const contentType = (response.headers.get('content-type') || 'text/html').toLowerCase();
  const mediaType = contentType.split(';', 1)[0].trim();
  const isJson = /^(?:application|text)\/(?:json|[^\s/]+\+json)$/.test(mediaType);
  if (!isJson && !/^(?:text\/|application\/(?:xhtml\+xml|xml|json))/.test(mediaType)) {
    throw new Error(`Unsupported content-type "${contentType}" (only HTML/text/XML/JSON supported)`);
  }

  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAX_RESPONSE_BYTES) {
    throw new Error(`Response exceeds ${MAX_RESPONSE_BYTES} byte limit`);
  }

  const chunks = [];
  let totalBytes = 0;
  if (response.body) {
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error(`Response stream exceeded ${MAX_RESPONSE_BYTES} byte limit`);
      }
      chunks.push(Buffer.from(value));
    }
  }
  const bodyText = Buffer.concat(chunks, totalBytes).toString('utf8');

  if (isJson || mediaType === 'text/plain' || mediaType === 'text/markdown') {
    return {
      url: String(rawUrl),
      finalUrl: currentUrl.href,
      statusCode: response.status,
      contentType,
      title: '',
      description: null,
      canonicalUrl: null,
      language: null,
      ...markdownFields(bodyText.trim(), options.maxChars),
      ...(options.includeLinks !== false ? { links: [] } : {}),
    };
  }

  const converted = convertHtmlToMarkdown(bodyText, currentUrl.href, options);
  return {
    url: String(rawUrl),
    finalUrl: currentUrl.href,
    statusCode: response.status,
    contentType,
    ...converted,
  };
}
