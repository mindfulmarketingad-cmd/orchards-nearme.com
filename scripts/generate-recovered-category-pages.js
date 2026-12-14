#!/usr/bin/env node
'use strict';

// Restores lost category x state (and city orchard) pages when the current
// listings still clear the 3-match bar. Pages below that bar are not written;
// build-legacy-redirects.js sends those URLs to the category hub.

const fs = require('fs');
const path = require('path');
const { plan } = require('./legacy-routes');

const root = path.join(__dirname, '..');
const findDir = path.join(root, 'find');
const listingsPath = path.join(root, 'data', 'listings.json');
const sitemapHtmlPath = path.join(root, 'sitemap.html');

const FILTER_CHIPS = [
  ['all', 'All Listings'],
  ['apple-picking', 'Apple Picking'],
  ['cherry-picking', 'Cherry Picking'],
  ['berry-picking', 'Berry Picking'],
  ['peach-picking', 'Peach Picking'],
  ['pear-picking', 'Pear Picking'],
  ['blueberry-picking', 'Blueberry Picking'],
  ['strawberry-patch', 'Strawberry Patch'],
  ['pumpkin-patch', 'Pumpkin Patch'],
  ['u-pick-farms', 'U-Pick Farms'],
  ['hayrides', 'Hayrides'],
  ['Orchard', 'Orchards'],
  ['Farm', 'Farms'],
  ['Garden Center', 'Garden Centers'],
];

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function chipsHtml(active) {
  return FILTER_CHIPS.map(([cat, label]) => {
    const cls = cat === active ? 'filter-chip active' : 'filter-chip';
    return `          <button class="${cls}" data-cat="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
  }).join('\n');
}

function listingItems(matches) {
  return matches
    .slice()
    .sort((a, b) => (a.city || '').localeCompare(b.city || '') || (a.name || '').localeCompare(b.name || ''))
    .map((item) => {
      const where = [item.city, item.stateCode].filter(Boolean).join(', ');
      return `          <li><a href="/find/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a>${where ? ' <span class="muted">(' + escapeHtml(where) + ')</span>' : ''}</li>`;
    })
    .join('\n');
}

function renderPage(page) {
  const count = page.matches.length;
  const noun = page.label.toLowerCase();
  const place = page.kind === 'city' ? page.city + ', ' + page.state : page.state;
  const title = page.kind === 'city'
    ? `Orchards Near ${page.city}, ${page.state} | ${count} Locations`
    : `${page.label} in ${page.state} | ${count} Locations`;
  const h1 = page.kind === 'city'
    ? `Orchards Near ${page.city}, ${page.state} - ${count} Locations`
    : `${page.label} in ${page.state} - ${count} Locations`;
  const desc = page.kind === 'city'
    ? `Find orchards near ${page.city}, ${page.state}. Browse ${count} orchard locations in ${page.state} on an interactive map and search by ZIP code.`
    : `There are ${count} ${noun} locations in ${page.state}. Browse them on an interactive map and search by ZIP code to find the closest one.`;
  const canonical = `https://www.orchards-nearme.com/find/${page.urlSlug}`;
  const heading = page.kind === 'city'
    ? `Orchards Near ${page.city}, ${page.state}`
    : `${page.label} in ${page.state}`;
  const intro = page.kind === 'city'
    ? `${page.city} is the starting point for orchards across ${page.state}. The map below is filtered to orchards in ${page.state}. ${page.cityMatches.length} orchards and farms are listed in ${page.city} itself.`
    : `${page.state} currently has ${count} ${noun} locations in this directory. The map is filtered to ${page.state}. Search by ZIP code to sort them from closest to farthest, and check the rating before you visit.`;

  const related = [
    page.cityPage ? `          <li><a href="${page.cityPage}">${escapeHtml(page.cityLabel)}</a></li>` : '',
    page.match === 'category' && page.filter === 'Orchard'
      ? `          <li><a href="/find/all-farms-in-${page.state.toLowerCase().replace(/\s+/g, '-')}">All Farms in ${escapeHtml(page.state)}</a></li>`
      : `          <li><a href="/find/all-orchards-in-${page.state.toLowerCase().replace(/\s+/g, '-')}">All Orchards in ${escapeHtml(page.state)}</a></li>`,
    page.hub && page.hub !== '/find/'
      ? `          <li><a href="${page.hub}">${escapeHtml(page.label)} Near Me</a></li>`
      : '',
  ].filter(Boolean).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-3CMJFS74HE"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-3CMJFS74HE');
  </script>

  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonical}" />

  <link rel="icon" href="/logo.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="/vendor/leaflet/leaflet.css" />
  <link rel="stylesheet" href="/css/style.css" />
  <meta name="google-adsense-account" content="ca-pub-9332749804326149">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9332749804326149" crossorigin="anonymous"></script>
</head>
<body>
  <a class="skip-link" href="#find">Skip to map</a>
  <button id="backToTop" class="back-to-top" type="button" tabindex="-1" aria-label="Back to top">&#8593;</button>
  <header class="site-header">
    <div class="container">
      <a class="brand" href="/" aria-label="Orchards Near Me home">
        <img src="/logo.svg" alt="" class="logo-icon" />
        Orchards Near Me
      </a>
      <nav class="main-nav" aria-label="Primary">
        <a href="/">Home</a>
        <a href="/about.html">About</a>
        <a href="/blog">Blog</a>
        <a href="/partners">Partners</a>
        <a href="/find" class="cta">Find</a>
      </nav>
    </div>
  </header>

  <main class="find-page-full">
    <div class="find-stage">
      <h1 class="sr-only">${escapeHtml(h1)}</h1>
      <p class="find-page-desc sr-only">Discover ${escapeHtml(noun)} in ${escapeHtml(place)}. Search by ZIP code to find the closest location and check ratings before you go.</p>
      <div id="map" role="application" aria-label="Map of ${escapeHtml(noun)} in ${escapeHtml(page.state)}"></div>

      <div class="find-topbar">
        <form class="search-form" id="searchForm">
          <input type="text" id="zipInput" inputmode="numeric" placeholder="Enter your ZIP code (e.g. 05346)" aria-label="Search by ZIP code" />
          <button type="submit" class="btn">Search</button>
          <p id="zipError" hidden class="zip-error-msg" role="alert"></p>
        </form>
        <div class="filters-wrap">
          <button type="button" class="filters-toggle" id="filtersToggle" aria-haspopup="true" aria-expanded="false" aria-controls="filters">
            <span class="filters-toggle-icon" aria-hidden="true">&#9776;</span> Filters
          </button>
          <div class="filters" id="filters" role="group" aria-label="Filter by type" data-default-filter="${escapeHtml(page.filter)}" data-default-state="${escapeHtml(page.state)}">
${chipsHtml(page.filter)}
          </div>
        </div>
        <select class="state-select" id="stateSelect" aria-label="Filter by state">
          <option value="all">All states</option>
        </select>
        <div class="find-legend-float" aria-label="Map key">
          <span class="map-legend-item"><span class="map-legend-dot orchard"></span>Orchard</span>
          <span class="map-legend-item"><span class="map-legend-dot farm"></span>Farm</span>
          <span class="map-legend-item"><span class="map-legend-dot garden"></span>Garden Center</span>
        </div>
      </div>

      <button type="button" class="find-layers-btn" id="layersToggle" aria-pressed="false">
        <span aria-hidden="true">🛰️</span> Satellite
      </button>

      <div class="find-strip">
        <div class="find-strip-head">
          <h2>${escapeHtml(heading)}</h2>
          <span class="results-count" id="resultsCount">Loading...</span>
        </div>
        <div class="cards cards-horizontal" id="cards"></div>
      </div>
    </div>

    <section class="seo-content">
      <div class="container">
        <article class="seo-article">
          <h2>${escapeHtml(heading)}: What You Need to Know</h2>
          <p>${escapeHtml(intro)}</p>

          <h2>Best Time to Visit</h2>
          <p>${escapeHtml(page.season)}</p>

          <h2>Before You Go</h2>
          <p>${escapeHtml(page.tips)} This directory publishes aggregate star ratings only. It does not republish individual visitor reviews.</p>

          <h2>Locations in ${escapeHtml(page.state)}</h2>
          <ul class="related-links-list">
${listingItems(page.matches)}
          </ul>
        </article>
      </div>
    </section>

    <section class="seo-content related-links">
      <div class="container">
        <h2>More to Explore</h2>
        <ul class="related-links-list">
${related}
        </ul>
        <p class="related-links-all"><a href="/find">Browse all pick-your-own categories and states</a></p>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <ul class="footer-nav">
        <li><a href="/">Home</a></li>
        <li><a href="/about.html">About</a></li>
        <li><a href="/blog">Blog</a></li>
        <li><a href="/contact.html">Contact</a></li>
        <li><a href="/claim.html">Claim Your Listing</a></li>
        <li><a href="/disclaimer.html">Disclaimer</a></li>
        <li><a href="/privacy.html">Privacy</a></li>
        <li><a href="/terms.html">Terms</a></li>
        <li><a href="/sitemap.html">Sitemap</a></li>
      </ul>
      <div class="footer-bottom">
        <p>Orchards Near Me &mdash; your friendly guide to orchards, farms, and garden centers across the USA. &copy; <span id="year"></span> orchards-nearme.com</p>
      </div>
    </div>
  </footer>

  <script src="/vendor/leaflet/leaflet.js"></script>
  <script src="/js/app.js"></script>
</body>
</html>
`;
}

function updateHumanSitemap(restored) {
  if (!fs.existsSync(sitemapHtmlPath)) return;
  let html = fs.readFileSync(sitemapHtmlPath, 'utf8');
  const items = restored
    .map((page) => {
      const label = page.kind === 'city'
        ? `Orchards Near ${page.city}, ${page.state}`
        : `${page.label} in ${page.state}`;
      return `        <li><a href="/find/${page.urlSlug}">${escapeHtml(label)}</a></li>`;
    })
    .join('\n');
  const block = `      <!-- recovered-category-pages:start -->
      <h2>Restored category pages</h2>
      <ul class="sitemap-list">
${items}
      </ul>
      <!-- recovered-category-pages:end -->`;
  if (html.includes('<!-- recovered-category-pages:start -->')) {
    html = html.replace(
      /      <!-- recovered-category-pages:start -->[\s\S]*?      <!-- recovered-category-pages:end -->/,
      block
    );
  } else {
    html = html.replace('      <h2>Legal</h2>', block + '\n\n      <h2>Legal</h2>');
  }
  fs.writeFileSync(sitemapHtmlPath, html, 'utf8');
}

function main() {
  const data = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));
  const { restore, redirect } = plan(data.listings);
  const managed = new Set();
  restore.forEach((page) => managed.add(page.urlSlug));
  redirect.forEach((entry) => {
    if (entry.source.startsWith('/find/')) managed.add(entry.source.slice('/find/'.length));
  });

  // Only delete files this generator owns (the lost category/city slugs).
  const owned = new Set(
    require('./legacy-routes').CATEGORY_STATE_PAGES.map((page) => page.urlSlug)
      .concat(require('./legacy-routes').CITY_ORCHARD_PAGES.map((page) => page.urlSlug))
  );
  owned.forEach((slug) => {
    if (managed.has(slug) && !restore.some((page) => page.urlSlug === slug)) {
      const file = path.join(findDir, slug + '.html');
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
  });

  restore.forEach((page) => {
    const file = path.join(findDir, page.urlSlug + '.html');
    fs.writeFileSync(file, renderPage(page), 'utf8');
    console.log(`Restored /find/${page.urlSlug} (${page.matches.length} listings)`);
  });
  redirect
    .filter((entry) => entry.reason && entry.reason.indexOf('matching') !== -1 || (entry.reason || '').indexOf('orchards or farms') !== -1)
    .forEach((entry) => {
      console.log(`Redirect ${entry.source} -> ${entry.destination} (${entry.reason})`);
    });

  updateHumanSitemap(restore);
  console.log(`Done. Restored ${restore.length} pages.`);
}

main();
