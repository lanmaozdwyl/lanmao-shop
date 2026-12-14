# 窗口 C · 蓝昴商店商品与核价检查

- 任务 `lanmao-r1-shop-checks`，分支 `codex/lanmao-r1-shop-checks`
- 固定起点 `64aeda3d2f0ba95f0b98781cb9faaebfa16dfd94`
- 开工复现使用 Node.js 24.24.0。全量检查与独立只读核价均退出 0，商品 51 项，核价 22 项。这些数量用于复核本次基线。
- 现有全量脚本先检查语法、目录、图片和站点隔离，再调用 `price-store.mjs --check`。基线没有 Actions 工作流或专项测试。根目录用于部署，`.assetsignore` 已列出 `scripts/` 和 `docs/`。

## 检查与隔离回归

1. `scripts/check-data.mjs` 在检查时复用站点的 `validateCatalog` 和供货枚举，拒绝空目录。先核对状态，再判断报价能否留空，避免将错误状态误报为缺少价格。对损坏的 JSON 只提示文件和可用的位置，避免回显原文。
2. `scripts/check.mjs` 保留语法、页面、文案、文件名和只读核价检查。已填写的商品图片路径须符合现有规则、大小写相符、指向非空普通文件。继续允许未填写图片的商品使用页面回退显示。
3. `scripts/price-store.mjs --check` 检查目录和核价表的结构、重名、对应关系、数量、精度及售价偏差。补充无效成本和目标比例的诊断，不改核价公式。检查模式不赋值、不写文件。
4. `scripts/shop-checks.test.mjs` 仅用 Node 内置模块。每例在独立临时目录复制必要的源文件和页面，生成合成商品、核价表及图片，启动真实命令后清理。断言进程退出码、特定诊断及两份 JSON 内容不变。核价异常同时验证单项和全量入口。测试数据量与现有商店无关。

## 本地阶段验收

在仓库根目录使用 Node.js 24 运行下列命令。

```sh
node scripts/check.mjs
node scripts/price-store.mjs --check
node --test scripts/shop-checks.test.mjs
```

- 基线脚本跑首批 30 例，退出 1，17 通过、13 失败、0 跳过。失败包括空目录、空文件或目录冒充图片、数组状态等漏检，以及错误定位不准。
- 修复后首批全部通过。扩充至 34 例后退出 0，2 个正常样本通过，32 个异常样本均按预期退出 1 并命中对应提示，0 失败、0 跳过。
- 全量检查及只读核价均退出 0，51 项商品、22 项核价。对照基线检查商品、核价表、图片、页面、样式和部署文件，无差异。
- 初始计划保存点 `abe172cf1b9db2bf100e788ab8b53ea3b5706d1d`。下一步接入并核验只读工作流，完成提交复测和回退说明。远端未运行。

## Actions 与合并建议

- 工作流 `Shop checks` 仅有一个作业，作业 ID 与稳定检查名均为 `shop-checks`。监听 `pull_request` 默认活动和 `main` 的 `push`，无路径过滤。使用 Ubuntu、Node.js 24、5 分钟超时，仓库权限仅 `contents: read`，检出不保留凭据。不安装依赖，不写回报价，无发布步骤。
- 本地使用 Ruby Psych 解析 YAML，断言事件、唯一作业、权限、版本、超时、步骤和上列三条命令，退出 0。全量检查内部已经核价，工作流再显式运行一次单项只读核价，便于单独复核入口。
- 经授权在 GitHub 实跑并确认检查来源后，可为 `main` 建规则集，要求通过 PR 合并并启用 **Require status checks to pass**，选 GitHub Actions 的 `shop-checks`，限制直接推送和绕过。保持作业名唯一且稳定。
- README 描述 Cloudflare Pages 连接 Git 的 `main`，构建命令留空、根目录发布。按此模式，推送后 Pages 可独立开始部署，Actions 与 Pages 的完成顺序没有保证。此工作流本身不会拦截合并或部署，尚未修改任何远端规则或发布设置。

## 保存点

- 检查和测试提交 `c56549134a3c930ae5fdbcf5d53079fcef6d691d`
- 待从工作流提交的干净导出复测。GitHub 托管运行和 Cloudflare 部署均未执行。
