# 蓝昴商店（lanmao-shop）

独立静态商品目录站，免登录访问，人工 QQ（`3126477562`）核对账号与确认报价后交付。

## 特点
- **零外部依赖**：纯原生 HTML / CSS / ES Module JS，无框架、无 CDN、无登录墙。
- **视觉与性能**：三色交替区块（黑 / 浅灰 / 白），完整适配浅色与中性石墨深色模式；默认仅展示当前可咨询商品，暂未开放的参考目录折叠收纳。
- **安全与缓存**：内置 `_headers` 严格 CSP 与文档 `no-cache` 规则。

## 本地校验与核价
```bash
# 全量校验（JS 语法、目录结构、本地图片、隔离检查、核价）
node scripts/check.mjs

# 更新采购成本后重新计算标价
node scripts/price-store.mjs
node scripts/price-store.mjs --check
```

## Cloudflare Pages 部署
1. 在 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择仓库 `lanmaozdwyl/lanmao-shop`，分支选 `main`。
3. **Build command** 留空，**Build output directory** 填 `.`（或留空，默认根目录）。
4. 保存并部署即可获得独立网址（`*.pages.dev` 或绑定自定义域名）。
