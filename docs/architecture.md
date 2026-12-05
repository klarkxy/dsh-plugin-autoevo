# 架构说明

[使用指南](user-guide.md) · [开发者指南](developer-guide.md) · [安全模型](security.md) · [返回 README](../README.md)

本文只记录 AutoEvo 的核心架构边界与不可约减不变量；具体类型定义、Schema 与文件目录以 `src/` 源码及 `docs/assets/flowcharts/` 交互流程图为准。

## 1. 运行结构与 DSH 接缝

- **边界分工**：AutoEvo 只负责能力发现、审查工作流、风险提示与证据回执；权限审批、沙箱隔离与进程执行完全由 DSH Core 承担。
- **父子会话隔离**：**能力进化**父会话保持只读治理角色；修改候选或从零创建通过短生命周期、绑定 `cwd` 的受管子 Agent（仅加载官方 Creator 技能，禁止加载 `autoevo-plugin-creator`）执行。
- **远端发现与绑定**：GitHub（`dsh-plugin` topic）与 npm（`dsh-plugin` keyword）发现的候选都必须映射到可核对的 GitHub 仓库与精确提交 SHA，禁止审查与安装指向不同源码快照。

## 2. 两道确认门

1. **Gate 1（候选选择）**：搜索返回 1–5 个候选后必须等待用户新消息确认审查目标。
2. **Gate 2（采纳/安装/修改/创建）**：审查报告完成后必须等待用户新消息确认最终动作，禁止自动安装或隐式落盘。

## 3. 受管施工与重审

- 修改或新建候选时，子 Agent 仅允许在托管工作目录内施工并产出构建与测试证据；完成后必须重新执行审查流程并重新经 Gate 2 确认方可安装。

## 4. 数据与状态

- 持久化状态、回执、版本链与诊断记录均位于插件受管数据目录（详见 `src/` 状态存储与 `src/evolution-contracts.ts` 契约定义）。
- 运行时预设技能与契约通过 SHA-256 校验锁定，避免运行期漂移。

## 5. 状态语义

- `verified`：Host 完成预期工具往返，唯一可表述为“功能已验证”的状态。
- `activated` / `awaiting_user_test`：已加载但缺少工具往返证据或需要人工实测。
- `restartRequired: true`：安装未失败但需重启目标 profile 加载新 bundle。
- `failed_absent` / `recovery_required`：安装失败或状态不可安全判定，必须先查看诊断并恢复，不得盲目重装。
