# 窗口 C · 蓝昴商店商品与核价检查

任务 `lanmao-r1-shop-checks` 在分支 `codex/lanmao-r1-shop-checks` 本地完成。固定起点为 `64aeda3d2f0ba95f0b98781cb9faaebfa16dfd94`。全量检查通过，51 项商品、22 项核价，专项 41 例通过，0 失败、0 跳过。当前数量只用于核对本轮基线。

## 实现与覆盖范围

- `scripts/check-data.mjs` 复用站点的 `validateCatalog` 和供货枚举。拒绝空目录，先检查供货状态再校验售价，避免将错误状态误报为缺少报价。JSON 损坏时给出文件名和可用的错误位置，避免回显原文。
- `scripts/check.mjs` 保留语法、页面隔离、文案、文件名和只读核价检查。已填写的商品图片路径须符合现有规则、大小写相符并指向非空普通文件。未配图的商品仍可使用页面的回退显示。
- `scripts/price-store.mjs --check` 验证商品和核价行的对应关系、数量、精度与售价一致性。区分重复行、缺少依据、无效成本和目标比例等错误。核价公式不变，检查模式不赋值、不写文件。
- `scripts/shop-checks.test.mjs` 使用 Node 内置模块。每例新建临时目录，复制所需源文件与页面，生成合成商品、核价表和图片，执行实际脚本后清理。逐项断言退出码、预期诊断和两份 JSON 的内容一致性，排除目录或模块缺失导致的误判。核价异常同时测试单项与全量入口。

|专项样本|数量|实测结果|
|---|---:|---|
|有效目录、暂未报价、共用图片、数量与精度、上下界及舍入|8|全部退出 0|
|目录结构与 JSON、空字段、重名、缺图或无效图片、异常售价、供货状态|18|全部退出 1，提示命中|
|售价偏差、数量不符、核价表缺项或重复、异常输入、无可用整数售价|15|两个入口均退出 1，提示命中|

## 复验

在仓库根目录使用 Node.js 24 运行以下命令，无需安装依赖。若需复验某次提交，可先将 `git archive <提交号>` 解到新建的空目录后在其中运行。

```sh
node scripts/check.mjs
node scripts/price-store.mjs --check
node --test scripts/shop-checks.test.mjs
```

- 本地环境为 macOS arm64、Node.js 24.24.0。基线的全量检查、单项核价均退出 0。首批 30 例在基线脚本上退出 1，17 通过、13 失败、0 跳过，复现了空目录、空图片或同名目录、数组状态等漏检和诊断问题。修正后首批全部通过，扩至 34 例后也全部通过。
- 另以 10 组合成输入在基线与新脚本上分别核价。两版均 7 组通过、3 组拒绝，20 次只读运行判定一致。把尚缺的 7 个边界用例纳入专项，最终 41 例全部通过。
- 本地从边界测试提交干净导出，设 `CI=true`，按工作流解析出的顺序执行上列命令，退出码依次为 0、0、0。每一步前后 58 个文件内容一致。对照基线，商品、核价表、图片与来源清单、页面、样式、运行时代码和部署文件无变化。
- YAML 由 Ruby Psych 3.1.0 本地解析，事件、作业、权限、Node 版本、超时、步骤与命令断言均通过，退出 0。下面是可单独复核主要字段的命令，Ruby 仅用于本地复核。

```sh
ruby -ryaml -e '
  w = YAML.safe_load(File.read(".github/workflows/shop-checks.yml"))
  abort unless w["on"] == {"pull_request"=>nil, "push"=>{"branches"=>["main"]}}
  abort unless w["permissions"] == {"contents"=>"read"} && w["jobs"].keys == ["shop-checks"]
  job = w["jobs"]["shop-checks"]
  abort unless job["name"] == "shop-checks" && job["timeout-minutes"] == 5
  steps = job["steps"]
  abort unless steps[0]["with"]["persist-credentials"] == false && steps[1]["with"]["node-version"] == "24"
  abort unless steps.map { |s| s["run"] }.compact == [
    "node scripts/check.mjs", "node scripts/price-store.mjs --check", "node --test scripts/shop-checks.test.mjs"
  ]
  puts "shop-checks OK"
'
```

## Actions、合并和发布

工作流 `Shop checks` 仅有一个作业，作业 ID 和稳定检查名均为 `shop-checks`。监听 `pull_request` 默认活动及 `main` 的 `push`，不按路径过滤。使用 Ubuntu、Node.js 24、5 分钟超时，权限仅 `contents: read`，检出不保留凭据。全量脚本内部会核价，独立步骤再显式验证只读入口。工作流不更新标价，无发布步骤。

后续获准在 GitHub 实跑并确认检查来源后，可为 `main` 创建规则集，要求通过 PR 合并并启用 **Require status checks to pass**，选择来源为 GitHub Actions 的 `shop-checks`，限制直接推送和绕过。保持作业名唯一且稳定。

README 描述的 Cloudflare Pages 通过 Git 连接 `main`，构建命令留空、根目录发布。`.assetsignore` 已包含 `scripts` 和 `docs`。依此配置，推送后 Pages 可独立启动部署，Actions 与 Pages 的完成顺序没有保证。工作流本身不会阻止合并或部署。

**验证边界**　图片检查不解码图像。核价验证依据仓库现有核价表，无法证明外部报价来源正确。未触发 GitHub 托管运行，未核对线上部署状态，未启用规则或发布。合并前检查与部署等待机制需要分别确认。

## 提交与回退

|阶段|本地提交|
|---|---|
|基线复现与计划|`abe172cf1b9db2bf100e788ab8b53ea3b5706d1d`|
|检查与隔离测试|`c56549134a3c930ae5fdbcf5d53079fcef6d691d`|
|Actions 工作流|`268447215d56c21d9f9fbb206f4e30600f44a6d9`|
|核价边界测试|`502090f36baa6dc2d9768a4da065daba8f666147`|

尚未集成时保留本分支即可，主分支无需回退。后续若用独立合并提交集成，可在目标分支的修复分支核实第一父提交后用 `git revert -m 1 <合并提交号>` 撤销该次集成，再复跑基线全量检查和只读核价。若届时已配置必需检查，移除工作流前还需协调对应规则。
