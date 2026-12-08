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

execFileSync(process.execPath, ['scripts/price-store.mjs', '--check'], { stdio: 'inherit' });
console.log(`PASS: ${products.length} products validated, images present, pricing verified, zero main-site coupling.`);
