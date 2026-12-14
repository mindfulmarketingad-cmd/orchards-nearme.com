#!/usr/bin/env node
'use strict';

// Checks the recovered URL map from files in the repo: every legacy listing
// slug 301s to the current page for that place ID, restored pages exist,
// copied review text is gone, and the sitemap covers every indexable page.
// Does not read git history.

const fs = require('fs');
const path = require('path');
const http = require('http');
const { plan } = require('./legacy-routes');

const root = path.join(__dirname, '..');

function fileFor(urlPath) {
  const rel = urlPath.replace(/^\//, '').replace(/\/$/, '');
  if (!rel) return path.join(root, 'index.html');
  const html = path.join(root, rel + '.html');
  const index = path.join(root, rel, 'index.html');
  if (fs.existsSync(html)) return html;
  if (fs.existsSync(index)) return index;
  return null;
}

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    if (entry.name === 'node_modules' || entry.name === '.git') return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  });
  return out;
}

function toPath(file) {
  const rel = path.relative(root, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'/index.html'.length);
  return '/' + rel.slice(0, -'.html'.length);
}

function request(port, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: urlPath, method: 'GET' },
      (res) => {
        res.resume();
        resolve({ status: res.statusCode, location: res.headers.location || '' });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function main() {
  const errors = [];
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const redirects = new Map((vercel.redirects || []).map((entry) => [entry.source, entry]));
  redirects.forEach((entry) => {
    if (entry.statusCode !== 301) errors.push(entry.source + ' is not a 301');
  });

  const listings = JSON.parse(fs.readFileSync(path.join(root, 'data', 'listings.json'), 'utf8'));
  const currentById = new Map(listings.listings.map((item) => [item.id, item]));
  const legacy = JSON.parse(fs.readFileSync(path.join(root, 'data', 'legacy-listing-slugs.json'), 'utf8'));
  const { restore, redirect: planned } = plan(listings.listings);
  let restored = 0;
  let redirected = 0;

  Object.keys(legacy.slugs || {}).forEach((oldSlug) => {
    const source = '/find/' + oldSlug;
    const currentItem = currentById.get(legacy.slugs[oldSlug]);
    const entry = redirects.get(source);
    const destination = currentItem ? '/find/' + currentItem.slug : '';
    if (!entry || entry.destination !== destination || !fileFor(destination)) {
      errors.push(source + ' should 301 to ' + destination);
    } else {
      redirected++;
    }
  });

  restore.forEach((page) => {
    if (redirects.has(page.source) || !fileFor(page.source)) {
      errors.push(page.source + ' should be a restored page');
    } else {
      restored++;
    }
  });

  planned.forEach((entry) => {
    const redirect = redirects.get(entry.source);
    if (!redirect || redirect.destination !== entry.destination || !fileFor(entry.destination)) {
      errors.push(entry.source + ' should 301 to ' + entry.destination);
    } else {
      redirected++;
    }
  });
  listings.listings.forEach((item) => {
    if (item.review || item.reviewAuthor) errors.push('review text still on ' + item.slug);
    if (!Array.isArray(item.keywords)) errors.push('missing keywords on ' + item.slug);
  });

  walk(root, []).forEach((file) => {
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('class="card-review"') || html.includes('<blockquote class="card-review">')) {
      errors.push('copied review still in ' + path.relative(root, file));
    }
  });

  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const locs = new Set();
  sitemap.replace(/<loc>https:\/\/www\.orchards-nearme\.com([^<]*)<\/loc>/g, (_, urlPath) => {
    locs.add(urlPath || '/');
    return _;
  });
  const indexable = new Set();
  walk(root, []).forEach((file) => {
    const head = fs.readFileSync(file, 'utf8').slice(0, 4000).toLowerCase();
    if (head.includes('noindex')) return;
    const urlPath = toPath(file);
    if (redirects.has(urlPath)) return;
    indexable.add(urlPath);
  });
  indexable.forEach((urlPath) => {
    if (!locs.has(urlPath)) errors.push('sitemap missing ' + urlPath);
  });
  locs.forEach((urlPath) => {
    if (!indexable.has(urlPath)) errors.push('sitemap lists non-indexable ' + urlPath);
  });
  redirects.forEach((_, source) => {
    if (locs.has(source)) errors.push('sitemap includes redirect ' + source);
  });

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0].replace(/\/$/, '') || '/';
    const entry = redirects.get(urlPath);
    if (entry) {
      res.writeHead(entry.statusCode, { Location: entry.destination });
      res.end();
      return;
    }
    const file = fileFor(urlPath);
    if (!file) {
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(file));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const samples = [
    ['/find/charlie-s-cherries', 301, '/find/charlies-cherries'],
    ['/find/apple-picking-california', 200, ''],
    ['/find/blueberry-picking-arizona', 301, '/find/blueberry-picking-orchards-near-me'],
    ['/find/orchards-near-dover-delaware', 301, '/find/all-orchards-in-delaware'],
    ['/find/you-pick-farms-near-atlanta-georgia', 301, '/find/u-pick-farms-near-atlanta-georgia'],
    ['/find/pumpkin-patches-near-me', 301, '/find/pumpkin-patch-near-me'],
    ['/find/strawberry-picking-orchards-near-denver-colorado', 301, '/find/strawberry-patch-near-denver-colorado'],
    ['/listings', 301, '/partners'],
    ['/blog/apple-picking-season', 301, '/blog'],
    ['/find/orchards-kansas', 200, ''],
    ['/find/farms-ohio', 200, ''],
    ['/find/berry-picking-idaho', 200, ''],
  ];
  for (const [urlPath, status, location] of samples) {
    const res = await request(port, urlPath);
    if (res.status !== status || (location && res.location !== location)) {
      errors.push(`${urlPath} -> ${res.status} ${res.location} expected ${status} ${location}`);
    }
    if (status === 200) {
      const page = await new Promise((resolve, reject) => {
        http.get({ hostname: '127.0.0.1', port, path: urlPath }, (response) => {
          const chunks = [];
          response.on('data', (chunk) => chunks.push(chunk));
          response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        }).on('error', reject);
      });
      if (!page.includes('data-default-state=') || page.includes('card-review')) {
        errors.push(urlPath + ' page is missing its state filter or still quotes a review');
      }
    }
  }
  server.close();

  console.log(`Recovery outcomes: ${restored} restored, ${redirected} redirected.`);
  if (errors.length) {
    console.error(errors.slice(0, 40).join('\n'));
    console.error(errors.length + ' checks failed');
    process.exit(1);
  }
  console.log('Recovery checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
