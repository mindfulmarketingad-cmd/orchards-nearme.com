#!/usr/bin/env node
'use strict';

// Writes real 301 redirects into vercel.json from data already in the repo.
// Listing redirects use data/legacy-listing-slugs.json (old slug -> place ID).
// Category, city, and hub redirects come from scripts/legacy-routes.js.
// This script does not read git history. Vercel builds are shallow clones.

const fs = require('fs');
const path = require('path');
const { plan } = require('./legacy-routes');

const root = path.join(__dirname, '..');
const legacyPath = path.join(root, 'data', 'legacy-listing-slugs.json');

function destExists(destination) {
  const rel = destination.replace(/^\//, '').replace(/\/$/, '');
  if (!rel) return fs.existsSync(path.join(root, 'index.html'));
  return (
    fs.existsSync(path.join(root, rel + '.html')) ||
    fs.existsSync(path.join(root, rel, 'index.html')) ||
    fs.existsSync(path.join(root, rel))
  );
}

function sourceExists(source) {
  const rel = source.replace(/^\//, '').replace(/\/$/, '');
  return (
    fs.existsSync(path.join(root, rel + '.html')) ||
    fs.existsSync(path.join(root, rel, 'index.html'))
  );
}

function main() {
  const current = JSON.parse(fs.readFileSync(path.join(root, 'data', 'listings.json'), 'utf8'));
  const currentById = new Map(current.listings.map((item) => [item.id, item]));
  const legacy = JSON.parse(fs.readFileSync(legacyPath, 'utf8'));
  const oldSlugs = legacy.slugs || {};

  const { redirect: planned } = plan(current.listings);
  const redirects = [];
  const missing = [];

  Object.keys(oldSlugs).forEach((oldSlug) => {
    const placeId = oldSlugs[oldSlug];
    const currentItem = currentById.get(placeId);
    if (!currentItem) {
      missing.push(oldSlug + ' (place ' + placeId + ' not in current data)');
      return;
    }
    redirects.push({
      source: '/find/' + oldSlug,
      destination: '/find/' + currentItem.slug,
    });
  });

  planned.forEach((entry) => {
    redirects.push({ source: entry.source, destination: entry.destination });
  });

  if (missing.length) {
    console.error('Unresolved listing slugs:\n' + missing.join('\n'));
    process.exit(1);
  }

  const bySource = new Map();
  redirects.forEach((entry) => {
    if (bySource.has(entry.source)) {
      console.error('Duplicate redirect source ' + entry.source);
      process.exit(1);
    }
    bySource.set(entry.source, entry.destination);
  });

  const errors = [];
  bySource.forEach((destination, source) => {
    if (sourceExists(source)) errors.push('source file exists for redirect ' + source);
    if (!destExists(destination)) errors.push('missing destination ' + destination + ' for ' + source);
    if (bySource.has(destination)) errors.push('redirect chain ' + source + ' -> ' + destination);
    if (source === destination) errors.push('self redirect ' + source);
  });
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }

  const vercelPath = path.join(root, 'vercel.json');
  const vercel = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
  vercel.redirects = Array.from(bySource.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([source, destination]) => ({ source, destination, statusCode: 301 }));
  fs.writeFileSync(vercelPath, JSON.stringify(vercel, null, 2) + '\n', 'utf8');

  console.log(
    `Wrote ${vercel.redirects.length} redirects (${Object.keys(oldSlugs).length} listings, ${planned.length} other).`
  );
}

main();
