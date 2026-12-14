import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { availabilityLabels, validateCatalog } from '../lib/catalog.mjs';

export function readList(file, label) {
  const source = readFileSync(file, 'utf8');
  let rows;
  try {
    rows = JSON.parse(source);
  } catch (error) {
    // JSON.parse 的原始消息可能包含核价表片段，只保留位置。
    const position = error.message.match(/position \d+(?: \(line \d+ column \d+\))?/);
    throw new Error(`${basename(file.pathname)} JSON 格式错误${position ? ' ' + position[0] : ''}`);
  }
  if (!Array.isArray(rows)) throw new Error(`${label}必须为数组`);
  return rows;
}

export function readCatalog(file) {
  const products = readList(file, '商品列表');
  if (!products.length) throw new Error('商品列表不能为空');
  // 状态决定能否留空售价。先检查类型，避免数组被转换成有效的属性名。
  for (const [index, product] of products.entries()) {
    const status = product?.availability;
    if (status !== undefined && (typeof status !== 'string' || !Object.hasOwn(availabilityLabels, status))) {
      throw new Error(`商品 ${index + 1}：未知供货状态，应为 ${Object.keys(availabilityLabels).join('、')}`);
    }
  }
  return validateCatalog(products);
}

// 子命令继承了标准错误，失败时无需重复打印命令和调用栈。
export function runCheck(main) {
  try {
    main();
  } catch (error) {
    if (!error.status) console.error('检查失败：' + error.message);
    process.exitCode = error.status || 1;
  }
}
