# AutoEvo

[English](README.en.md) | 中文

> 进化永不停歇。

<p align="center">
  <img src="docs/assets/kanban.png" alt="AutoEvo" width="420">
</p>

`dsh-plugin-autoevo` 是 DeepSeek Harness（DSH）的能力复用工作流插件。在 **能力进化** preset 中，所有能力需求都走 Search-first：先查本地与远程候选，能复用就不新建；候选接近需求时，在托管源码中修改、重审后再安装，并产出可核查的结果回执。

`Resolve → Search → Review → Deploy → Verify → Upgrade` · `Reuse before build. Improve before replace.`

## 核心特性

- **Search-first 能力发现**：同时检索本地能力、GitHub `dsh-plugin` topic 与 npm `dsh-plugin` 关键词，正式审查锁定可核对仓库的精确提交。
- **两道显式确认门**：选定审查候选与最终采纳/安装/修改/创建均需用户在独立新消息中确认。
- **可核查结果回执与版本链**：通过 `capability_versions`、`capability_rollback`、`capability_adopt`、`capability_updates` 管理已安装能力版本与上游更新。
- **受控安全边界**：默认保持只读或受管边界；需要完整权限故障修理时，须由用户在新消息中单独确认并交由 DSH Core 官方权限预设执行（详见[安全模型](docs/security.md)）。

## 安装

要求 Node.js `^22.19.0 || ^24.0.0`，DSH `>=0.1.0-rc.6 <0.2.0`。

```powershell
npx @deepseek-ai/dsh plugin --profile web add --save-exact dsh-plugin-autoevo@1.4.0
```

- 将 `--profile web` 替换为你的实际 profile；务必保留 `@deepseek-ai/` 作用域前缀。
- 安装或升级后重启对应 profile 加载新 bundle；日常启动使用 `npx @deepseek-ai/dsh web`。

## 快速开始

1. 在 DSH 新建会话，选择用户 preset **能力进化**（id `evolution`）。
2. 用自然语言说明需要的能力，例如：

   > 我需要一个能同步项目记录的 DSH 插件。先查现成的。

3. AutoEvo 返回 1–5 个候选（或明确无匹配）。用一条新消息选定要审查的候选（第一道确认门）。
4. 审查完成后，再用一条新消息选择：原样使用、安装、修改、继续搜索、从零创建或停止（第二道确认门）。

完整教程见[使用指南 §3](docs/user-guide.md#3-第一次完整使用)，实操截图见 [`example/README.md`](example/README.md)。

[![AutoEvo 主工作流：Search-first 与两道确认门](docs/assets/flowcharts/autoevo-main-workflow.svg)](docs/assets/flowcharts/autoevo-main-workflow.html)

## 结果状态

| 结果 | 含义 | 下一步 |
| --- | --- | --- |
| `verified` | Host 完成预期工具往返，功能已验证 | 直接使用 |
| `activated` / `awaiting_user_test` | 已加载但无工具往返证据，或需人工测试 | 在目标 profile 中试用一次 |
| `restartRequired: true` | 安装未失败，但当前进程未完整热加载 | 重启对应 profile 后再试 |
| `failed_absent` / `recovery_required` | 安装失败，或状态无法安全判定 | 查看诊断并先恢复，勿盲目重装 |

`installed` 或 `loaded` 不等于功能已验证，只有 `verified` 支持该表述。完整说明见[使用指南 §5](docs/user-guide.md#5-结果状态与下一步)。

## 文档与交互流程图

| 主题 | 入口 |
| --- | --- |
| 安装、首次使用、两道确认门、状态与恢复 | [使用指南](docs/user-guide.md) |
| 本地环境、源码入口、测试、调试与贡献 | [开发者指南](docs/developer-guide.md) |
| 状态机、数据布局和运行时接缝 | [架构说明](docs/architecture.md) |
| 信任边界、安装门槛和验证证据 | [安全模型](docs/security.md) |

交互流程图（在线预览：<https://klarkxy.github.io/dsh-plugin-autoevo/>）：[主工作流](docs/assets/flowcharts/autoevo-main-workflow.html) · [安装结果状态机](docs/assets/flowcharts/autoevo-install-outcomes.html) · [托管施工](docs/assets/flowcharts/autoevo-managed-work.html)。

## 开发与测试

```powershell
pnpm install --frozen-lockfile
pnpm check:fast
```

详见[开发者指南](docs/developer-guide.md)。失败观察提示机制的灵感来自 MIT 项目 [dsh-auto-evolve](https://github.com/lispking/dsh-auto-evolve)。

## 许可

SATA，见 [LICENSE](./LICENSE)。
