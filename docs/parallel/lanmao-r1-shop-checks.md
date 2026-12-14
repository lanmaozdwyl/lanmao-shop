# 窗口 C · 蓝昴商店商品与核价检查

- 任务 `lanmao-r1-shop-checks`，分支 `codex/lanmao-r1-shop-checks`
- 固定起点 `64aeda3d2f0ba95f0b98781cb9faaebfa16dfd94`
- 开工复现使用 Node.js 24.24.0。全量检查与独立只读核价均退出 0，商品 51 项，核价 22 项。这些数量用于复核本次基线。
- 现有全量脚本先检查语法、目录、图片和站点隔离，再调用 `price-store.mjs --check`。基线没有 Actions 工作流或专项测试。根目录用于部署，`.assetsignore` 已列出 `scripts/` 和 `docs/`。

## 计划与验收

先用独立临时目录构造有效样本和单项错误，核对退出码、对应诊断和数据未被改写。只在检查脚本中修复复现的漏检。随后接入 PR 和 main 推送的只读工作流，核对 YAML、受保护文件和最终差异。

在仓库根目录使用 Node.js 24 运行下列命令。

```sh
node scripts/check.mjs
node scripts/price-store.mjs --check
node --test scripts/shop-checks.test.mjs
```

前两项已在基线通过，第三项及工作流待实现。GitHub 与 Cloudflare 未运行，未变更线上设置。后续阶段将补充实现提交、复验结果、限制和回退方式。
