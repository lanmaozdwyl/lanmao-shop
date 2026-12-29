import { validateCatalog, productDetails, availabilityLabels } from './lib/catalog.mjs';

const QQ_NUMBER = '3126477562';
const QQ_URL = `https://wpa.qq.com/msgrd?v=3&uin=${QQ_NUMBER}&site=qq&menu=yes`;
const DARK_MEDIA_IMAGES = new Set([
  'images/products/openai-product.webp',
  'images/products/grok-logo-white.webp',
]);

let allProducts = [];
let activeCategory = '全部';
let searchQuery = '';
let toastTimer = null;

const el = id => document.getElementById(id);

function formatPrice(price) {
  if (typeof price !== 'number' || !Number.isFinite(price)) return '暂未报价';
  return Number.isInteger(price) ? `¥${price}` : `¥${price.toFixed(2)}`;
}

function getMark(product) {
  const clean = (product.category || product.name || '?').replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '');
  return clean.slice(0, 2).toUpperCase() || 'AI';
}

function showToast(msg) {
  const t = el('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

async function copyQQ(feedbackEl) {
  const dialogOpen = Boolean(el('detail-dialog')?.open);
  try {
    await navigator.clipboard.writeText(QQ_NUMBER);
    if (!dialogOpen) showToast(`已复制店主 QQ：${QQ_NUMBER}`);
    if (feedbackEl) {
      feedbackEl.dataset.state = 'copied';
      feedbackEl.textContent = `已复制 QQ：${QQ_NUMBER}，打开 QQ 搜索添加并备注商品名称`;
    }
  } catch {
    if (!dialogOpen) showToast(`请手动复制 QQ：${QQ_NUMBER}`);
    if (feedbackEl) {
      feedbackEl.dataset.state = 'manual';
      feedbackEl.textContent = `请手动复制 QQ：${QQ_NUMBER}`;
    }
  }
}

function createCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.dataset.availability = product.availability || 'consult';

  const media = document.createElement('div');
  media.className = 'product-media' + (DARK_MEDIA_IMAGES.has(product.image) ? ' product-media--dark' : '');
  if (product.image) {
    const img = document.createElement('img');
    img.src = product.image;
    img.alt = product.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    if (product.imageWidth) img.width = product.imageWidth;
    if (product.imageHeight) img.height = product.imageHeight;
    img.onerror = () => {
      media.textContent = getMark(product);
      media.className = 'product-media product-media--fallback';
    };
    media.append(img);
  } else {
    media.textContent = getMark(product);
    media.className = 'product-media product-media--fallback';
  }

  const cat = document.createElement('div');
  cat.className = 'product-cat';
  cat.textContent = product.category;

  const title = document.createElement('h3');
  title.className = 'product-name';
  title.textContent = product.name;

  const priceRow = document.createElement('div');
  priceRow.className = 'product-price-row';
  const price = document.createElement('span');
  price.className = 'product-price tnum';
  price.textContent = formatPrice(product.price);
  const period = document.createElement('span');
  period.className = 'product-period';
  period.textContent = product.period;
  priceRow.append(price, period);

  const badges = document.createElement('div');
  badges.className = 'product-badges';
  const status = document.createElement('span');
  const isOff = product.availability === 'unavailable';
  status.className = 'badge ' + (isOff ? 'badge-off' : 'badge-consult');
  status.textContent = availabilityLabels[product.availability] || '供货请咨询';
  badges.append(status);
  if (product.warranty) {
    const w = document.createElement('span');
    w.className = 'badge ' + (product.warranty === '无质保' ? 'badge-nowarranty' : 'badge-warranty');
    w.textContent = product.warranty;
    badges.append(w);
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'product-cta';
  btn.textContent = isOff ? '查看规格' : '了解与咨询 ↗';
  btn.addEventListener('click', () => openDetail(product));

  card.append(media, cat, title, priceRow, badges, btn);
  return card;
}

function openDetail(product) {
  const dialog = el('detail-dialog');
  if (!dialog) return;
  const isOff = product.availability === 'unavailable';

  el('detail-category').textContent = product.category;
  el('detail-title').textContent = product.name;
  el('detail-price').textContent = `${formatPrice(product.price)} · ${product.period}`;
  el('detail-note').textContent = product.note;

  const meta = el('detail-meta');
  meta.replaceChildren();
  for (const [k, v] of productDetails(product)) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    meta.append(dt, dd);
  }

  el('detail-steps-box').hidden = isOff;
  const qqLink = el('detail-qq-link');
  qqLink.hidden = isOff;
  qqLink.href = QQ_URL;
  el('detail-actions').hidden = isOff;
  const feedbackEl = el('detail-copy-feedback');
  delete feedbackEl.dataset.state;
  feedbackEl.textContent = isOff
    ? '该商品当前暂未开放接单，仅供参考规格。'
    : `接单 QQ：${QQ_NUMBER}（添加时请备注「${product.name}」）`;

  dialog.showModal();
}

function renderHeroAndPlans() {
  const featured = allProducts.find(p => p.name === 'GPT Plus CDK' && p.availability !== 'unavailable')
    || allProducts.find(p => p.availability !== 'unavailable');
  if (featured) {
    el('hero-kicker').textContent = `${featured.category} · 精选订阅`;
    el('hero-title').textContent = featured.name;
    el('hero-sub').textContent = featured.note;
    const heroPrice = el('hero-price');
    const periodSpan = document.createElement('span');
    periodSpan.textContent = `/ ${featured.period}`;
    heroPrice.replaceChildren(`${formatPrice(featured.price)} `, periodSpan);
    if (featured.image) {
      const heroArt = el('hero-art');
      heroArt.src = featured.image;
      heroArt.alt = featured.name;
      if (featured.imageWidth) heroArt.width = featured.imageWidth;
      if (featured.imageHeight) heroArt.height = featured.imageHeight;
    }
    el('hero-cta').onclick = () => openDetail(featured);
  }

  const tgPlans = allProducts.filter(p => p.category === 'Telegram' && p.availability !== 'unavailable');
  const plansSec = el('plans-section');
  const planGrid = el('plan-grid');
  if (!tgPlans.length) {
    plansSec.hidden = true;
    return;
  }
  planGrid.replaceChildren();
  for (const plan of tgPlans) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plan-card';
    const left = document.createElement('div');
    const per = document.createElement('span');
    per.className = 'plan-period';
    per.textContent = plan.period;
    const note = document.createElement('span');
    note.className = 'plan-note';
    note.textContent = plan.delivery || 'QQ 人工确认';
    left.append(per, note);
    const pr = document.createElement('span');
    pr.className = 'plan-price tnum';
    pr.textContent = formatPrice(plan.price);
    btn.append(left, pr);
    btn.addEventListener('click', () => openDetail(plan));
    planGrid.append(btn);
  }
}

function renderFilters() {
  const activeItems = allProducts.filter(p => p.availability !== 'unavailable');
  const cats = ['全部', ...new Set(activeItems.map(p => p.category))];
  const bar = el('filter-bar');
  bar.replaceChildren();
  for (const cat of cats) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-pill';
    btn.textContent = cat;
    btn.setAttribute('aria-pressed', String(cat === activeCategory));
    btn.addEventListener('click', () => {
      activeCategory = cat;
      renderFilters();
      renderCatalog();
    });
    bar.append(btn);
  }
}

function matchesQuery(p, q) {
  if (!q) return true;
  const hay = `${p.name} ${p.category} ${p.period} ${p.note} ${p.delivery || ''}`.toLowerCase();
  return hay.includes(q);
}

function renderCatalog() {
  const q = searchQuery.trim().toLowerCase();
  const activeList = allProducts.filter(p =>
    p.availability !== 'unavailable'
    && (activeCategory === '全部' || p.category === activeCategory)
    && matchesQuery(p, q)
  );
  const archiveList = allProducts.filter(p =>
    p.availability === 'unavailable'
    && (activeCategory === '全部' || p.category === activeCategory)
    && matchesQuery(p, q)
  );

  const activeGrid = el('active-grid');
  activeGrid.replaceChildren(...activeList.map(createCard));
  el('empty-state').hidden = activeList.length > 0;
  el('result-meta').textContent = `当前可咨询 ${activeList.length} 项` + (archiveList.length ? ` · 另有 ${archiveList.length} 项暂未开放` : '');

  const disc = el('archive-disclosure');
  if (archiveList.length) {
    disc.hidden = false;
    el('archive-summary').textContent = `查看暂未开放的参考目录（${archiveList.length} 项）`;
    el('archive-grid').replaceChildren(...archiveList.map(createCard));
    if (q && activeList.length === 0) disc.open = true;
  } else {
    disc.hidden = true;
  }
}

async function init() {
  const dialog = el('detail-dialog');
  el('detail-close')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  el('detail-copy-qq')?.addEventListener('click', () => copyQQ(el('detail-copy-feedback')));
  el('copy-qq-inline')?.addEventListener('click', () => copyQQ(null));
  el('search-input')?.addEventListener('input', e => {
    searchQuery = e.target.value;
    renderCatalog();
  });

  try {
    const res = await fetch('products.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allProducts = validateCatalog(await res.json());
    renderHeroAndPlans();
    renderFilters();
    renderCatalog();
  } catch (err) {
    el('result-meta').textContent = `目录加载失败：${err.message}`;
  }
}

init();
