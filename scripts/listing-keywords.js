#!/usr/bin/env node
'use strict';

// Classifies each listing into the same keyword filters the map uses, then
// drops the copied Google review text and author. The review prose is used
// only as a classification signal and is never written to the public data file.

const fs = require('fs');
const path = require('path');

const KEYWORD_DEFS = [
  {
    slug: 'apple-picking',
    test: (item, text) =>
      item.category === 'Orchard' ||
      (text.includes('apple') &&
        (text.includes('pick') || text.includes('orchard') || text.includes('u-pick') || text.includes('u pick'))),
  },
  { slug: 'cherry-picking', test: (item, text) => text.includes('cherry') },
  {
    slug: 'berry-picking',
    test: (item, text) =>
      text.includes('berry') ||
      text.includes('berries') ||
      text.includes('strawberr') ||
      text.includes('blueberr') ||
      text.includes('raspberr') ||
      text.includes('blackberr'),
  },
  { slug: 'peach-picking', test: (item, text) => text.includes('peach') },
  { slug: 'pear-picking', test: (item, text) => /\bpears?\b/.test(text) },
  { slug: 'blueberry-picking', test: (item, text) => text.includes('blueberr') },
  { slug: 'strawberry-patch', test: (item, text) => text.includes('strawberr') },
  { slug: 'pumpkin-patch', test: (item, text) => text.includes('pumpkin') },
  {
    slug: 'u-pick-farms',
    test: (item) => item.category === 'Farm' || item.category === 'Orchard',
  },
  {
    slug: 'hayrides',
    test: (item, text) => text.includes('hayride') || text.includes('hay ride'),
  },
];

function keywordsFor(item) {
  const text = ((item.name || '') + ' ' + (item.review || '')).toLowerCase();
  return KEYWORD_DEFS.filter((def) => def.test(item, text)).map((def) => def.slug);
}

function needsPublish(item) {
  return (
    !Array.isArray(item.keywords) ||
    Object.prototype.hasOwnProperty.call(item, 'review') ||
    Object.prototype.hasOwnProperty.call(item, 'reviewAuthor')
  );
}

// Recompute keywords while review text is still present, then delete it.
function publishListing(item) {
  if (!Array.isArray(item.keywords) || item.review || item.reviewAuthor) {
    item.keywords = keywordsFor(item);
  }
  delete item.review;
  delete item.reviewAuthor;
  if (item.slug) {
    const slug = item.slug;
    delete item.slug;
    item.slug = slug;
  }
  return item;
}

function publishListings(data) {
  let changed = 0;
  data.listings.forEach((item) => {
    if (!needsPublish(item)) return;
    publishListing(item);
    changed++;
  });
  return changed;
}

function main() {
  const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
  const data = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));
  const changed = publishListings(data);
  if (changed) {
    fs.writeFileSync(listingsPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }
  const withReview = data.listings.filter((item) => item.review || item.reviewAuthor).length;
  console.log(
    `Keyword index: ${changed} listings updated, ${data.listings.length} total, ${withReview} still carrying review text.`
  );
  if (withReview) process.exit(1);
}

module.exports = {
  KEYWORD_DEFS,
  keywordsFor,
  needsPublish,
  publishListing,
  publishListings,
};

if (require.main === module) main();
