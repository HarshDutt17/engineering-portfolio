#!/usr/bin/env node
// Technical SEO smoke test. No dependencies.
//
//   node scripts/seo-check.mjs [baseUrl] [--expect-noindex]
//
// baseUrl defaults to the production site. When testing a local or preview build,
// URLs in the sitemap/canonicals still point at production (as they should); they
// are mapped onto baseUrl so every page is fetched from the build under test.

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) ?? 'https://hx4sh.vercel.app').replace(/\/+$/, '');
const expectNoindex = args.includes('--expect-noindex');
const PROD = 'https://hx4sh.vercel.app';

let failures = 0;
let warnings = 0;
const ok = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`  FAIL  ${msg}`);
};
const warn = (msg) => {
  warnings++;
  console.log(`  warn  ${msg}`);
};
/** Report a check: `pass` logs okMsg, otherwise failMsg counts as a failure. */
const check = (pass, okMsg, failMsg) => (pass ? ok(okMsg) : fail(failMsg));
const local = (u) => u.replace(PROD, base);

async function get(url) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'seo-check (portfolio smoke test)' } });
  const body = res.headers.get('content-type')?.includes('image') ? '' : await res.text();
  return { res, body };
}

const attr = (html, re) => html.match(re)?.[1];
const decode = (s) => s?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

console.log(`\nSEO check: ${base}${expectNoindex ? ' (expecting noindex)' : ''}\n`);

// robots.txt
console.log('robots.txt');
{
  const { res, body } = await get(`${base}/robots.txt`);
  check(res.status === 200, '200', `status ${res.status}`);
  check(!/^Disallow:\s*\/\s*$/m.test(body), 'does not block the site', 'blocks the whole site (Disallow: /)');
  const sm = attr(body, /^Sitemap:\s*(\S+)/m);
  check(sm === `${PROD}/sitemap.xml`, `sitemap → ${sm}`, `sitemap line is ${sm}`);
}

// sitemap.xml
console.log('\nsitemap.xml');
const urls = [];
{
  const { res, body } = await get(`${base}/sitemap.xml`);
  check(res.status === 200, '200', `status ${res.status}`);
  check(/xml/.test(res.headers.get('content-type') ?? ''), 'served as XML', `content-type ${res.headers.get('content-type')}`);
  check(body.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'), 'sitemaps.org namespace', 'missing urlset namespace');
  for (const m of body.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = attr(m[1], /<loc>(.*?)<\/loc>/);
    const lastmod = attr(m[1], /<lastmod>(.*?)<\/lastmod>/);
    urls.push(loc);
    if (!loc?.startsWith('https://')) fail(`non-absolute or non-HTTPS loc: ${loc}`);
    if (lastmod && Number.isNaN(Date.parse(lastmod))) fail(`invalid lastmod ${lastmod}`);
  }
  check(new Set(urls).size === urls.length, `${urls.length} unique URLs`, 'duplicate URLs');
  check(urls.every((u) => u.startsWith(PROD)), 'all on the production host', 'URL outside production host');
}

// Pages
for (const url of urls) {
  console.log(`\n${url.replace(PROD, '') || '/'}`);
  const { res, body } = await get(local(url));
  if (res.status !== 200) {
    fail(`status ${res.status}`);
    continue;
  }
  ok('200');
  const html = body;
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  check(canonical === url, 'self-referencing canonical', `canonical is ${canonical}`);

  const robots = attr(html, /<meta name="robots" content="([^"]+)"/) ?? '';
  if (expectNoindex) check(robots.includes('noindex'), 'noindex (as expected)', `robots meta "${robots}"`);
  else check(!robots.includes('noindex'), `indexable (${robots || 'no robots meta'})`, `unexpected noindex: "${robots}"`);

  const title = decode(attr(html, /<title>([^<]*)<\/title>/));
  if (!title) fail('no <title>');
  else if (title.length > 65) warn(`title ${title.length} chars: ${title}`);
  else ok(`title (${title.length}): ${title}`);
  const desc = decode(attr(html, /<meta name="description" content="([^"]*)"/));
  if (!desc) fail('no meta description');
  else if (desc.length > 160) warn(`description ${desc.length} chars`);
  else ok(`description (${desc.length})`);

  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  check(h1s === 1, 'exactly one <h1>', `${h1s} <h1> elements`);
  check(/<html[^>]*lang="en"/.test(html), 'lang="en"', 'missing lang');

  const og = decode(attr(html, /<meta property="og:image" content="([^"]+)"/));
  const tw = decode(attr(html, /<meta name="twitter:image" content="([^"]+)"/));
  for (const [name, img] of [['og:image', og], ['twitter:image', tw]]) {
    if (!img) {
      fail(`no ${name}`);
      continue;
    }
    const r = await fetch(local(img));
    check(
      r.status === 200 && !!r.headers.get('content-type')?.startsWith('image/'),
      `${name} 200 ${r.headers.get('content-type')}`,
      `${name} ${r.status} ${img}`,
    );
  }
  for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) {
    if (!html.includes(`property="${p}"`)) fail(`missing ${p}`);
  }
  check(attr(html, /<meta name="twitter:card" content="([^"]+)"/) === 'summary_large_image', 'twitter:card summary_large_image', 'twitter:card');

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail('no JSON-LD');
  for (const b of blocks) {
    try {
      const data = JSON.parse(b[1]);
      const types = (data['@graph'] ?? [data]).map((n) => n['@type']).join(', ');
      check(data['@context'] === 'https://schema.org', `JSON-LD parses: ${types}`, 'JSON-LD missing @context');
    } catch (e) {
      fail(`JSON-LD does not parse: ${e.message}`);
    }
  }

  const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  const noAlt = imgs.filter((i) => !/ alt="/.test(i));
  check(noAlt.length === 0, `${imgs.length} <img>, all with alt`, `${noAlt.length} <img> without alt`);
  const noSize = imgs.filter((i) => !/ width="/.test(i) || !/ height="/.test(i));
  if (noSize.length) warn(`${noSize.length} <img> without width/height`);
  else ok('all <img> have width and height');
}

// Unknown URL must be a real 404
console.log('\nerrors');
{
  const { res } = await get(`${base}/work/this-does-not-exist`);
  check(res.status === 404, 'unknown case study → 404', `unknown URL returned ${res.status}`);
}

console.log(`\n${failures ? `${failures} failure(s)` : 'All checks passed'}${warnings ? `, ${warnings} warning(s)` : ''}.\n`);
process.exit(failures ? 1 : 0);
