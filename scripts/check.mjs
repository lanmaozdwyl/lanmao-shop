import fs from 'node:fs';
import { basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { collectFiles, readCatalog, readWebpDimensions, runCheck } from './check-data.mjs';

const UPSTREAM_PATTERN = /苏哲|suzhe|上游|供货方|供货商|供应商|代理服务|\bsz-/i;
const DOC_EXTENSIONS = new Set(['.json', '.md', '.txt']);

runCheck(() => {
  for (const file of ['shop.js', 'theme.js', 'lib/catalog.mjs', 'scripts/price-store.mjs']) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    if (['shop.js', 'theme.js'].includes(file)) {
      const code = fs.readFileSync(file, 'utf8');
      if (/\.innerHTML\b/.test(code)) {
        throw new Error(`${file} 不得使用 innerHTML`);
      }
    }
  }

  const products = readCatalog(new URL('../products.json', import.meta.url));
  const imageDir = 'images/products';
  if (!fs.lstatSync(imageDir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`图片目录不存在或不是目录：${imageDir}`);
  }
  const images = new Set(fs.readdirSync(imageDir));
  const referencedImages = new Set();
  for (const [index, product] of products.entries()) {
    const { image } = product;
    if (!image) continue;
    const filename = basename(image);
    // 按磁盘上的文件名精确匹配，避免大小写错误只在 Linux 上暴露。
    if (!images.has(filename)) {
      throw new Error(`商品 ${index + 1}：图片不存在（请检查大小写） ${image}`);
    }
    const file = fs.lstatSync(image);
    if (!file.isFile() || !file.size) throw new Error(`商品 ${index + 1}：图片须为非空普通文件 ${image}`);
    referencedImages.add(filename);
    if (filename.toLowerCase().endsWith('.webp')) {
      const { width, height } = readWebpDimensions(fs.readFileSync(image));
      if (product.imageWidth !== width || product.imageHeight !== height) {
        throw new Error(
          `商品 ${index + 1}：WebP 图片尺寸与目录不符 ${image}（实际 ${width}x${height}，目录 ${product.imageWidth}x${product.imageHeight}）`,
        );
      }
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
    for (const match of src.matchAll(/images\/products\/([a-zA-Z0-9._-]+)/g)) {
      referencedImages.add(match[1]);
    }
  }

  for (const file of ['index.html', 'faq.html', 'shop.css', 'shop.js', 'products.json']) {
    const src = fs.readFileSync(file, 'utf8');
    if (UPSTREAM_PATTERN.test(src)) {
      throw new Error(`${file} must not expose upstream/supplier references to customers`);
    }
  }

  if (fs.lstatSync('docs', { throwIfNoEntry: false })?.isDirectory()) {
    for (const docFile of collectFiles('docs', DOC_EXTENSIONS)) {
      const src = fs.readFileSync(docFile, 'utf8');
      if (UPSTREAM_PATTERN.test(src)) {
        throw new Error(`${docFile} 包含未清理的敏感来源词或旧文件前缀`);
      }
    }
  }

  for (const img of images) {
    if (/^sz-|suzhe/i.test(img)) {
      throw new Error(`Product image filename exposes upstream prefix: ${img}`);
    }
    if (!referencedImages.has(img)) {
      throw new Error(`存在未被引用的孤儿图片：${imageDir}/${img}`);
    }
  }

  execFileSync(process.execPath, ['scripts/price-store.mjs', '--check'], { stdio: 'inherit' });
  console.log(`PASS: ${products.length} products validated, images present, pricing verified, zero leaks or main-site coupling.`);
});
