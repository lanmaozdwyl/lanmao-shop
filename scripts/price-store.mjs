import { writeFileSync } from 'node:fs';
import { readCatalog, readList, runCheck } from './check-data.mjs';

runCheck(() => {
  const check = process.argv.includes('--check');
  const catalogFile = new URL('../products.json', import.meta.url);
  // 手动重算前，目录中的售价可能尚未填写。只读核价要求目录已经有效。
  const catalog = check ? readCatalog(catalogFile) : readList(catalogFile, '商品列表');
  const costs = readList(new URL('./store-pricing.json', import.meta.url), '核价表');
  const names = new Set();
  for (const [index, item] of costs.entries()) {
    if (typeof item?.name !== 'string' || !item.name.trim()) {
      throw new Error(`核价第 ${index + 1} 项格式不正确，须包含商品名称`);
    }
    const { name, cost, targetPercent, units = 1, priceDecimals = 0 } = item;
    if (names.has(name)) throw new Error('核价名称重复：' + name);
    names.add(name);
    const row = catalog.find(p => p.name === name);
    if (!row) throw new Error('目录中找不到：' + name);
    if (!Number.isSafeInteger(units) || units < 1) throw new Error('无效销售数量：' + name);
    if (![0, 2].includes(priceDecimals)) throw new Error('无效价格精度：' + name);
    if (!Number.isFinite(targetPercent) || targetPercent < 5 || targetPercent > 15) {
      throw new Error('无效目标比例：' + name);
    }
    if (!Number.isFinite(cost) || cost <= 0) throw new Error('无效成本：' + name);
    const costCents = Math.round(cost * 100) * units;
    if (!Number.isSafeInteger(costCents) || costCents <= 0) {
      throw new Error('无效成本：' + name);
    }
    const scale = 10 ** priceDecimals;
    const minimum = Math.ceil(costCents * scale / 95);
    const maximum = Math.floor(costCents * scale / 85);
    if (minimum > maximum) throw new Error('当前规格没有满足 5%–15% 毛利的可用售价：' + name);
    const price = Math.min(maximum, Math.max(minimum, Math.round(costCents * scale / (100 - targetPercent)))) / scale;
    if ((row.units ?? 1) !== units) throw new Error('商品交付数量与成本表不符：' + name);
    if (check && price !== row.price) throw new Error('售价与成本表不符：' + name);
    if (!check) row.price = price;
  }
  const missing = catalog.find(p => p.price !== null && !names.has(p.name));
  if (missing) throw new Error('有标价商品缺少成本依据：' + missing.name);
  if (!check) writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n');
  console.log('已核价', costs.length, '项');
});
