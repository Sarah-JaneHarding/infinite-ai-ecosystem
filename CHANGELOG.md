# Changelog

All notable changes to INFINITE-AI are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html) — the
project is pre-1.0 until Stage 18's exit gate passes and a pilot school is live.

---

## [Unreleased]

### Changed

- **Design-system components on tokens only; lemniscate mark; card accent line** (`packages/design-system/src/components/`, `apps/web/src/lib/roles.ts`, Phase 2 re-skin Task 3)
  - `Button`, `Card`, `Badge`, `StatusPill`, `InfinityMark` use `var(--iai-*)` tokens only (no hex, no Tailwind palette class, no retired hue token; a scan test checks it). Fills take `--iai-primary-text`, so none of the dark white-on-fill failures of OQ-065 comes from these components.
  - `InfinityMark` draws the BRAND_KIT lemniscate (one path, `0 0 64 32`, gradient accent to primary, a gradient id per instance). `ModularCard`'s per-role hue gradients are retired: a neutral surface header with a 3 px accent line; **prop `hue` is replaced by `accent`** (`'primary' | 'accent' | 'highlight' | 'success' | 'danger' | 'muted'`, type `CardAccent`). `ROLE_HUE` becomes `ROLE_ACCENT`.
  - `design-system-styles.spec.ts` no longer asserts the 16 gradient classes (they are gone); it asserts the token classes are compiled and every referenced token is defined (ruling in `docs/STAGE_LOG.md`). The legacy alias block is emptied by the web migration, not here.
- **Token layer rewritten to the ratified brand: light default, dark opt-in** (`packages/design-system/src/tokens.css`, `tokens.ts`, `docs/BRAND_KIT.md`, OQ-065)
  - `tokens.css` defines the light theme at `:root` and the dark theme under `:root[data-theme='dark']` (no OS-driven dark), imports the generated brand theme,
    keeps the space, radius, shadow and motion scales, and drops `.iai-spectrum`, Playfair Display, DM Sans and the eight hue values. New tokens: `--iai-input-border`,
    `--iai-focus-ring`, `--iai-link`, `--iai-link-accent`, `--iai-fill-*`. Status tokens are redefined from the brand per theme.
  - `tokens.ts` exports `COLORS` (brand roles), `FONTS` `{ display, body, mono }`, `STATUS_COLORS` and `STATUS_COLORS_DARK`; `SPECTRUM` and `CARD_GRADIENT` are removed.
    The retired hue names stay as one marked legacy block in the CSS and `LEGACY_HUES` in the TS until the components PR migrates their users.
  - `theme-contrast.spec.ts` checks 75 contrast pairs in light and 69 in dark (text 4.5:1, input border and focus ring 3:1). `BRAND_KIT.md` follows the Ops values; the light palette awaits the owner (OQ-065).
  - **Takes effect at merge** (`globals.css` imports `tokens.css`): the app is light for everyone including OS-dark users, the retired hue aliases change colour, `--iai-font-title` becomes the Space Grotesk stack (system fallback until the fonts task), and `CapsCanonConsole.tsx`'s OS-driven `dark:` classes now sit on a light page. The components and web migration follow; do not ship this to users without it. White text on the dark theme's bright fills fails (OQ-065) and is fixed in that migration.

### Added

- **Vendored Ops brand tokens with a drift test** (`packages/design-system/src/brand/`, `scripts/brand-sync.ts`)
  - `pnpm brand:sync <Ops checkout>` copies the Ops `brand.tokens.json`, `brand.tokens.css` and `fonts.manifest.json` byte for byte
    (version `75b604bbd6368008`), refuses if the `version` does not recompute, and generates `theme.generated.css` (dark colours under
    `:root[data-theme='dark']`, shared font and radius variables at `:root`). `readBrand()` and `brandVersion()` read them.
  - `brand-vendored.spec.ts` checks the version recipe, css values against json, font families against json, the generated file against a fresh
    regeneration, no duplicate `--iai-*` name in a block, and 16 text-on-background pairs at 4.5:1. No token, component or app change.
- **CI check that `npm install` keeps working** (`.github/workflows/ci.yml`, OQ-049)
  - New `npm install compatibility` job (`npm-install`): installs with `npm install --ignore-scripts --no-package-lock` and fails
    if `node_modules/@infinite-ai` is missing or empty, or any entry in it is not a symlink to its workspace folder. It does not run
    install scripts and does not replace the pnpm jobs. OQ-049 is resolved: the owner decided npm stays a supported install path.

### Fixed

- **Removed the expired `commons_pattern_sharing` feature flag** (`packages/config/src/flags.ts`, `flags.spec.ts`, `docs/OPERATOR_MANUAL.md`, OQ-054)
  - It expired on 2026-11-15, which failed `pnpm check:flags` (Stage 18), and nothing in `apps/*` or `packages/*` read it. The owner chose to
    remove it (OQ-054 option 1) because LE-08 Commons pattern sharing is not built yet. Re-add a flag with a fresh expiry when it is.
    The tests that named it now use `pilot_school_onboarding_wizard`; the expiry boundary test uses that flag's real 2027-02-01 date.
- **`npm install` crashed with `Cannot read properties of null (reading 'edgesOut')`, and `pnpm audit:supply-chain` failed** (root `package.json`, `pnpm-lock.yaml`)
  - Root cause of the crash: `vitest` peers on `vite`; npm resolves that to `8.x`, whose optional `@vitejs/devtools` peer pulls
    `@vitejs/devtools-vitest`, which peers back on `vitest@*`, a cycle arborist cannot resolve. pnpm never saw it because the lockfile
    pins `7.3.6`. `vite` is now pinned to `7.3.6` in `overrides` and `pnpm.overrides`; no version moves under pnpm. Verified on a clean
    copy: `npm install --ignore-scripts --no-package-lock` succeeds and all 35 `@infinite-ai/*` packages are symlinks. A new test in
    `workspace-install-compat.spec.ts` keeps the override equal to the lockfile's `vite`. Three other hypotheses were tested and
    ruled out first (mixed `^5.1.0` / `5.1.0` vitest pins; the `vitest@5.1.1` release of 2026-11-18; pinning `@vitest/browser-playwright`).
  - `pnpm audit:supply-chain` (Stage 16) failed on GHSA-7589-6fvf-x4pw (high, `effect <=3.22.0`, via `prisma → @prisma/config`). Pinned
    `effect` to `3.22.5` the same way `nanoid` and `deepmerge-ts` were. Recorded in `docs/DEPENDENCIES.md`.
- **`npm install` failed on the whole repository** (`package.json` in the root, `apps/*` and `packages/*`, `pnpm-lock.yaml`)
  - npm stopped at `EUNSUPPORTEDPROTOCOL: Unsupported URL Type "workspace:"` because internal dependencies were declared
    `workspace:*`. All 71 are now the exact version of the workspace package they point to (`"0.1.0"`; `"*"` was tried first and
    `pnpm audit:supply-chain` rejects range specifiers). The root declares `workspaces` and mirrors `pnpm.overrides` as `overrides`, and
    the pnpm lockfile was regenerated (only the 71 specifier lines changed; no package version moved). pnpm and npm both install from
    a clean copy and link every `@infinite-ai/*` package to its local folder. A new test
    (`packages/config/test/workspace-install-compat.spec.ts`) keeps the two tools in step and fails if a declared version differs from the
    package's own version. Consequence: bumping a workspace package's version now means updating the packages that depend on it, and that
    test lists them. What an npm install does not cover (the pnpm build-script allow-list, a second lockfile) is OQ-049.

### Removed

- **Expired `billing_dunning_emails` feature flag** (`packages/config`)
  - Passed its `expiresAt` (2026-11-01) and failed the `check:flags` CI gate on every PR.
    The feature is not shipping, so the flag is removed rather than extended. Nothing in
    product code evaluated it. Flag tests now use the remaining flags;
    `docs/ONBOARDING_GUIDE.md` Step 4 updated. Re-add a flag when dunning emails are built
    (needs a transactional email provider, OQ-021).

### Added

- **Widget archive, Studio and Board sources, classroom tools and the toolbox catalogue** (`apps/web/public/widgets`, `tools/widget-studio`, `docs/TOOLBOX_CATALOGUE.md`, `docs/WIDGET_STUDIO_AND_BOARD.md`; OQ-044, OQ-045)
  - 80 single-file widgets with a hashed index and tests; TB-W14 to TB-W20 are seven new classroom tools (no agent, no network, no microphone). Archived, not served, and not yet wired: no release has been ratified.
- **Widget registry rules** (`@infinite-ai/widget-registry`, `docs/WIDGET_REGISTRY_DESIGN.md`; OQ-037 to OQ-039)
  - Release package rules: ratification by a named person, reason required, forward-only roll back, wire only a ratified version. Pure TypeScript, no I/O, no new dependencies.
- **Dev-only chaining and grounding for MOD-01** (`pnpm dev:run-pipeline --chain`; OQ-030 option C)
  - Each CE-01…CE-09 agent gets the ratified L0 documents and the provisional drafts earlier
    agents produced in the same run, labelled, plus a calibration addendum. Production
    behaviour, prompts and pipelines unchanged.
  - `--context-file` for `dev:run-pipeline` and `dev:run-agent`.
  - Worker: job body extracted to `job-processor.ts` and age-checker wiring to
    `age-checker.ts` (no behaviour change) so the BullMQ worker and the in-process runner share
    one code path; optional `StepExecutorDeps.buildPayload` (unset in production).

- **Live agent and pipeline runners** (dev-only; `docs/FREE_LOCAL_TESTING.md` Part 8.3–8.5)
  - `pnpm dev:run-agent`: one agent against the live gateway via the worker's own step
    executor; keeps the raw reply, usage, provider, latency and failure stage.
  - `pnpm evals:run-live`: golden sets on a live model; `calls.jsonl` + `summary.json`.
  - `pnpm dev:run-pipeline`: validates input, starts a run, enqueues the worker's job, and
    watches it through the Run Inspector. Never decides a human gate.
  - Refuses non-fixture tenants and `NODE_ENV=production`.
  - `StepExecutorDeps.fetchImpl` (optional, default global `fetch`); `PIPELINE_QUEUE_BINDINGS`
    is now the single pipeline-to-queue table the worker and the runner both use.

- **Free local testing manual** (`docs/FREE_LOCAL_TESTING.md`)
  - Step-by-step guide to running the stack on a local/free OpenAI-compatible model.
  - `LOCAL_MODEL_TIMEOUT_MS` (gateway, default 30 000 — behaviour unchanged): the `local`
    adapter's 30 s request limit was hard-coded and too short for CPU-only models.
  - `pnpm routing:local` (`scripts/make-local-routing.ts`,
    `apps/gateway/src/routing/single-provider.ts`): derives a one-provider routing file from
    `routing.json` so the gateway boots with a single credential.

- **Stage 88 — Task 16, batch 8: READMEs for the three apps (closes Task 16)**
  - `README.md` for `apps/web`, `apps/gateway`, `apps/worker`. Verified two claims
    against real source before writing rather than after: `apps/gateway`'s adapters are
    genuinely the only files in the repo allowed to import a provider SDK (confirmed
    against `eslint.config.mjs` and a repo-wide grep); `apps/worker`'s `step-executor.ts`
    wires in only two specific guardrail checks directly
    (`checkAgeAppropriateness`, `checkDiagnosticLanguage`), not the full
    `runInputGuardrails`/`runOutputGuardrails` engine — a real, already-documented gap
    in the source (OQ-015/OQ-026), stated precisely rather than implied away.
  - **Closes Task 16** ("Add a `README.md` per package"): all 34 packages/apps that had
    none at the start of this sweep now have one, across eight batches (Stages 81–88).

- **Stage 87 — Task 16, batch 7: READMEs for provisioning, billing, warehouse, analytics, learning**
  - `README.md` for `packages/provisioning`, `packages/billing`, `packages/warehouse`,
    `packages/analytics`, `packages/learning`. Found and flagged three real
    cross-package gaps rather than glossing over them: `provisioning` and
    `school-setup` have two independent, non-shared schemas for the same "school
    profile" concept; `billing`'s dunning state machine and `provisioning`'s tenant
    lifecycle share status names but neither package imports the other; and a
    first-draft `warehouse` README overclaimed a data-flow link to `analytics` that a
    grep found doesn't exist in code.

- **Stage 86 — Task 16, batch 6: READMEs for the remaining thin modules and curriculum-seed**
  - `README.md` for `packages/learner-client`, `packages/low-tech-assessment`,
    `packages/prompt-builder`, `packages/system-prompt-builder`,
    `packages/curriculum-seed`. Corrected a first-draft overclaim that
    `MOD01_CURRICULUM_PIPELINE` "calls" `curriculum-seed`'s executors directly — the
    pipeline file only declares step shape; `apps/worker` does the real wiring.

- **Stage 85 — Task 16, batch 5: READMEs for five L7 module packages**
  - `README.md` for `packages/compliance`, `packages/gamification`,
    `packages/pd-journal`, `packages/school-setup`, `packages/document-annotation`.
    Verified `school-setup`'s onboarding-wizard link and corrected
    `document-annotation`'s first-draft guess at a consumer (a repo-wide grep found
    none exists yet) before committing either.

- **Stage 84 — Task 16, batch 4: READMEs for the agent runtime and eval harness**
  - `README.md` for `packages/agents`, `packages/orchestrator`, `packages/prompts`,
    `packages/agent-builder`, `packages/evals`. Found and wrote up two real gaps
    honestly rather than glossing over them: `agent-builder`'s `workflow.ts` comment
    references a `compile()` to `PipelineDefinition` that doesn't exist anywhere in the
    package's source, and `bootAgentRegistry()`'s existence checks default to
    always-true and have no real application caller (`apps/worker`/`apps/gateway`) —
    corrected an earlier draft's overclaim that the registry enforces the full
    Definition-of-Done agent checklist.

- **Stage 83 — Task 16, batch 3: READMEs for the guardrail plane**
  - `README.md` for `packages/guardrails`, `packages/policy`, `packages/deident`.
    Caught and corrected a real inaccuracy before committing: a first draft claimed
    `deident` itself attaches the `deidentified: true` provenance stamp — a repo-wide
    search showed callers set that stamp, and this package only supplies the
    tokenisation/scrubbing primitives that make it true.

- **Stage 82 — Task 16, batch 2: READMEs for the data plane and the Brain**
  - `README.md` for `packages/db` (L3) and `packages/brain` (L4), each tying its files
    back to the specific rule or manual concept they satisfy (rule 5's tenant-scoped
    client, rule 11's supersede-don't-update invariant, the fixed retrieval-stage order).

- **Stage 81 — Task 16, batch 1: READMEs for cross-cutting foundation packages**
  - `README.md` for `packages/{config,contracts,security,telemetry,testkit,design-system}`
    — what each package does, where it fits the L0–L8 stack, and how to run its tests.
    First of several batches covering all 34 packages/apps that had none.

- **Stage 80 — Failure-path tests for `packages/system-prompt-builder` (closes Task 15)**
  - `packages/system-prompt-builder/test/system-prompt-builder.spec.ts` (8 new tests):
    `TenantContext`'s `locale`/`province` length bounds, and `RequestMeta` — exported
    for validating untrusted per-call metadata but never `.parse()`d internally,
    including its `provenance.deidentified: z.literal(true)` field, this package's own
    encoding of rule 4's PII-provenance invariant, now proven to actually reject
    `false` rather than being enforced only at compile time.
  - This closes audit Task 15 ("Add failure-path tests to thin packages") across all
    ten packages: `compliance`, `apps/web`, `gamification`, `pd-journal`,
    `school-setup`, `document-annotation`, `learner-client`, `low-tech-assessment`,
    `prompt-builder`, `system-prompt-builder`. Final check: `pnpm typecheck` and
    `pnpm test` both pass across all 53 packages in the monorepo.

- **Stage 79 — Failure-path tests for `packages/prompt-builder`**
  - `packages/prompt-builder/test/prompt-builder.spec.ts` (9 new tests): `VariableName`
    and `PromptBudget` are both exported specifically so a caller can validate untrusted
    input before it reaches the builder, but nothing internal calls `.parse()` on
    either — so neither had a test of its own. Closed: `VariableName`'s lower-snake-case
    regex, and `PromptBudget`'s `int().positive()` constraints on all three fields.

- **Stage 78 — Failure-path tests for `packages/low-tech-assessment`**
  - `packages/low-tech-assessment/test/low-tech-assessment.spec.ts` (8 new tests):
    `ScanResult` and `AssessmentSession` were only ever built through always-valid
    fixture helpers (`makeScan`/`makeSession`) — neither schema had a rejection
    test of its own. Closed: `ScanResult`'s `cardNumber` bound and `CardSide` enum;
    `AssessmentSession`'s empty `sessionId`/`title`, out-of-range `classSize`, and
    empty `questions` array.

- **Stage 77 — Failure-path tests for `packages/learner-client`**
  - `packages/learner-client/test/learner-client.spec.ts` (14 new tests):
    `LearnerProfile`'s empty-identifier constraints, `ActivityNode`'s empty
    `title`/`activityId`, and all three offline-event payload schemas
    (`QuizAnsweredPayload`, `ActivityCompletedPayload`, `AssessmentSubmittedPayload`)
    had zero rejection tests — every prior test built payloads through a fixture
    helper that was always already valid. Also closes `OfflineEvent`'s own
    envelope constraints (empty `eventId`, malformed `occurredAt`).

- **Stage 76 — Failure-path tests for `packages/document-annotation`**
  - `packages/document-annotation/test/document-annotation.spec.ts` (10 new tests):
    `CommentPayload`, `TextBoxPayload`, and `StampPayload` had zero rejection tests
    despite real constraints of their own (`min(1)` body/label, `.positive()`
    width/height) — closed, including a regression test documenting that
    `TextBoxPayload.body` deliberately has no `min(1)` (an empty text box is a valid
    in-progress state). The `Annotation` envelope and `AnnotationReply` schemas'
    own constraints (empty identifiers, malformed `createdAt`) were also untested —
    every prior test exercised business-logic checks instead of the schemas.

- **Stage 75 — Failure-path tests for `packages/school-setup`**
  - `packages/school-setup/src/__tests__/types.spec.ts` (5 new tests): `validateSchoolConfig`
    — `validate.ts`'s one exported function whose whole purpose is safely parsing a raw
    `unknown` value — had zero tests of its own; every existing test called
    `SchoolConfig.parse` directly instead. Now proven to accept valid raw input, reject an
    empty object, `null`, a plain string, and input with a nested schema violation.

- **Stage 74 — Failure-path tests for `packages/pd-journal`**
  - `packages/pd-journal/test/pd-journal.spec.ts` (6 new tests): `resolveCycleYear`'s
    documented clamp to cycle year 3 for a date years past the cycle end — previously
    unreached, since every existing test's `asOf` stopped exactly at the year-3 boundary
    and never went further out. `buildPdCycleSummary`'s re-tagging of each entry's
    `educatorToken` to its journal `Map` key, rather than trusting whatever token the
    entry itself carries, is now proven to correctly override a mismatch — a
    data-attribution-integrity path with no prior test.

- **Stage 73 — Failure-path tests for `packages/gamification`**
  - `packages/gamification/test/schemas.spec.ts` (new, 12 tests): `LearnerGamificationProfile`
    — the input state `processEvent` trusts completely — now has its own constraints
    (non-negative/integer `xp` and `streakDays`, `level` ≥ 1, non-empty `profileId`) proven
    to reject bad data, plus the same for `AssessmentCompletedEvent`, `ModuleCompletedEvent`,
    `GateApprovedEvent`, and the `GamificationEvent` discriminated union (unknown `type`,
    malformed `occurredAt`).
  - `packages/gamification/test/gamification.spec.ts` (4 new tests): `assessment_completed`
    — a real event type and switch case with zero prior coverage — now exercised end-to-end
    through `processEvent`; `streak_30`'s `minLevel: 2` badge gate now proven enforced
    (previously only the self-gating `level_5`/`level_10` badges were tested).

- **Stage 72 — Failure-path tests for `apps/web`**
  - `apps/web/tests/unit/env.spec.ts` (9 new tests): proves `WebEnvSchema` actually
    rejects an under-length `NEXTAUTH_SECRET`, a malformed `NEXTAUTH_URL` or
    `AUTH_KEYCLOAK_ISSUER`, and an out-of-enum `NODE_ENV` — the schema's own validation
    boundary, previously unreached by any test because `getWebEnv()` short-circuits to a
    fixed test object whenever `NODE_ENV==='test'`. Also exercises `getWebEnv()`'s
    production throw-on-invalid-env path directly, via `vi.stubEnv`.
  - `apps/web/tests/unit/roles.spec.ts` (3 new tests): proves `roleCanViewPath` — the
    RBAC gate behind this app's page routing — denies same-prefix path-name collisions
    (`/teacherx` against the allowed `/teacher`, `/approvalsx` against the allowed
    `/approvals`) rather than treating them as nested/allowed paths.

- **Stage 71 — Failure-path tests for `packages/compliance`**
  - `packages/compliance/test/schemas.spec.ts` (new): 23 tests proving the package's
    seven exported Zod input schemas actually reject invalid data (out-of-range
    percentages/quintiles/stages/cycle-years, empty identifier strings) — the package's
    real input-validation boundary, previously untested despite 35 existing tests
    thoroughly covering its business logic.

- **Stage 70 — Mirrored `SECURITY.md` to the repository root**
  - `SECURITY.md` (new, root): a short pointer GitHub's Security tab can find, with the
    "report to the repository owner, not a public issue" instruction stated directly and
    a link to `docs/SECURITY.md` — the single canonical copy — for the full policy.

### Fixed

- **Stage 69 — Approved pnpm native build scripts**
  - `package.json`'s `pnpm.onlyBuiltDependencies`: added `cpu-features`, `ssh2`,
    `protobufjs` (all three transitively required by `testcontainers`, the Docker-backed
    integration-test tooling), and `msgpackr-extract` (required by `bullmq`,
    `apps/worker`'s real job-queue library). Each traced to its actual dependency chain
    and cross-checked against npm registry maintainer metadata before approving — not a
    blind `pnpm approve-builds --all`. Removes the "Ignored build scripts" warning every
    `pnpm install` printed.

### Added

- **Stage 68 — CODEOWNERS and Dependabot**
  - `.github/CODEOWNERS`: path-scoped ownership covering every CLAUDE.md-named
    invariant-enforcing area (`packages/db`, `packages/guardrails`/`packages/deident`,
    `apps/gateway`, `packages/policy`/`packages/contracts/src/popia`), plus
    `packages/security`, `infra/`, `.github/workflows/`, and
    `scripts/verify-stage.ts`. Every handle is a real collaborator (checked via the
    GitHub API first) — no invented teams.
  - `.github/dependabot.yml`: weekly version updates for the whole pnpm workspace (one
    `npm` ecosystem entry, patch/minor grouped) and for third-party GitHub Actions used
    in `.github/workflows/*.yml`.

### Removed

- **Stage 67 — Dead CodeDeploy-to-EC2 scaffolding**
  - `appspec.yml`, `buildspec.yml`, `scripts/restart_server.sh`: deleted. Unmodified
    placeholder boilerplate (Node 18/npm, `/var/www/html`, `systemctl restart nginx`)
    from before this repo settled on its real, single deployment path — Docker → ECR →
    ECS Fargate via `.github/workflows/cd.yml` and `infra/terraform`. Nothing referenced
    any of the three files.

### Fixed

- **Stage 66 — `verify:stage` gate extended through Stage 65**
  - `scripts/verify-stage.ts`: eleven new stage entries (`55`–`65`) closing a gap where
    the cumulative gate script had stopped at id `54` while eleven real stages had
    already shipped — `pnpm verify:stage <NN>` was silently not covering any of them.
  - `.github/workflows/ci.yml`: `Stage gate` step bumped from `pnpm verify:stage 52` to
    `pnpm verify:stage 65` (it had drifted three stages further behind even the script's
    own array).

- **Stage 65 — Terraform module de-duplication (`vpc`/`rds`/`elasticache`)**
  - `infra/terraform/environments/test/main.tf`: rewired onto the same `network`/
    `database`/`cache` modules `modules/stack` uses for dev/staging/production, composed
    directly (no ALB/Langfuse/SES/observability/SNS — not needed for this environment's
    purpose). Fixes a real gap, not just duplicated code: the old `rds` module had no
    role-based access model, so `test` was not proving the tenant-isolation role split
    (`migrator`/`app_rw`/`worker_rw`/`analytics_ro`) rule 5 requires everywhere else.
  - `infra/terraform/modules/{vpc,rds,elasticache}/`: deleted — unreferenced after the
    rewire above.
  - `infra/terraform/README.md`: `test` environment added to the layout list.

### Added

- **Stage 64 — Age-Appropriateness Judge (OQ-015 Gap 2, model-call half)**
  - `packages/prompts/src/AGE-APPROPRIATENESS-JUDGE/1.0.0.prompt.md`: a new Prompt Registry
    entry instructing the judge to render a verdict grounded only in the ratified DBE
    developmental-readiness clauses supplied for each call.
  - `packages/guardrails/src/age-appropriateness-judge.ts`:
    `createGatewayAgeAppropriatenessJudge`, a real `AgeAppropriatenessJudge` that calls the
    Model Gateway and fails closed (`appropriate: false`) on any network error, non-2xx
    response, non-JSON reply, or schema mismatch.
  - `apps/gateway/routing.json`: new `guardrail.age_appropriateness` logical model route.
  - `apps/worker/src/index.ts`: wires the real judge into `ageAppropriatenessCheckerFactory`
    by default for MOD-01/MOD-04 pipeline jobs carrying `gradePhase`.
  - 7 new tests (`packages/guardrails/test/age-appropriateness-judge.spec.ts`) covering the
    happy path, a genuine refusal, and every fail-closed path.
  - Still open: calibration (OQ-016) and the judge's PII-provenance scope — see
    `docs/OPEN_QUESTIONS.md` OQ-015's 2026-09-25 update.

- **Stage 18 — Launch readiness and handover**
  - Feature-flag registry (`packages/config/src/flags.ts`) with typed keys, owner, expiry enforcement and env-override pattern.
  - `pnpm check:flags` CI guard (`scripts/check-feature-flags.ts`) that exits 1 on any expired flag.
  - `CHANGELOG.md` (this file), `OPERATOR_MANUAL.md`, `ONBOARDING_GUIDE.md`, `HOW_TO_ADD_AN_AGENT.md`, `COST_MODEL.md`, `PILOT_PROTOCOL.md`, `INCIDENT_PROCESS.md`, `RUNBOOKS/canary-deploy.md`.
  - Flags: `pilot_school_onboarding_wizard` (default off, expiry extended to 2027-02-01 for pilot evaluation period), `billing_dunning_emails`, `commons_pattern_sharing` (both default off, expiring 2026-11-01/15).

- **OQ-019 — Benjamin Pine Primary School confirmed as pilot school #1 (2026-09-09)**
  - `packages/provisioning/src/pilot.ts`: `PilotTenantConfig` interface, `PilotTenantConfigSchema`, and `PILOT_COHORT` with Benjamin Pine Primary School as the first confirmed entry (small primary, Starter tier, Grades R–7, English LoLT, Term 4 2026 start).
  - `docs/PILOT_PROTOCOL.md` updated with the confirmed cohort table; two slots for schools #2 and #3 remain pending.

- **Stage 17 — Tenant lifecycle, provisioning, billing**
  - Onboarding wizard (7 steps, readiness score).
  - Tenant lifecycle state machine: `ACTIVE → SUSPENDED → CLOSED`.
  - Billing tier model (Starter / Professional / Enterprise) with per-learner and per-artefact pricing.
  - Metering and reconciliation pipeline with 15 % VAT invoicing.
  - Dunning state machine (OVERDUE → SUSPENDED → CLOSED escalation).
  - POPIA-compliant tenant closure: mutable data erased, audit and consent ledgers retained under legal-obligation basis.

- **Stage 16 — Security hardening and pen-test readiness**
  - CSP nonce generation, CSRF double-submit tokens.
  - Sliding-window rate limiting and per-tenant quota enforcement.
  - Agent tool allow-list enforcement and output safety patterns.
  - Supply-chain audit (`pnpm audit:supply-chain`), SBOM in `docs/sbom.json`.

- **Stage 15 — Observability, SLOs, DR**
  - Trace-coverage contracts for gateway and brain.
  - PII log-scrubbing (SA ID, email, phone, payment card patterns).
  - Paper restore-drill against all 8 runbooks.

- **Stage 14 — Experience surfaces**
  - Design system (Tailwind tokens, component library).
  - `apps/web` Next.js application with role-based routing.

- **Stage 13 — LE Learning Engine**
  - Promotion gate (k-anonymity ≥ 5, maturity ≥ 60 %, decay).
  - Pattern sharing to Commons pool (gated behind `commons_pattern_sharing` flag).
  - Nine LE agents (LE-01 through LE-09) with eval sets.

- **Stage 12 — MOD-05 Teaching Analytics & PD Studio**
  - Eight PD agents (PD-01 through PD-08).
  - CPTD points pipeline with `citedPolicyDocumentId` enforcement.
  - Cohort suppression (minimum cohort ≥ 5) and no-ranking policy.

- **Stage 11 — MOD-04 Teaching & Learning Toolbox**
  - Eleven TB agents (TB-01 through TB-11).
  - Readability-band validation, answer-key verification, accessibility checks.

- **Stage 10 — MOD-02 Support Analytics Centre**
  - SIAS tier model and state machine.
  - Safeguarding escalation (paging integration: OQ-014).
  - Bias monitor on skewed fixtures.

- **Stage 09 — MOD-03 Data Collection & Warehouse**
  - Ingest pipeline and domain-event log.
  - Analytics views (de-identified, `analytics_ro` only).

- **Stage 08 — MOD-01 Curriculum Engine**
  - Nine CE agents (CE-01 through CE-09).
  - CAPS alignment graph (source documents: OQ-002, OQ-005).

- **Stage 07 — Eval harness and golden sets**
  - Eval harness with LLM-as-judge scorer (calibration: OQ-016).
  - Schema-validated eval cases, per-module score gates.

- **Stage 06 — Agent runtime, orchestrator, guardrails, HITL**
  - DAG-based pipeline orchestration with human-in-the-loop gates.
  - Durability and resumability via Postgres-backed step runs.
  - Irreversible-tool gating, safeguarding escalation routes.

- **Stage 05 — Infinite Brain (L0–L4)**
  - Five memory tiers: constitution, nodes, edges, embeddings, episodes.
  - Append-only write path, retrieval, temporal decay, conflict queue.

- **Stage 04 — Model Gateway**
  - Single entry-point (`apps/gateway`) for all model calls.
  - Adapter pattern; no provider SDK in application code.
  - Cost budget enforcement and telemetry per call.

- **Stage 03 — POPIA layer**
  - Consent ledger, retention rules, data-subject requests.
  - Purpose limitation table (purpose before consent is deliberate).
  - De-identification service (`packages/deident`).
  - PII guard (provenance-first: `deidentified: true` stamp required).

- **Stage 02 — Identity, RBAC, audit ledger**
  - Role-assignment model, RBAC matrix.
  - Hash-chained audit ledger (append-only, tamper-evident).

- **Stage 01 — Data foundation, tenancy, RLS**
  - Tenant-isolated Prisma client (`withTenant()`).
  - Row-Level Security on every tenant-owned table.
  - RLS isolation suite (Testcontainers, real Postgres).

- **Stage 00 — Ground rules, repository, toolchain**
  - pnpm workspaces + Turborepo monorepo.
  - Strict TypeScript, ESLint flat config enforcing all eleven rules.
  - `packages/config` Zod-validated environment loader.

---

[Unreleased]: https://github.com/Sarah-JaneHarding/infinite-ai-ecosystem/compare/HEAD...HEAD
