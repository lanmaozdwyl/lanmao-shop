import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const fullCheck = ['scripts/check.mjs'];
const priceCheck = ['scripts/price-store.mjs', '--check'];
const image = 'images/products/sample.png';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

// 只复制检查所需代码和页面。商品、核价行和图片全部在本用例的目录内生成。
function fixture(t, change) {
  const dir = mkdtempSync(join(tmpdir(), 'lanmao-r1-shop-checks-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const folder of ['scripts', 'lib', 'images/products']) {
    mkdirSync(join(dir, folder), { recursive: true });
  }
  for (const file of [
    'scripts/check.mjs', 'scripts/check-data.mjs', 'scripts/price-store.mjs', 'lib/catalog.mjs',
    'shop.js', 'theme.js', 'shop.css', 'index.html', 'faq.html',
  ]) {
    copyFileSync(new URL('../' + file, import.meta.url), join(dir, file));
  }
  writeFileSync(join(dir, image), png);
  const common = { category: '样本', period: '次', note: '测试' };
  const sample = {
    dir,
    products: [
      { ...common, name: '甲', availability: 'consult', price: 10, image },
      { ...common, name: '乙', availability: 'unavailable', price: null },
      { ...common, name: '丙', availability: 'available', price: 2.47, units: 2, image },
    ],
    costs: [
      { name: '甲', cost: 9, targetPercent: 10 },
      { name: '丙', cost: 1.11, targetPercent: 10, units: 2, priceDecimals: 2 },
    ],
  };
  change?.(sample);
  for (const [file, value] of [['products.json', sample.products], ['scripts/store-pricing.json', sample.costs]]) {
    writeFileSync(join(dir, file), typeof value === 'string' ? value : JSON.stringify(value));
  }
  return dir;
}

function run(dir, args, diagnostic) {
  const snapshot = () => ['products.json', 'scripts/store-pricing.json'].map(file => readFileSync(join(dir, file), 'utf8'));
  const before = snapshot();
  const result = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 15_000 });
  assert.ifError(result.error);
  assert.deepEqual(snapshot(), before, '检查不得改写商品或核价表');
  assert.equal(result.signal, null);
  assert.equal(result.status, diagnostic ? 1 : 0, args.join(' ') + '\n' + result.stdout + result.stderr);
  if (diagnostic) {
    assert.doesNotMatch(result.stderr, /ENOENT|MODULE_NOT_FOUND|Cannot find module|PRIVATE_SAMPLE/);
    assert.match(result.stderr, diagnostic);
    assert.doesNotMatch(result.stdout, /PASS:|已核价/);
  } else {
    assert.match(result.stdout, /已核价 2 项/);
    if (args === fullCheck) assert.match(result.stdout, /PASS: 3 products validated/);
  }
}

test('正常目录允许无报价参考项、共用图片和按数量核算的小数价格', t => {
  const dir = fixture(t);
  run(dir, fullCheck);
  run(dir, priceCheck);
});

test('暂不可供货的商品可以保留有效标价', t => {
  run(fixture(t, s => { s.products[0].availability = 'unavailable'; }), fullCheck);
});

// 独立写出合成样本应得的报价，不用待测公式生成期望值。
for (const [name, cost, targetPercent, priceDecimals, price] of [
  ['目标比例下限', 95, 5, 0, 100],
  ['目标比例上限', 85, 15, 0, 100],
  ['整数售价上调至可用下限', 9.20, 5, 0, 10],
  ['整数售价下调至可用上限', 8.80, 15, 0, 10],
  ['整数售价半数进位', 9.45, 10, 0, 11],
  ['按分核价', 0.19, 5, 2, 0.20],
]) {
  test(name, t => {
    const dir = fixture(t, s => {
      Object.assign(s.costs[0], { cost, targetPercent, priceDecimals });
      s.products[0].price = price;
    });
    run(dir, priceCheck);
    run(dir, fullCheck);
  });
}

const catalogErrors = [
  ['目录不是数组', s => { s.products = {}; }, /商品列表必须为数组/],
  ['目录和核价表同时清空', s => { s.products = []; s.costs = []; }, /商品列表不能为空/],
  ['目录 JSON 损坏', s => { s.products = '[{'; }, /products\.json.*JSON.*错误/],
  ['商品行为空', s => { s.products[0] = null; }, /商品 1：格式不正确/],
  ['必填内容空白', s => { s.products[1].note = ' '; }, /商品 2：note 不能为空/],
  ['商品重名', s => { s.products[1].name = '甲'; }, /商品 2：名称重复/],
  ['引用文件缺失', s => { s.products[0].image = 'images/products/missing.png'; }, /商品 1.*图片.*不存在.*missing\.png/],
  ['图片名大小写不符', s => { s.products[0].image = 'images/products/Sample.png'; }, /商品 1.*图片.*大小写.*Sample\.png/],
  ['图片目录缺失', s => { rmSync(join(s.dir, 'images/products'), { recursive: true }); }, /图片目录不存在.*images\/products/],
  ['无效图片路径', s => { s.products[0].image = '../outside.png'; }, /商品 1：图片须使用 images\/products/],
  ['空图片', s => { writeFileSync(join(s.dir, image), ''); }, /商品 1.*图片.*空.*sample\.png/],
  ['目录冒充图片', s => { rmSync(join(s.dir, image)); mkdirSync(join(s.dir, image)); }, /商品 1.*图片.*文件.*sample\.png/],
  ['负售价', s => { s.products[0].price = -1; }, /商品 1：价格必须为非负数字/],
  ['字符串售价', s => { s.products[0].price = '10'; }, /商品 1：价格必须为非负数字/],
  ['可咨询商品缺少报价', s => { s.products[0].price = null; }, /商品 1：价格必须为非负数字/],
  ['未知供货状态', s => { s.products[0].availability = 'unknown'; }, /商品 1：未知供货状态/],
  ['空报价时优先指出错误状态', s => { s.products[1].availability = 'unknown'; }, /商品 2：未知供货状态/],
  ['供货状态误写为数组', s => { s.products[0].availability = ['consult']; }, /商品 1：未知供货状态/],
];

for (const [name, change, diagnostic] of catalogErrors) {
  test(name, t => run(fixture(t, change), fullCheck, diagnostic));
}

const pricingErrors = [
  ['整数售价偏差', s => { s.products[0].price++; }, /售价与成本表不符：甲/],
  ['小数售价偏差一分', s => { s.products[2].price = 2.48; }, /售价与成本表不符：丙/],
  ['交付数量不符', s => { s.products[2].units = 1; }, /商品交付数量与成本表不符：丙/],
  ['漏核有标价商品', s => { s.costs.pop(); }, /有标价商品缺少成本依据：丙/],
  ['核价商品不存在', s => { s.costs[0].name = '丁'; }, /目录中找不到：丁/],
  ['核价行重复', s => { s.costs.push(s.costs[0]); }, /核价.*重复.*甲/],
  ['核价表不是数组', s => { s.costs = {}; }, /核价表必须为数组/],
  ['核价表 JSON 损坏且不回显内容', s => { s.costs = 'PRIVATE_SAMPLE'; }, /store-pricing\.json.*JSON.*错误/],
  ['空核价行', s => { s.costs[0] = null; }, /核价第 1 项.*格式不正确/],
  ['成本类型错误', s => { s.costs[0].cost = '9'; }, /无效成本：甲/],
  ['成本折算为零分', s => { s.costs[0].cost = 0.001; s.products[0].price = 0; }, /无效成本.*甲/],
  ['目标比例超出既有范围', s => { s.costs[0].targetPercent = 100; }, /无效目标比例.*甲/],
  ['没有可用整数售价', s => { s.costs[0].cost = 0.50; }, /没有满足.*可用售价：甲/],
  ['不支持的精度', s => { s.costs[0].priceDecimals = 1; }, /无效价格精度：甲/],
  ['无效销售数量', s => { s.costs[0].units = 0; }, /无效销售数量：甲/],
];

for (const [name, change, diagnostic] of pricingErrors) {
  test(name, t => {
    const dir = fixture(t, change);
    run(dir, priceCheck, diagnostic);
    run(dir, fullCheck, diagnostic);
  });
}

// 1x1 VP8L WebP sample bytes (RIFF + WEBP + VP8L)
const validWebp1x1 = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=', 'base64');

test('WebP 尺寸匹配通过校验', t => {
  const dir = fixture(t, s => {
    writeFileSync(join(s.dir, 'images/products/ok.webp'), validWebp1x1);
    s.products[0].image = 'images/products/ok.webp';
    s.products[0].imageWidth = 1;
    s.products[0].imageHeight = 1;
  });
  run(dir, fullCheck);
});

const extraChecks = [
  ['WebP 宽高与目录声明不符', s => {
    writeFileSync(join(s.dir, 'images/products/bad-dim.webp'), validWebp1x1);
    s.products[0].image = 'images/products/bad-dim.webp';
    s.products[0].imageWidth = 480;
    s.products[0].imageHeight = 480;
  }, /WebP 图片尺寸与目录不符/],
  ['损坏的 WebP 文件头', s => {
    writeFileSync(join(s.dir, 'images/products/broken.webp'), Buffer.from('not-a-webp'));
    s.products[0].image = 'images/products/broken.webp';
    s.products[0].imageWidth = 1;
    s.products[0].imageHeight = 1;
  }, /无效的 WebP 文件头/],
  ['docs 目录包含敏感来源词', s => {
    mkdirSync(join(s.dir, 'docs'), { recursive: true });
    writeFileSync(join(s.dir, 'docs/leak.json'), '{"source":"https://suzhe.ai/x"}');
  }, /docs\/leak\.json.*敏感来源词/],
  ['docs 目录包含旧文件前缀', s => {
    mkdirSync(join(s.dir, 'docs'), { recursive: true });
    writeFileSync(join(s.dir, 'docs/legacy.md'), 'file: images/products/sz-old.webp');
  }, /docs\/legacy\.md.*敏感来源词/],
  ['存在未被引用孤儿图片', s => {
    writeFileSync(join(s.dir, 'images/products/orphan.png'), png);
  }, /孤儿图片.*orphan\.png/],
  ['shop.js 包含 innerHTML', s => {
    const jsPath = join(s.dir, 'shop.js');
    writeFileSync(jsPath, readFileSync(jsPath, 'utf8') + '\n// x.innerHTML = y;\n');
  }, /不得使用 innerHTML/],
];

for (const [name, change, diagnostic] of extraChecks) {
  test(name, t => run(fixture(t, change), fullCheck, diagnostic));
}
