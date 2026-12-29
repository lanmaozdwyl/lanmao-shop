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

## 自动检查

在仓库根目录使用 Node.js 24，检查现有目录只需运行下列三条命令。最后一条在临时副本里验证正常和错误样本。

```sh
node scripts/check.mjs
node scripts/price-store.mjs --check
node --test scripts/shop-checks.test.mjs
```

省略 `--check` 的核价脚本会重算并写入标价，工作流只运行只读检查。检查图片文件名、大小写、存在性以及是否为空，未解码图像。核价只确认与当前核价表一致。

`Shop checks` 运行于拉取请求和向 main 推送时，作业名为 `shop-checks`。工作流提交并在 GitHub 成功实跑后，可在 main 规则集中要求通过拉取请求合并，将 GitHub Actions 提供的 `shop-checks` 设为必需状态检查，并限制绕过。该设置须另行启用。

Pages 连接 Git 时能与 Actions 同时启动。工作流本身无法保证部署等待检查完成。若需要在部署前强制验证，应在实际构建或发布流程中单独设置。

## Cloudflare Pages 部署
1. 在 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择仓库 `lanmaozdwyl/lanmao-shop`，分支选 `main`。
3. **Build command** 留空，**Build output directory** 填 `.`（或留空，默认根目录）。
4. 保存并部署即可获得独立网址（`*.pages.dev` 或绑定自定义域名）。

## 多模型协作与交接

协作入口与交接记录见 [docs/HANDOFF.md](docs/HANDOFF.md)。因 `wrangler.jsonc` 从仓库根目录 `.` 发布静态资源，内部协作与交接文档统一放在已被 `.assetsignore` 排除的 `README.md` 与 `docs/` 下，勿在根目录放置未忽略的内部文档。

- **开工先读并核对**：动手前先读 `README.md`、[docs/HANDOFF.md](docs/HANDOFF.md)，并核对 `git status`、当前分支/worktree、远端 `main`、既有记录与未提交改动；有冲突或无法确认时先停下报告。
- **完成后更新交接**：阶段性工作结束后，按 `负责人`、`分支 / worktree`、`文件范围`、`状态与依赖`、`实际验证`、`下一步` 如实更新交接记录，不编造状态。
- **整合者检查 diff 和冲突**：合并前逐项核对 `git diff`、文件范围冲突与本地校验结果，不覆盖他人未提交工作。
