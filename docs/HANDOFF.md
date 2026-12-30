# 蓝昴商店（lanmao-shop）多模型协作与交接

## 多模型协作规则

- **开工先读并核对**：动手前先读 [README.md](../README.md)、本文件及本地仓库状态（`git status -sb`、`git branch -vv`、`git worktree list` 与远端 `main`），确认无未说明的并发修改或分支分叉；有冲突或无法确认时先停下报告，不覆盖未提交工作。
- **完成后更新交接**：每次阶段性工作结束前，按下方字段如实更新交接记录（只写实际执行过的命令与真实结果，不编造测试或部署状态）。
- **整合者检查 diff 和冲突**：整合者汇总多分支/多模型改动前，必须逐项检查 `git diff`、文件范围重叠与潜在冲突，并在干净目录复跑 `node scripts/check.mjs`；未经明确授权不得切分支、pull、commit、push 或部署。
- **发布边界提醒**：本项目 `wrangler.jsonc` 以 `.` 为静态资源目录，内部文档须放在 `.assetsignore` 已排除的路径（`README.md`、`docs/`）下。

## 当前交接快照（2026-12-30）

- **负责人**：外围项目协作线程（已完成任务 4A 合入修复与阶段 3 线上部署核查）
- **分支 / worktree**：主工作区 `/Users/lanmao/Documents/Codex/lanmapspace/lanmao-shop` 位于 `main`（合入 `codex/lanmao-r1-integration-lanmao-shop` `2c03fa2` → merge 提交 `f5dfc7e`，修复提交 `c2ee67b` 已推送 `origin/main`）；另存在雾灯线程关联的 T3 worktree（勿触碰）
- **文件范围**：
  - 合并分支带入：`.github/workflows/shop-checks.yml`、`scripts/check-data.mjs`、`scripts/check.mjs`、`scripts/price-store.mjs`、`scripts/shop-checks.test.mjs`、`docs/parallel/*` 及 `README.md` 中的“自动检查”段落；
  - 保留并整合：`README.md` 末尾“多模型协作与交接”段落及本文件；
  - 修复代码与交互：
    - `shop.js`：移除 `innerHTML` 改纯 DOM API，弹窗打开时不重复弹被遮挡的 `#toast`，对齐 Telegram 兜底文案并同步 Hero 图片宽高；
    - `index.html`：Hero 与 `GPT Plus CDK` / `480×480` 静态对齐，Telegram 副标题对齐，`<dialog>` 内新增 `.dialog-panel` 包装容器，资源版本号更新为 `20261229a`；
    - `shop.css`：`<dialog>` 自身 `padding: 0`，内边距与滚动移入 `.dialog-panel`，补充复制成功反馈配色；
    - `faq.html`：对齐实际在售状态与质保/交付说明，版本号同步 `20261229a`；
    - `products.json`：仅修正 Telegram 3 条 `delivery` 为“赠送会员开通（QQ 人工确认）”，**零改动任何商品价格 `price`**；
  - 数据与校验加固：
    - 删除零引用孤儿图片 `images/products/chatgpt-plus.webp`；
    - 脱敏重写 `docs/shop-image-sources.json`（保留 38 张当前引用 `.webp` 的 `file` / `width` / `height` / `bytes`）；
    - 增强 `scripts/check-data.mjs`、`scripts/check.mjs` 与 `scripts/shop-checks.test.mjs`（新增 `.webp` 真实宽高一致性、孤儿图片、`docs/` 敏感来源词与旧文件前缀扫描及 `innerHTML` 静态防线）。
- **维护边界与依赖**：
  - 零外部运行依赖，本地与 CI 校验仅依赖 Node.js；
  - **零改价红线**：未经站主明确确认禁止修改 `products.json` 任何 `price` 字段（已核对与基线 `64aeda3` 逐字一致）；
  - **静态发布边界**：`wrangler.jsonc` 以仓库根目录 `.` 为静态资源目录，内部文档须保持在 `.assetsignore` 排除的 `README.md` 与 `docs/` 下；`_headers` 负责严格 CSP 与 HTML/`products.json` 的 `no-cache` 策略。
- **线上部署核查（2026-12-30）**：
  - GitHub `check-runs`（`c2ee67b`）双绿：`shop-checks`（run `52553753144`）`success`；`Workers Builds: lanmao-shop`（Cloudflare Workers Static Assets，Build ID `7802010f-2aa1-4269-9a59-c22d1c2d6f4b`、Version ID `73ec08ea-8267-4bf7-a085-b4fb2a2ab5b5`）`success`；
  - **待确认项（无法从外部探测）**：`wrangler.jsonc`、`README.md` 与 GitHub `homepageUrl` 均未登记正式访问域名或 Cloudflare 账户的 `*.workers.dev` 子域（测试常见猜测地址均超时或 404），故本次未能直接从外部 HTTP 验证 `?v=20261229a`、`products.json` 与 `_headers` 响应头；
  - **文档偏差备注**：`README.md` 当前描述 Cloudflare Pages 连接流程，而远端实际绑定的自动构建为 Cloudflare Workers Builds（Static Assets），后续需结合站主确认的正式域名一并更正。
- **实际验证**：
  - 本机 Node `v22.24.0` 实测（`c2ee67b`）：`node scripts/check.mjs` 通过（51 项商品、22 项核价、38 张 `.webp` 尺寸与孤儿图检查、`docs/` 敏感词扫描及零 `innerHTML` 均通过）；
  - `node scripts/price-store.mjs --check` 通过（`已核价 22 项`）；
  - `node --test scripts/shop-checks.test.mjs`：**48 / 48 通过（0 失败、0 跳过）**；
  - `git diff 64aeda3 -- products.json` 确认仅改动 Telegram 3 条 `delivery` 文案，零价格变化。
- **下一步**：
  1. 请站主在 Cloudflare Dashboard 确认 `lanmao-shop` 的正式访问域名（`*.workers.dev` 或自定义域名），回填至 `README.md` / GitHub `homepageUrl` 并复测线上 `?v=20261229a`、`products.json` 与 `_headers`；
  2. 将 `README.md` 部署说明从 Cloudflare Pages 对齐为 Workers Builds（Static Assets）；
  3. 如需启用 GitHub 分支保护规则，可将 `shop-checks` 设为 `main` 的必需状态检查。

## 后续交接模板

复制以下条目并在文首或本节下方按日期追加：

```markdown
### YYYY-MM-DD <任务简述>

- **负责人**：<执行线程或开发者>
- **分支 / worktree**：<分支名与绝对路径，注明相关并发 worktree>
- **文件范围**：<新增/修改/删除文件及红线边界>
- **状态与依赖**：<合入/推送/部署状态及外部依赖>
- **实际验证**：<实际执行的命令与真实通过数，不编造>
- **下一步**：<待办项、风险或需确认决策>
```
