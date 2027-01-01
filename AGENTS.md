# PROJECT KNOWLEDGE BASE

**Generated:** 2026-02-16 (refreshed 2026-06-02)
**Latest commit referenced:** 792807c
**Active branch:** main

> Note: `CLAUDE.md` is a symlink to this file — Claude Code, OpenCode, and other agents all read these instructions.

## OVERVIEW

Client-side SPA validating Veeam VBR environments against VDC Vault requirements. Parses Healthcheck JSON locally, runs pre-flight checks. React 19 + Vite 7.3 + TypeScript 5.9 + Tailwind 4.1 + shadcn 3.8. The only outbound network calls are opt-in Veeam sizing-calculator requests, proxied via a Cloudflare Pages Function.

## STATUS: MVP + SOBR + REPOSITORIES + SIZING + HISTORY

Full pipeline operational: JSON upload → normalize → validate → dashboard. Comprehensive test suite (64 test files, 1472 tests in `src/__tests__/`). 13 validation rules in `src/lib/validator.ts` (8 core + 4 SOBR + 1 active-full). Motion/animation system with `prefers-reduced-motion` support. Vault sizing calculator with Veeam API integration (gated behind a privacy-consent dialog), multi-year growth projection, and headroom buffer. Repositories tab with size and immutability charts. Recent-scans history persisted in IndexedDB; global settings (target cloud, GFS/retention caps, buffer) persisted in localStorage. SOBR analysis covers capacity tier encryption, immutability, archive tier edition, and capacity tier residency.

## STRUCTURE

```
./
├── PRD.md                        # Tech spec (START HERE)
├── GLOSSARY.md                   # Domain terms (cloud plug-in job type, cloud-native job, data error)
├── VDCVAULT-CHEETSHEET.md        # Domain knowledge, Vault limitations
├── ARCHITECTURE.md               # Data flow, component hierarchy, decisions
├── DESIGN-SYSTEM.md              # Motion tokens, animation philosophy (41KB)
├── CONTRIBUTING.md               # Branch/commit/PR/testing conventions (15KB)
├── MIGRATION.md                  # Branch strategy migration notes
├── veeam-healthcheck.example.json # Sample input (1863 lines, 30 jobs) — older raw-JobType format, used by pipeline.test.ts
├── veeam-healthcheck.v12-win.example.json / .v13-vsa.example.json # Older-format samples (not imported by tests)
├── veeam-healthcheck.v13.1-replicas-plugins.example.json # Sanitised vHC 3.1.1 export: VBR 13.1.2, replicas + plug-ins
├── veeam-healthcheck.v13.1-windows-agents.example.json   # Sanitised vHC 3.1.1 export: VBR 13.1.0, Windows agents
├── veeam-healthcheck.v13.1-cloud-plugin-policies.example.json # Sanitised vHC 3.1.1 export: VBR 13.1.1, AWS/Azure/GCE plug-in policies with no repository
├── package.json                  # Dependencies locked per PRD
├── vite.config.ts                # React + Tailwind + Vitest config, @ alias
├── tsconfig.json                 # References app/node configs, @/* alias
├── eslint.config.js              # TS + React Hooks + React Refresh (flat config)
├── components.json               # shadcn/ui config (new-york style)
├── .prettierrc                   # Tailwind class sorting plugin
├── commitlint.config.js          # Conventional Commits enforcement
├── .husky/                       # pre-commit (lint-staged) + commit-msg hooks
├── .github/workflows/
│   ├── ci.yml                    # Lint + test on push/PR (Node 20)
│   ├── publish.yml               # Cloudflare Pages publish workflow
│   └── release.yml               # Release Please auto-versioning
├── functions/
│   └── api/
│       └── veeam-proxy.ts        # Cloudflare Pages Function — proxies POST to calculator.veeam.com
└── src/
    ├── main.tsx                  # React 19 entry (StrictMode)
    ├── App.tsx                   # State-machine UI (idle/processing/success/error)
    ├── index.css                 # Tailwind 4 + motion tokens + custom @utility animations
    ├── types/
    │   ├── healthcheck.ts        # Raw JSON shape types (HealthcheckRoot)
    │   ├── domain.ts             # NormalizedDataset, SafeJob, SafeJobSession, SafeSobr, SafeCapExtent, SafeArchExtent, PipelineStep
    │   ├── validation.ts         # ValidationResult, ValidationStatus
    │   ├── calculator.ts         # CalculatorSummary interface
    │   ├── enriched-job.ts       # EnrichedJob = SafeJob + sessionData (join type)
    │   ├── settings.ts           # GlobalSettings, TargetCloud, DEFAULT_SETTINGS
    │   └── veeam-api.ts          # VmAgentRequest/Response shapes for the sizing API
    ├── lib/                      # → see src/lib/AGENTS.md (25 modules)
    ├── hooks/
    │   ├── use-analysis.ts       # State machine hook w/ race condition guard + step progression
    │   ├── use-calculator-api.ts # Sizing API flow: request build → call → derive → growth series
    │   ├── use-recent-scans.ts   # Recent-scans list backed by IndexedDB
    │   └── use-settings.ts       # Global settings + localStorage persistence
    ├── components/
    │   ├── ui/                   # shadcn primitives (card, button, badge, sheet, dialog, etc.)
    │   └── dashboard/            # 31 components → see src/components/dashboard/AGENTS.md
    └── __tests__/                # 64 test files, 1472 tests → see src/__tests__/AGENTS.md
```

## WHERE TO LOOK

| Need               | Location                                                      | Notes                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tech stack         | PRD.md §2                                                     | Strict versions: Vite 7.3.1, TS 5.9.3, Tailwind 4.1.18, shadcn 3.8.3                                                                                  |
| Validation rules   | PRD.md §4 + src/lib/validator.ts                              | 13 rules: 8 core (VBR version, config-backup encryption, job encryption, AWS, 2 agent rules, license, retention) + 4 SOBR + 1 active-full             |
| UI spec            | PRD.md §5                                                     | Dashboard + Job Explorer table + Sizing tab                                                                                                           |
| Vault limitations  | VDCVAULT-CHEETSHEET.md                                        | Red flags, edition diffs, workload matrix                                                                                                             |
| Architecture       | ARCHITECTURE.md                                               | Data flow, component hierarchy, design decisions                                                                                                      |
| Motion/animation   | DESIGN-SYSTEM.md                                              | Tokens (§4), keyframes, `motion-safe:` prefix, `prefers-reduced-motion`                                                                               |
| Contributing       | CONTRIBUTING.md                                               | Branch, commit, PR, testing, code standards (authoritative for process)                                                                               |
| Input format       | veeam-healthcheck.example.json                                | Headers/Rows → needs `zipSection()`                                                                                                                   |
| Domain types       | src/types/                                                    | healthcheck.ts (raw), domain.ts (normalized), validation.ts (results), calculator.ts (sizing), enriched-job.ts (join), settings.ts, veeam-api.ts      |
| Data pipeline      | src/lib/AGENTS.md                                             | Parser, normalizer, validator, calculator, enrichment, formatters, pipeline orchestrator                                                              |
| State management   | src/hooks/use-analysis.ts                                     | State machine hook with race condition guard + visual step progression                                                                                |
| Dashboard UI       | src/components/dashboard/AGENTS.md                            | 31 components, grouped by shell plus the overview / jobs / sizing / repositories tabs — see that file for the full map                                |
| Sizing calculator  | src/lib/calculator-aggregator.ts                              | Aggregates source TB, change rates, retention, GFS from job data                                                                                      |
| Veeam sizing API   | src/lib/veeam-api.ts + functions/api/veeam-proxy.ts           | Client calls `/api/veeam-proxy`; the Cloudflare Pages Function forwards to `calculator.veeam.com/vse/api/VmAgent`. Gated by calculator-consent-dialog |
| Repository charts  | src/lib/repo-aggregator.ts + chart-selectors.ts               | Aggregations for repositories tab and recharts visualizations                                                                                         |
| Sizing derivation  | src/lib/sizing-derivation.ts + sizing-buffer.ts               | Interprets the API response into GFS/immutability/buffer composition; applies headroom buffer                                                         |
| Growth projection  | src/lib/growth-projector.ts + growth-chart.tsx                | Async multi-year projection (one API call per year); rendered as a bar chart                                                                          |
| Global settings    | src/types/settings.ts + use-settings.ts + settings-dialog.tsx | Target cloud, GFS/retention caps, buffer; persisted to localStorage                                                                                   |
| Recent scans       | src/lib/indexed-db.ts + use-recent-scans.ts                   | IndexedDB persistence (FIFO-capped at 5); surfaced on the upload screen via file-upload.tsx                                                           |
| Validation helpers | src/lib/validation-selectors.ts                               | getBlockerValidations(), getPassingValidations(), getNoteValidations(), hasBlockers(), getBlockerCount()                                              |
| Data errors        | src/lib/data-errors.ts + data-errors-banner/-sheet.tsx        | Impact table (readiness/sizing), counts and grouping for rows/values the normalizer couldn't read; drives "Incomplete data"                           |
| Version comparison | src/lib/version-compare.ts                                    | Parses and compares VBR version strings (e.g. "12.1.0.123")                                                                                           |
| Constants          | src/lib/constants.ts                                          | Shared constants (thresholds, defaults)                                                                                                               |
| Job detail sheet   | src/components/dashboard/job-detail-sheet.tsx                 | Right-side Sheet: Storage, Protection, Config, Session sections for EnrichedJob                                                                       |
| Job enrichment     | src/lib/enrich-jobs.ts                                        | enrichJobs() joins SafeJob[] with SafeJobSession[] via Map lookup                                                                                     |
| Formatting         | src/lib/format-utils.ts                                       | formatSize, formatPercent, formatDuration, formatTB, formatRatio, formatGFS                                                                           |
| Path aliases       | tsconfig.json                                                 | `@/*` → `./src/*`                                                                                                                                     |
| Theme/motion       | src/index.css                                                 | oklch colors, Veeam brand palette, motion duration/easing tokens, custom keyframes                                                                    |
| Test patterns      | src/**tests**/AGENTS.md                                       | Fixtures, helpers, mocking, a11y testing conventions                                                                                                  |

## INPUT DATA FORMAT

JSON uses decoupled format:

```json
{
  "Headers": ["Name", "Encrypted"],
  "Rows": [["Job A", "False"]]
}
```

Must normalize to: `[{ "Name": "Job A", "Encrypted": "False" }]`

**Key sections:** `backupServer`, `securitySummary`, `jobInfo`, `Licenses`, `sobr`, `capextents`, `archextents`

**Sample data:** 30 jobs, VBR 13.0.1.1071, mixed encryption, repos: LinuxHardened/WinLocal/VeeamVault/AmazonS3/DDBoost. Current-format samples (`veeam-healthcheck.v13.1-*.example.json`) come from veeam-healthcheck 3.1.1.301 with friendly JobType labels; they are sanitised lab exports (names aliased consistently, credentials/registry/e-mail/licensee blanked) and are tested in `sample-exports.test.ts`.

## CONVENTIONS

- **Imports**: `@/lib/...` not `../lib/...`; relative imports only within same directory
- **Styling**: `cn()` from `@/lib/utils`; Prettier auto-sorts Tailwind classes
- **Motion**: `motion-safe:` prefix on all animations; respect `prefers-reduced-motion`
- **Accessibility**: `role="button"` + `tabIndex={0}` + keyboard handlers on interactive zones; `aria-hidden` on icons with `sr-only` text
- **Components**: One component per file. shadcn ESLint exception for `src/components/ui/`
- **State**: `useAnalysis()` hook manages idle → processing → success/error with `requestIdRef` race guard
- **Pipeline**: `analyzeHealthcheck()` runs synchronously; visual step progression is presentational only (artificial `tick()` delays)
- **Hosting**: Cloudflare Pages (static, client-side only)
- **Git hooks**: Husky pre-commit runs lint-staged (Prettier); commit-msg runs commitlint
- **Testing**: Query priority `getByRole` → `getByText` → `getByTestId`. No snapshot tests. Factory helpers for unique data, fixtures.ts for shared

## ANTI-PATTERNS (FORBIDDEN)

| Pattern                       | Reason                                                                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `fs`, `path`, `process`       | No Node.js runtime                                                                        |
| `axios`, external `fetch`     | No backend calls — except via `src/lib/veeam-api.ts` → `/api/veeam-proxy` (consent-gated) |
| `as any`, `@ts-ignore`        | Strict TypeScript                                                                         |
| `@ts-expect-error`            | Same as @ts-ignore                                                                        |
| `// eslint-disable`           | Fix the lint error                                                                        |
| Empty `catch(e) {}`           | Handle errors                                                                             |
| Delete failing tests          | Fix them                                                                                  |
| Relative imports across dirs  | Use `@/` aliases                                                                          |
| Multiple components per file  | SRP — one component/file                                                                  |
| Upgrading locked dependencies | Explicit approval required                                                                |
| Implementing from memory      | Verify via Context7/web for React 19, Vite 7, Tailwind 4                                  |

## CRITICAL CONSTRAINTS

| Rule                  | Detail                                                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **VBR Version**       | Must be 12.1.2+ (parse "12.1.0.123" format)                                                                                                                          |
| **Encryption**        | Jobs AND config backup must be encrypted                                                                                                                             |
| **AWS Backup**        | Cannot target Vault directly (blocker)                                                                                                                               |
| **Agents**            | Need Gateway Server, no direct object storage                                                                                                                        |
| **Community Edition** | SOBR limitations warning                                                                                                                                             |
| **Immutability**      | 30-day cannot be disabled                                                                                                                                            |
| **Outbound calls**    | Only `/api/veeam-proxy` (sizing calculator), and only after explicit user consent via `calculator-consent-dialog`. No other `fetch`/`axios` permitted from app code. |

## VAULT RED FLAGS

- No AWS Backup support (Veeam Backup for AWS)
- Agents require Gateway Server or Cloud Connect
- Azure Backup has restore gaps until v13.1
- No seeding via Azure Data Box
- Unencrypted data cannot use Move/Copy Backup

## COMMANDS

```bash
npm install          # Install dependencies
npm run dev          # Vite dev server (HMR)
npm run build        # tsc -b && vite build
npm run lint         # eslint .
npm run preview      # Preview production build
npm run test         # Vitest watch mode
npm run test:run     # Single test run
npm run test:coverage # With coverage report
```

## ENGINEERING STANDARDS (NON-NEGOTIABLE)

### 1. Development Loop (TDD)

Strict **Red-Green-Refactor** cycle:

1. **Red:** Write failing test in `src/__tests__`. Verify it fails.
2. **Green:** Write _minimum_ code to pass.
3. **Refactor:** Apply DRY/SOLID.

**Constraint:** No implementation code without corresponding failing test.

### 2. Git Strategy (GitHub Flow)

- **main**: Production-ready, always deployable
- **feature/**: New work, branched from `main`
- **fix/**: Bug fixes, branched from `main`

**Rules:** PRs target `main`. Conventional Commits required (Release Please). Delete branches after merge.

### 3. Commit Strategy (Conventional Commits)

Format: `type(scope): description` — enforced by commitlint hook.

Types: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`. `feat:` → minor release, `fix:` → patch.

### 4. Code Quality (SOLID, DRY, KISS)

- **SRP:** One component per file. One utility per logic rule.
- **DRY:** If logic repeats twice, extract to `src/lib/`.
- **YAGNI:** No "future proofing" beyond current PRD.

## CI/CD

- **ci.yml**: Lint + test on push to `main` and all PRs (Node 20, npm cache)
- **publish.yml**: Cloudflare Pages publish workflow (deploys `dist/` + `functions/` to Pages)
- **release.yml**: Release Please on push to `main` (auto-versions from Conventional Commits)

## AGENT CAPABILITIES (MANDATORY PROTOCOLS)

### 1. Skill Loading (ALWAYS check before implementation)

| Task Type       | Required Skills                                   |
| --------------- | ------------------------------------------------- |
| New feature     | `brainstorming`, `test-driven-development`        |
| Bug fix         | `systematic-debugging`, `test-driven-development` |
| UI work         | `frontend-design`, `web-design-guidelines`        |
| Completing work | `verification-before-completion`                  |
| Code review     | `code-reviewer`, `receiving-code-review`          |

> Skill names above must match the registered skill list of the agent in use. If a skill is missing or renamed, fall back to the closest available equivalent rather than fabricating one.

### 2. External Verification (NEVER trust training data)

| Technology   | Verify Via                                                   | Trigger              |
| ------------ | ------------------------------------------------------------ | -------------------- |
| React 19     | `context7_query-docs(libraryId="/facebook/react")`           | Any React API usage  |
| Vite 7.x     | `context7_query-docs(libraryId="/vitejs/vite")`              | Vite config, plugins |
| Tailwind 4.x | `context7_query-docs(libraryId="/tailwindlabs/tailwindcss")` | New utility classes  |
| shadcn/ui    | `context7_resolve-library-id` → `context7_query-docs`        | Component patterns   |
| Vitest       | `context7_query-docs(libraryId="/vitest-dev/vitest")`        | Test setup, matchers |

### 3. Authority Hierarchy (Conflict Resolution)

1. **PRD.md** — Functional requirements (authoritative)
2. **VDCVAULT-CHEETSHEET.md** — Domain constraints & red flags
3. **package.json** — Locked versions (non-negotiable)
4. **Official Docs (via Context7)** — API correctness
5. **This file** — Conventions & quick reference

### 4. Verification Checkpoint (Before "Done")

- [ ] `lsp_diagnostics` clean on changed files
- [ ] `npm run test:run` passes (or note pre-existing failures)
- [ ] `npm run build` succeeds
- [ ] Context7 or web search confirms API usage is current

## NEXT STEPS

1. ~~MVP pipeline + UI~~ ✅ Done
2. ~~Motion/animation system~~ ✅ Done (checklist-loader, success-celebration, stagger, reduced-motion)
3. ~~Vault sizing calculator~~ ✅ Done (calculator-aggregator, calculator-inputs)
4. ~~Repositories tab + charts~~ ✅ Done (repo-aggregator, repositories-table, size/immutability charts)
5. ~~Cloudflare Pages deployment~~ ✅ Done (publish.yml + functions/api/veeam-proxy.ts)
6. ~~Veeam sizing API integration~~ ✅ Done (consent dialog, sizing-results, derivation + headroom buffer)
7. ~~Growth projection~~ ✅ Done (growth-projector, growth-chart — multi-year)
8. ~~Recent-scans history + global settings~~ ✅ Done (IndexedDB persistence, localStorage settings)
9. Polish: loading states, error recovery UX, mobile responsiveness

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`comnam90/vdc-vault-readiness`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` (created lazily) + `docs/adr/`. See `docs/agents/domain.md`.
