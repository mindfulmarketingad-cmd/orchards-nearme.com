#!/usr/bin/env node
'use strict';

// Removes copied Google review quotes and author names from already generated
// listing HTML. Aggregate star ratings and review counts stay.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const findDir = path.join(root, 'find');

function stripFile(file) {
  let html = fs.readFileSync(file, 'utf8');
  const original = html;
  if (html.includes('card-review')) {
    html = html.replace(/[ \t]*<blockquote class="card-review">[\s\S]*?<\/blockquote>\n?/g, '');
    html = html.replace(/<h2>Reviews<\/h2>/g, '<h2>Rating</h2>');
  }
  html = html.replace(
    /hours info, reviews, and contact details/g,
    'hours info, ratings, and contact details'
  );
  html = html.replace(
    /View address, directions, and reviews\./g,
    'View address, directions, and ratings.'
  );
  if (html !== original) {
    fs.writeFileSync(file, html, 'utf8');
    return true;
  }
  return false;
}

function main() {
  let changed = 0;
  fs.readdirSync(findDir).forEach((name) => {
    if (!name.endsWith('.html')) return;
    if (stripFile(path.join(findDir, name))) changed++;
  });
  const partners = path.join(root, 'partners', 'index.html');
  if (fs.existsSync(partners)) {
    let html = fs.readFileSync(partners, 'utf8');
    const next = html.replace(
      'hours info, directions, and reviews.',
      'hours info, directions, and ratings.'
    );
    if (next !== html) {
      fs.writeFileSync(partners, next, 'utf8');
      changed++;
    }
  }
  const leftover = [];
  fs.readdirSync(findDir).forEach((name) => {
    if (!name.endsWith('.html')) return;
    const html = fs.readFileSync(path.join(findDir, name), 'utf8');
    if (html.includes('card-review') || html.includes('<cite>')) leftover.push(name);
  });
  console.log(`Unpublished copied reviews in ${changed} files.`);
  if (leftover.length) {
    console.error('Review quotes still present in ' + leftover.slice(0, 10).join(', '));
    process.exit(1);
  }
}

main();
