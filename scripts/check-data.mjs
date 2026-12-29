import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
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

export function readWebpDimensions(buffer) {
  if (buffer.length < 30 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('无效的 WebP 文件头');
  }
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }
  if (chunk === 'VP8 ') {
    const limit = Math.min(buffer.length - 7, 40);
    for (let i = 20; i <= limit; i += 1) {
      if (buffer[i] === 0x9d && buffer[i + 1] === 0x01 && buffer[i + 2] === 0x2a) {
        return {
          width: buffer.readUInt16LE(i + 3) & 0x3fff,
          height: buffer.readUInt16LE(i + 5) & 0x3fff,
        };
      }
    }
    throw new Error('无法解析 VP8 关键帧尺寸');
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  throw new Error(`不支持的 WebP 块类型：${chunk}`);
}

export function collectFiles(dir, extensions) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, extensions));
    } else if (entry.isFile() && extensions.has(extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results.sort();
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
