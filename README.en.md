# AutoEvo

English | [中文](README.md)

> Evolution continues.

<p align="center">
  <img src="docs/assets/kanban.png" alt="AutoEvo" width="420">
</p>

`dsh-plugin-autoevo` is a capability-reuse workflow plugin for DeepSeek Harness (DSH). In the **Capability Evolution** preset, every capability request runs Search-first: check local and remote candidates before building, improve near-matches in a managed source and re-review before installing, and record an inspectable receipt for every adopted capability.

`Resolve → Search → Review → Deploy → Verify → Upgrade` · `Reuse before build. Improve before replace.`

## Features

- **Search-first discovery**: Searches local capabilities, GitHub's `dsh-plugin` topic, and npm's `dsh-plugin` keyword; formal review pins an exact commit on a verifiable GitHub repository.
- **Two explicit confirmation gates**: Selecting a candidate for review and deciding to adopt, install, modify, or create each require a fresh user message.
- **Inspectable receipts & version chain**: Manage versions and upstream checks with `capability_versions`, `capability_rollback`, `capability_adopt`, and `capability_updates`.
- **Controlled safety boundary**: Runs read-only or managed by default; full-access fault repair requires a fresh user confirmation and delegates enforcement to DSH Core (see [Security Model](docs/security.md)).

## Install

Requires Node.js `^22.19.0 || ^24.0.0` and DSH `>=0.1.0-rc.6 <0.2.0`.

```powershell
npx @deepseek-ai/dsh plugin --profile web add --save-exact dsh-plugin-autoevo@1.4.0
```

- Replace `--profile web` with your target profile; keep the `@deepseek-ai/` scope prefix.
- Restart the profile after installing or upgrading so it loads the new bundle; start it day to day with `npx @deepseek-ai/dsh web`.

## Quick start

1. Start a new DSH session and select the user preset **Capability Evolution** (id `evolution`).
2. Describe the needed capability in plain language, for example:

   > I need a DSH plugin that can synchronize project records. Search for an existing one first.

3. AutoEvo returns 1–5 candidates (or explicitly reports no match). Send a fresh message to pick a candidate to review (gate 1).
4. After review, send another fresh message to reuse, install, improve, search again, create from scratch, or stop (gate 2).

See [User Guide §3](docs/user-guide.en.md#3-your-first-complete-workflow) for the full walkthrough and [`example/README.md`](example/README.md) for real run screenshots.

[![AutoEvo main workflow: Search-first with two confirmation gates](docs/assets/flowcharts/autoevo-main-workflow-en.svg)](docs/assets/flowcharts/autoevo-main-workflow-en.html)

## Outcome statuses

| Result | Meaning | Next step |
| --- | --- | --- |
| `verified` | Host completed the expected tool round trip | Use the capability |
| `activated` / `awaiting_user_test` | Loaded without round-trip evidence, or needs a manual test | Try it once in the target profile |
| `restartRequired: true` | Non-failure install, but current process did not hot-load it | Restart the target profile |
| `failed_absent` / `recovery_required` | Install failed, or state cannot be safely determined | Inspect diagnostics and recover before reinstalling |

`installed` and `loaded` do not mean functionally verified; only `verified` supports that claim. See [User Guide §5](docs/user-guide.en.md#5-outcomes-and-next-steps).

## Documentation & flowcharts

| Topic | Entry point |
| --- | --- |
| Install, first run, two confirmation gates, outcomes, recovery | [User Guide](docs/user-guide.en.md) |
| Local setup, source entry points, tests, debugging, contribution | [Developer Guide](docs/developer-guide.en.md) |
| State machine, data layout, runtime seams | [Architecture](docs/architecture.md) (Chinese) |
| Trust boundaries, install gates, verification evidence | [Security Model](docs/security.md) (Chinese) |

Interactive flowcharts (live on [GitHub Pages](https://klarkxy.github.io/dsh-plugin-autoevo/)): [main workflow](docs/assets/flowcharts/autoevo-main-workflow-en.html) · [install outcome state machine](docs/assets/flowcharts/autoevo-install-outcomes-en.html) · [managed construction](docs/assets/flowcharts/autoevo-managed-work-en.html).

## Development

```powershell
pnpm install --frozen-lockfile
pnpm check:fast
```

See the [Developer Guide](docs/developer-guide.en.md). The failure-observation hint style is inspired by the MIT project [dsh-auto-evolve](https://github.com/lispking/dsh-auto-evolve).

## License

SATA. See [LICENSE](./LICENSE).
