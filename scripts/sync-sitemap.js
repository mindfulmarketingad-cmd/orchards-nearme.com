#!/usr/bin/env node
'use strict';

// Makes sitemap.xml list every indexable HTML page, using clean URLs.
// Redirect sources and the noindex 404 page are left out.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const HOST = 'https://www.orchards-nearme.com';
const sitemapPath = path.join(root, 'sitemap.xml');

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

function isNoindex(file) {
  const head = fs.readFileSync(file, 'utf8').slice(0, 4000).toLowerCase();
  return head.includes('noindex');
}

function metaFor(urlPath) {
  if (urlPath.startsWith('/blog/')) return { changefreq: 'yearly', priority: '0.7' };
  if (urlPath.startsWith('/find/') || urlPath.startsWith('/fruits/')) {
    return { changefreq: 'monthly', priority: '0.7' };
  }
  if (urlPath === '/claim') return { changefreq: 'monthly', priority: '0.5' };
  return { changefreq: 'monthly', priority: '0.6' };
}

function main() {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const redirectSources = new Set((vercel.redirects || []).map((entry) => entry.source));

  const indexable = new Map();
  walk(root, []).forEach((file) => {
    if (isNoindex(file)) return;
    const urlPath = toPath(file);
    if (redirectSources.has(urlPath)) return;
    indexable.set(urlPath, file);
  });

  let xml = fs.readFileSync(sitemapPath, 'utf8');
  const existing = new Set();
  xml.replace(/<loc>https:\/\/www\.orchards-nearme\.com([^<]*)<\/loc>/g, (_, urlPath) => {
    existing.add(urlPath || '/');
    return _;
  });

  const stale = [];
  existing.forEach((urlPath) => {
    if (!indexable.has(urlPath) || redirectSources.has(urlPath)) stale.push(urlPath);
  });
  stale.forEach((urlPath) => {
    const loc = HOST + (urlPath === '/' ? '/' : urlPath);
    const block = new RegExp(
      '  <url>\\s*<loc>' + loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</loc>[\\s\\S]*?</url>\\n?',
      'g'
    );
    const inline = new RegExp(
      '  <url><loc>' + loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</loc>[\\s\\S]*?</url>\\n?',
      'g'
    );
    xml = xml.replace(block, '').replace(inline, '');
  });

  const missing = [];
  indexable.forEach((_, urlPath) => {
    if (!existing.has(urlPath)) missing.push(urlPath);
  });
  missing.sort();
  const addition = missing
    .map((urlPath) => {
      const meta = metaFor(urlPath);
      const loc = HOST + (urlPath === '/' ? '/' : urlPath);
      return `  <url><loc>${loc}</loc><changefreq>${meta.changefreq}</changefreq><priority>${meta.priority}</priority></url>`;
    })
    .join('\n');
  if (addition) {
    if (!xml.includes('</urlset>')) throw new Error('sitemap.xml missing </urlset>');
    xml = xml.replace('</urlset>', addition + '\n</urlset>');
  }
  fs.writeFileSync(sitemapPath, xml, 'utf8');
  console.log(`Sitemap: added ${missing.length}, removed ${stale.length}, indexable pages ${indexable.size}.`);
}

main();
