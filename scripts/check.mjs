import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { validateCatalog } from '../lib/catalog.mjs';

for (const file of ['shop.js', 'theme.js', 'lib/catalog.mjs', 'scripts/price-store.mjs']) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const products = validateCatalog(JSON.parse(fs.readFileSync('products.json', 'utf8')));
for (const p of products) {
  if (p.image && !fs.existsSync(p.image)) {
    throw new Error(`Missing product image: ${p.image}`);
  }
}

for (const html of ['index.html', 'faq.html']) {
  const src = fs.readFileSync(html, 'utf8');
  if (/lanmaospace|supabase|auth-guard|mobile-nav/i.test(src)) {
    throw new Error(`${html} must not reference lanmaospace or auth-guard`);
  }
  if (/onclick=|onload=|<script[^>]*>[^<]/i.test(src)) {
    throw new Error(`${html} must not contain inline scripts or event handlers`);
  }
}

for (const file of ['index.html', 'faq.html', 'shop.css', 'shop.js', 'products.json']) {
  const src = fs.readFileSync(file, 'utf8');
  if (/苏哲|suzhe|上游|供货方|供货商|供应商|代理服务/i.test(src)) {
    throw new Error(`${file} must not expose upstream/supplier references to customers`);
  }
}

for (const img of fs.readdirSync('images/products')) {
  if (/^sz-|suzhe/i.test(img)) {
    throw new Error(`Product image filename exposes upstream prefix: ${img}`);
  }
}

execFileSync(process.execPath, ['scripts/price-store.mjs', '--check'], { stdio: 'inherit' });
console.log(`PASS: ${products.length} products validated, images present, pricing verified, zero leaks or main-site coupling.`);
