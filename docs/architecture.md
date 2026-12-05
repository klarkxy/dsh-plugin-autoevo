# 架构说明

[使用指南](user-guide.md) · [开发者指南](developer-guide.md) · [安全模型](security.md) · [返回 README](../README.md)

本文记录 AutoEvo 的核心架构边界、持久化布局、验证分层与状态语义；完整类型与 Schema 定义见 `src/contracts.ts`、`src/workflow/contracts.ts`、`src/state/store.ts` 及 `docs/assets/flowcharts/` 交互流程图。

## 1. 运行结构与 DSH 接缝

- **边界分工**：AutoEvo 只负责能力发现、审查工作流、风险提示与证据回执；权限审批、沙箱隔离与进程执行完全由 DSH Core 承担，AutoEvo 不创建第二套安全边界。
- **父子会话隔离**：**能力进化**父会话保持只读治理角色；修改候选或从零创建通过短生命周期、绑定 `cwd` 的受管子会话执行（仅加载系统级 Creator 预设，禁止嵌套委派与越界包管理）。故障修理（`capability_repair`）走独立的显式二次确认边界。
- **远端发现与绑定**：GitHub（`topic:dsh-plugin`）与 npm（`keywords:dsh-plugin`）发现的候选都必须映射到可核对的 GitHub 仓库与精确提交 SHA，审查产物经 `npm pack --ignore-scripts` 固定为 tgz 并绑定 SHA-256，禁止审查与安装指向不同源码快照。
- **预设物化**：启动时（`evolutionPreset !== false`）以 staging + 原子替换将 `presets/evolution` 物化到 `<dshHome>/.agent-presets/evolution`，并通过 `src/evolution-contracts.ts` 中的 SHA-256 契约锁定，防止运行期漂移。

交互概览图（点击查看 HTML 原图）：

[![AutoEvo 主工作流与两道确认门](assets/flowcharts/autoevo-main-workflow.svg)](assets/flowcharts/autoevo-main-workflow.html)

## 2. 两道确认门

1. **Gate 1（候选选择）**：模型从有界候选池密封 1–5 个候选快照后，必须等待用户新消息确认审查目标（1–3 项）。
2. **Gate 2（最终动作）**：审查结论生成后必须等待用户新消息确认 `use_this` / `modify_this` / 新建或停止，Host 校验新鲜用户回合、owner session、boot、interrupt、快照 digest 与 `POLICY_VERSION = 14`（旧 Policy 未完成记录一律拒绝恢复）。

## 3. 受管施工与重审

- 修改或新建候选仅允许在托管工作目录内施工（`modify` 最多两次），完成后必须重新打包审查并再次经 Gate 2 确认与独立 DSH approval 方可安装。

## 4. 数据与状态

Host 持久状态默认位于 `<dshHome>/autoevo/`，托管源码默认位于当前会话工作区 `.autoevo/sources/`（分别可用 `stateDir` / `sourceDir` 覆盖）：

```text
<workspace>/.autoevo/
├─ .gitignore
├─ cache/git/<repository-hash>.git
└─ sources/<id>/

<dshHome>/autoevo/
├─ source-control/<id>.json
├─ workflows/<id>.json
├─ resolutions/<id>.json
├─ reviews/<id>.json
├─ installations/<id>.json
├─ adoption-claims/<id>.json
├─ artifacts/
├─ trials/
├─ review-artifacts/review-<uuid>/
│  └─ package/<package>.tgz
└─ verifications/<uuid>/
   ├─ host-driver.cordis.yml
   └─ host-verification.jsonl
```

- **进程内并发与部署边界**：`withLock` 通过本进程内存 `Set` 串行同一工作流，`apply()` 不在 `<dshHome>/autoevo` 状态根上创建跨进程独占锁；部署层应保证同一状态根只运行一个活动 AutoEvo Host 进程。跨 boot 重启后在同需求重入或已提交 recovery child 结算路径中遇到旧 boot 的 `running` workflow 时，仅进入 `recovery_required` 对账，绝不重放已确认动作。
- **权威存储与原子写入**：`cache/git` 仅为可重建传输缓存，唯一安装权威是 `<dshHome>/autoevo/review-artifacts` 下经审查和哈希绑定的 tgz。`StateStore`（`src/state/store.ts`）以临时文件 + 原子 rename 写入 JSON receipt；决定工作流协调、版本拓扑、安装或移除的读取采用严格扫描（发现损坏记录即整次失败）；任何 DSH Profile 变更前先落盘 `installState: unknown`、`installOutcome: pending` 的 provisional installation receipt。

## 5. 状态语义

安装完成的可信门槛只有 Host 机械验证（无独立模型 verifier）。三层非失败完成态严格区分，后二者不得冒充功能已验证：

| Layer | 结果 | 语义 |
| --- | --- | --- |
| `tool_roundtrip` passed | `verified` | Host-attested fixture 经 `ToolRuntime.execute`，预期工具全部覆盖且成功 |
| `bundle_activation` passed | `activated` | 审查 bundle 已加载（carrier bundle 按冻结的 insert `id`+`name` 认 Fiber），无工具往返 |
| `manual_runtime` | `awaiting_user_test` | 无 Host spawn，等待用户在目标客户端/profile 人工测试 |

核心状态字段（定义见 `src/contracts.ts` 与 `src/workflow/contracts.ts`）：

- `installState`：`installed` | `not_installed` | `unknown`。
- `installOutcome`：`pending` | `verified` | `activated` | `awaiting_user_test` | `failed_absent` | `recovery_required`。
- `verified`：仅当 Host `tool_roundtrip` 通过时为真；`taskResultMatchedExpectation` 仅作诊断字段。
- `restartRequired`：非失败完成态已成立，但当前进程 Loader 热加载无法完整生效，需重启目标 profile 加载新 bundle。
- `removed`：持久安装 receipt 已完成 `plugin_remove` 清理。

[![AutoEvo 安装结果状态机](assets/flowcharts/autoevo-install-outcomes.svg)](assets/flowcharts/autoevo-install-outcomes.html)
