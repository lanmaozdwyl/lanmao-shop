# 蓝昴商店（lanmao-shop）多模型协作与交接

## 多模型协作规则

- **开工先读并核对**：动手前先读 [README.md](../README.md)、本文件及本地仓库状态（`git status -sb`、`git branch -vv`、`git worktree list` 与远端 `main`），确认无未说明的并发修改或分支分叉；有冲突或无法确认时先停下报告，不覆盖未提交工作。
- **完成后更新交接**：每次阶段性工作结束前，按下方字段如实更新交接记录（只写实际执行过的命令与真实结果，不编造测试或部署状态）。
- **整合者检查 diff 和冲突**：整合者汇总多分支/多模型改动前，必须逐项检查 `git diff`、文件范围重叠与潜在冲突，并在干净目录复跑 `node scripts/check.mjs`；未经明确授权不得切分支、pull、commit、push 或部署。
- **发布边界提醒**：本项目 `wrangler.jsonc` 以 `.` 为静态资源目录，内部文档须放在 `.assetsignore` 已排除的路径（`README.md`、`docs/`）下。

## 当前交接快照（2026-12-29）

- **负责人**：外围项目协作线程（已承接产品总控任务 4A：`lanmao-shop` 校验分支合入与 6 项缺陷清零）
- **分支 / worktree**：主工作区 `/Users/lanmao/Documents/Codex/lanmapspace/lanmao-shop` 位于 `main`（已无损合入 `codex/lanmao-r1-integration-lanmao-shop` `2c03fa2` → merge 提交 `f5dfc7e`）；另存在雾灯线程关联的 T3 worktree（勿触碰）
- **文件范围**：
  - 合并分支带入：`.github/workflows/shop-checks.yml`、`scripts/check-data.mjs`、`scripts/check.mjs`、`scripts/price-store.mjs`、`scripts/shop-checks.test.mjs`、`docs/parallel/*` 及 `README.md` 中的“自动检查”段落；
  - 保留并整合：`README.md` 末尾“多模型协作与交接”段落及本文件；
  - 修复代码与交互：`shop.js`（移除 `innerHTML` 改纯 DOM API、弹窗打开时不重复弹被遮挡的 `#toast`、Telegram 兜底文案对齐、同步 Hero 图片宽高）、`index.html`（Hero 与 `GPT Plus CDK` / `480×480` 静态对齐、Telegram 副标题对齐、`<dialog>` 内新增 `.dialog-panel` 包装容器、资源版本号更新为 `20261229a`）、`shop.css`（`<dialog>` 自身 `padding: 0`、内边距与滚动移入 `.dialog-panel`、复制成功反馈配色）、`faq.html`（对齐实际在售状态与质保/交付说明，版本号同步 `20261229a`）、`products.json`（仅修正 Telegram 3 条 `delivery` 为“赠送会员开通（QQ 人工确认）”，**零改动任何商品价格 `price`**）；
  - 数据与校验加固：删除零引用孤儿图片 `images/products/chatgpt-plus.webp`；脱敏重写 `docs/shop-image-sources.json`（保留 38 张当前引用 `.webp` 的 `file`/`width`/`height`/`bytes`）；增强 `scripts/check-data.mjs`、`scripts/check.mjs`（新增 `.webp` 真实宽高一致性、孤儿图片、`docs/` 敏感来源词与旧文件前缀扫描及 `innerHTML` 静态防线）和 `scripts/shop-checks.test.mjs`。
- **状态与依赖**：零外部运行依赖，本地与 CI 校验依赖 Node.js；待 `main` 推送至 GitHub 后将触发 `Shop checks` 工作流；`products.json` 全部价格字段与 `64aeda3` 逐字一致。
- **实际验证**：在本机 Node `v22.24.0` 实测：`node scripts/check.mjs` 通过（51 项商品、22 项核价、38 张 `.webp` 尺寸与孤儿图检查、`docs/` 敏感词扫描及零 `innerHTML` 均通过）；`node scripts/price-store.mjs --check` 通过（`已核价 22 项`）；`node --test scripts/shop-checks.test.mjs` **48 / 48 通过（0 失败、0 跳过）**；`git diff 64aeda3 -- products.json` 确认仅改动 Telegram 3 条 `delivery` 文案，零价格变化。
- **下一步**：推送 `main` 后由产品总控验收并派发最后一棒 `lanmaospace`；如需启用 GitHub 分支保护规则，可在 `Shop checks` 首次实跑成功后将 `shop-checks` 设为必需状态检查。

## 后续交接模板

复制以下条目并在文首或本节下方按日期追加：

```markdown
### YYYY-MM-DD <任务简述>

- **负责人**：
- **分支 / worktree**：
- **文件范围**：
- **状态与依赖**：
- **实际验证**：
- **下一步**：
```
