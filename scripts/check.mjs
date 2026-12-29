import fs from 'node:fs';
import { basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readCatalog, runCheck } from './check-data.mjs';

runCheck(() => {
  for (const file of ['shop.js', 'theme.js', 'lib/catalog.mjs', 'scripts/price-store.mjs']) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }

  const products = readCatalog(new URL('../products.json', import.meta.url));
  const imageDir = 'images/products';
  if (!fs.lstatSync(imageDir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`图片目录不存在或不是目录：${imageDir}`);
  }
  const images = new Set(fs.readdirSync(imageDir));
  for (const [index, product] of products.entries()) {
    const { image } = product;
    if (!image) continue;
    // 按磁盘上的文件名精确匹配，避免大小写错误只在 Linux 上暴露。
    if (!images.has(basename(image))) {
      throw new Error(`商品 ${index + 1}：图片不存在（请检查大小写） ${image}`);
    }
    const file = fs.lstatSync(image);
    if (!file.isFile() || !file.size) throw new Error(`商品 ${index + 1}：图片须为非空普通文件 ${image}`);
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

  for (const img of images) {
    if (/^sz-|suzhe/i.test(img)) {
      throw new Error(`Product image filename exposes upstream prefix: ${img}`);
    }
  }

  execFileSync(process.execPath, ['scripts/price-store.mjs', '--check'], { stdio: 'inherit' });
  console.log(`PASS: ${products.length} products validated, images present, pricing verified, zero leaks or main-site coupling.`);
});
