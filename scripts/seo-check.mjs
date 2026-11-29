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
  res.status === 200 ? ok('200') : fail(`status ${res.status}`);
  /^Disallow:\s*\/\s*$/m.test(body) ? fail('blocks the whole site (Disallow: /)') : ok('does not block the site');
  const sm = attr(body, /^Sitemap:\s*(\S+)/m);
  sm === `${PROD}/sitemap.xml` ? ok(`sitemap → ${sm}`) : fail(`sitemap line is ${sm}`);
}

// sitemap.xml
console.log('\nsitemap.xml');
const urls = [];
{
  const { res, body } = await get(`${base}/sitemap.xml`);
  res.status === 200 ? ok('200') : fail(`status ${res.status}`);
  /xml/.test(res.headers.get('content-type') ?? '') ? ok('served as XML') : fail(`content-type ${res.headers.get('content-type')}`);
  body.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"') ? ok('sitemaps.org namespace') : fail('missing urlset namespace');
  for (const m of body.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = attr(m[1], /<loc>(.*?)<\/loc>/);
    const lastmod = attr(m[1], /<lastmod>(.*?)<\/lastmod>/);
    urls.push(loc);
    if (!loc?.startsWith('https://')) fail(`non-absolute or non-HTTPS loc: ${loc}`);
    if (lastmod && Number.isNaN(Date.parse(lastmod))) fail(`invalid lastmod ${lastmod}`);
  }
  new Set(urls).size === urls.length ? ok(`${urls.length} unique URLs`) : fail('duplicate URLs');
  urls.every((u) => u.startsWith(PROD)) ? ok('all on the production host') : fail('URL outside production host');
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
  canonical === url ? ok('self-referencing canonical') : fail(`canonical is ${canonical}`);

  const robots = attr(html, /<meta name="robots" content="([^"]+)"/) ?? '';
  if (expectNoindex) robots.includes('noindex') ? ok('noindex (as expected)') : fail(`robots meta "${robots}"`);
  else robots.includes('noindex') ? fail(`unexpected noindex: "${robots}"`) : ok(`indexable (${robots || 'no robots meta'})`);

  const title = decode(attr(html, /<title>([^<]*)<\/title>/));
  !title ? fail('no <title>') : title.length > 65 ? warn(`title ${title.length} chars: ${title}`) : ok(`title (${title.length}): ${title}`);
  const desc = decode(attr(html, /<meta name="description" content="([^"]*)"/));
  !desc ? fail('no meta description') : desc.length > 160 ? warn(`description ${desc.length} chars`) : ok(`description (${desc.length})`);

  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  h1s === 1 ? ok('exactly one <h1>') : fail(`${h1s} <h1> elements`);
  /<html[^>]*lang="en"/.test(html) ? ok('lang="en"') : fail('missing lang');

  const og = decode(attr(html, /<meta property="og:image" content="([^"]+)"/));
  const tw = decode(attr(html, /<meta name="twitter:image" content="([^"]+)"/));
  for (const [name, img] of [['og:image', og], ['twitter:image', tw]]) {
    if (!img) {
      fail(`no ${name}`);
      continue;
    }
    const r = await fetch(local(img));
    r.status === 200 && r.headers.get('content-type')?.startsWith('image/')
      ? ok(`${name} 200 ${r.headers.get('content-type')}`)
      : fail(`${name} ${r.status} ${img}`);
  }
  for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) {
    html.includes(`property="${p}"`) ? null : fail(`missing ${p}`);
  }
  attr(html, /<meta name="twitter:card" content="([^"]+)"/) === 'summary_large_image' ? ok('twitter:card summary_large_image') : fail('twitter:card');

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail('no JSON-LD');
  for (const b of blocks) {
    try {
      const data = JSON.parse(b[1]);
      const types = (data['@graph'] ?? [data]).map((n) => n['@type']).join(', ');
      data['@context'] === 'https://schema.org' ? ok(`JSON-LD parses: ${types}`) : fail('JSON-LD missing @context');
    } catch (e) {
      fail(`JSON-LD does not parse: ${e.message}`);
    }
  }

  const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  const noAlt = imgs.filter((i) => !/ alt="/.test(i));
  noAlt.length ? fail(`${noAlt.length} <img> without alt`) : ok(`${imgs.length} <img>, all with alt`);
  const noSize = imgs.filter((i) => !/ width="/.test(i) || !/ height="/.test(i));
  noSize.length ? warn(`${noSize.length} <img> without width/height`) : ok('all <img> have width and height');
}

// Unknown URL must be a real 404
console.log('\nerrors');
{
  const { res } = await get(`${base}/work/this-does-not-exist`);
  res.status === 404 ? ok('unknown case study → 404') : fail(`unknown URL returned ${res.status}`);
}

console.log(`\n${failures ? `${failures} failure(s)` : 'All checks passed'}${warnings ? `, ${warnings} warning(s)` : ''}.\n`);
process.exit(failures ? 1 : 0);
