# Virtual EIR | Final validation

**15 December 2026 · Team 3 · Windows x64**  
Scope covers the final handoff candidate in this distribution, including the interview workflow, corrected hosted bundles and updated browser fixture. The accompanying handoff identifies the release revision. Tests used fictional data and isolated storage.

## Results

Commands run from the project root unless the table names another directory. The [CI workflow](../.github/workflows/prototype-checks.yml) lists the exact multi-file lint targets.

| Check | Command or procedure | Observed result |
| --- | --- | --- |
| EIR backend and integration | `python -m pytest tests -q -rs` | 199 passed, 1 skipped in 21.48 s on retest. Optional PostgreSQL restart test requires an isolated `EIR_TEST_DATABASE_URL`. One Starlette warning about future HTTP client compatibility. |
| Source checks | CI Ruff check and format commands, EIR TypeScript and ESLint commands | Passed. Format checks covered 36 EIR and 5 GOAT files. |
| Launcher | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-local-launcher.ps1` | 5/5 simulated scenarios passed, including no models, occupied port, readiness failure and provider mismatch. |
| GOAT backend in `apps/goat` | `python -m pytest __tests__/backend __tests__/contracts -q` | 540 passed, 8 skipped, 10 additional subtests passed in 143.71 s. Skip reasons were not printed in the quiet run. |
| Backend boundaries in `apps/goat` | `python -m tools.contracts.check_api_contract_sync` and `lint-imports` | API artifacts in sync. One import contract kept, zero broken. |
| Frontend in `apps/goat/frontend` | `npm run lint`, `npm run depcruise`, `npm run contract:check` | Passed. No violations across 83 modules. Contract generation passed after using a writable temporary path without a hash character. |
| Frontend regression and build in the same directory | `npm test -- --run --maxWorkers=1` and `npm run build` | 217/217 tests passed across 50 files in 79.18 s. TypeScript and Vite production build passed. |
| EIR packaging | `node scripts/build-eir-hosted.mjs`, `node scripts/build-eir-vercel.mjs`, `node scripts/build-eir-showcase.mjs` | All passed. Hosted bundle contains 33 allowlisted files including interview assets. Static showcase contains two recorded sessions. |
| Service startup | Uvicorn factories `server:create_app` in GOAT and `eir.app:create_app` at root, bound to loopback on 62606 and 62607 | Both health endpoints returned HTTP 200. EIR home and venture list returned 200. Test services stopped after checks. |

## Browser acceptance

- `node scripts/verify-interview-ui.mjs` passed in Chromium with FastAPI, temporary SQLite and an offline model fixture. The test created a venture, opened an interview before planning, retained an edit after a rejected save, resumed after reload, distinguished estimates from unknowns, downloaded a reviewed report and handed context to coaching. It checked mobile and desktop layouts.
- `node scripts/verify-week4-workspace-edges.mjs` passed 10/10 groups after the fixture included the interview module. Coverage includes independent task confirmation, draft preservation, dependencies, pause and resume, and a 390 px viewport.
- `node scripts/verify-request-recovery.mjs` passed 10/10 groups covering uncertain writes, recovery and retry controls. Both intercepted browser suites used temporary copies with only the Edge channel selection removed because Edge exited during startup. Results apply to Playwright Chromium.

## Reproduction and limits

Python 3.14.4, Node 24.14.1, npm 11.11.0. Local Git cloning failed during shell initialization. A separate index export received the candidate source and tests without developer settings or databases. Network access to package registries was unavailable. A fresh virtual environment used cached wheels via `python -m pip install --no-index --find-links wheelcache -r apps/goat/requirements-ci.txt` before the Starlette pin. Frontend installation via `npm ci --offline --no-audit` with the local npm cache installed 614 packages. GOAT backend tests used the existing development environment.

The cached Starlette 1.0.0 client failed three IPv6 test cases before requests reached the application. The clean environment retest loaded Starlette 1.7.0 from the development installation using an isolated module path. Dependency checks and all applicable EIR tests then passed. CI requirements now specify that version. A fresh online download of the final dependency set remains unverified.

**Assessment.** Local application and packaging checks support a supervised prototype handoff. A local Ollama connection timed out during model discovery. No new live generation, hosted database persistence, production deployment identity or multi-user readiness is certified by these tests. Verify a fictional coaching exchange on the intended host before a live demonstration.

## Final archive verification | v1.0.1-capstone-final

The first extracted copy returned 197 passes, two failures and one skip after midnight UTC while the local date was still December 15. The evidence and check-in tests computed tomorrow using local time. The service compares dates against UTC, so both supposedly future dates were already valid. The test fixtures now follow the service calendar. Repeating the suite on the extracted source with the corrected tests returned **199 passed, 1 skipped** in 17.86 seconds. The optional PostgreSQL check remained skipped. Ruff passed. No runtime code changed.

[Application CI](https://github.com/mingzhi0119/Virtual-EIR-Capstone/actions/runs/49677428764) also completed dependency installation and Windows checks on a fresh hosted runner. Vercel reported a successful application deployment for [the preceding application commit](https://github.com/mingzhi0119/Virtual-EIR-Capstone/commit/185b066d5bb5767aa5e77d231ba607dba964b5f6). The shared demo restored a fictional venture, opened the 48-question interview and displayed the full report without editing the record or requesting a model reply.
