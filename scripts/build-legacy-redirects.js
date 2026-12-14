#!/usr/bin/env node
'use strict';

// Writes real 301 redirects into vercel.json.
// Listing redirects are matched by Google place ID from the July slug scheme
// on origin/claude/listing-card-distance-input-9ggh0c. The CSV lists which
// old listing URLs lost traffic; this script checks each one against that
// place ID and the current slug.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { plan } = require('./legacy-routes');

const root = path.join(__dirname, '..');
const csvPath = process.argv[2] || '/home/ubuntu/.cursor/projects/workspace/uploads/orchards-nearme.com_0429.csv';

function parseCSV(text) {
  const rows = [];
  let i = 0;
  function parseRow() {
    const fields = [];
    let cur = '';
    let quoted = false;
    while (i < text.length) {
      const c = text[i++];
      if (quoted) {
        if (c === '"') {
          if (text[i] === '"') {
            cur += '"';
            i++;
          } else {
            quoted = false;
          }
        } else {
          cur += c;
        }
      } else if (c === '"') {
        quoted = true;
      } else if (c === ',') {
        fields.push(cur);
        cur = '';
      } else if (c === '\n') {
        fields.push(cur);
        return fields;
      } else if (c !== '\r') {
        cur += c;
      }
    }
    if (cur.length || fields.length) fields.push(cur);
    return fields;
  }
  const header = parseRow();
  while (i < text.length) {
    const fields = parseRow();
    if (fields.length === 1 && fields[0] === '') continue;
    const row = {};
    header.forEach((key, index) => {
      row[key] = fields[index] || '';
    });
    rows.push(row);
  }
  return rows;
}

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
  const oldRaw = execFileSync(
    'git',
    ['show', 'origin/claude/listing-card-distance-input-9ggh0c:data/listings.json'],
    { cwd: root, maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' }
  );
  const old = JSON.parse(oldRaw);
  const oldBySlug = new Map(old.listings.map((item) => [item.slug, item]));

  const rows = parseCSV(fs.readFileSync(csvPath, 'utf8'));
  const listingRows = rows.filter((row) => row.page_type.indexOf('individual listing') !== -1);
  const otherRows = rows.filter((row) => row.page_type.indexOf('individual listing') === -1);

  const { redirect: planned, restore } = plan(current.listings);
  const plannedBySource = new Map(planned.map((entry) => [entry.source, entry]));
  const restoredSources = new Set(restore.map((page) => page.source));

  const mismatches = [];
  const missingOld = [];
  const redirects = [];

  listingRows.forEach((row) => {
    const source = new URL(row.url).pathname;
    const oldSlug = source.replace(/^\/find\//, '');
    const oldItem = oldBySlug.get(oldSlug);
    const suggested = (row.suggested_action.match(/->\s*(\/find\/[a-z0-9-]+)/) || [])[1];
    if (!oldItem) {
      missingOld.push(oldSlug);
      if (!suggested) return;
      redirects.push({ source, destination: suggested, reason: 'csv suggestion; place id missing' });
      return;
    }
    const currentItem = currentById.get(oldItem.id);
    if (!currentItem) {
      missingOld.push(oldSlug + ' (place ' + oldItem.id + ' not in current data)');
      return;
    }
    const destination = '/find/' + currentItem.slug;
    if (suggested && suggested !== destination) {
      mismatches.push({ source, placeId: oldItem.id, name: oldItem.name, suggested, destination });
    }
    redirects.push({
      source,
      destination,
      reason: 'place ' + oldItem.id,
    });
  });

  otherRows.forEach((row) => {
    const source = new URL(row.url).pathname.replace(/\/$/, '') || '/';
    if (restoredSources.has(source)) return;
    const plannedEntry = plannedBySource.get(source);
    if (!plannedEntry) {
      console.error('No planned outcome for ' + source);
      process.exitCode = 1;
      return;
    }
    redirects.push(plannedEntry);
  });

  if (missingOld.length || process.exitCode) {
    console.error('Unresolved listing slugs:\n' + missingOld.join('\n'));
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

  console.log(`Wrote ${vercel.redirects.length} redirects.`);
  console.log(`Listing redirects: ${listingRows.length}. Place-id mismatches vs CSV suggestion: ${mismatches.length}.`);
  mismatches.forEach((item) => {
    console.log(`  MISMATCH ${item.source} suggested ${item.suggested} place-id ${item.destination} (${item.name})`);
  });
}

main();
