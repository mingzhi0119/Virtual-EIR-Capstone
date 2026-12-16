# Virtual EIR | December 7 interview implementation plan

Source: Virtual EIR Pre-Meeting Notes, December 7, 2026, pp. 1–2. Treat every prompt as required interview coverage. The workflow, storage choices and acceptance tests below are implementation decisions. The notes do not specify a scoring scale or an approval threshold.

## Delivery sequence and acceptance gates

1. Map each prompt to a stable ID below. Keep one English guide for the browser, coaching context and mentor handoff. Verify completeness against both pages.
2. Add a venture-scoped answer map to existing revisioned workspaces. Save a topic atomically, accept partial answers, reject invalid IDs, preserve other topics, detect stale writes and support explicit corrections. Old records open empty without a migration write.
3. Put a guided interview before goal creation. Offer topic selection, progress, follow-up prompts, saved profile context and a way to resume. Distinguish reports, estimates, unknowns and exclusions with reasons. Keep unsaved edits safe on navigation and failed saves.
4. Carry open questions into coaching and plan proposals, including before a goal exists. Keep a compact Mentor Brief section and a complete, reviewable interview handoff. Preserve the separation between reports, observed evidence and activity.
5. Run isolated API and browser scenarios with fictional data. Check all topics, correction, restart, isolation, mobile layout, failed saves, follow-up, export and legacy regressions. Keep live data and deployment unchanged.

## Acceptance matrix

| Page | Topic ID | Required coverage |
| --- | --- | --- |
| 1 | founder | Background, role and relevant experience |
| 1 | idea | Venture concept and intended outcome |
| 1 | segment | Specific customer, defining traits and boundaries |
| 1 | needs | Concrete problems and ranked priorities |
| 1 | discovery | Extent of market research, method and learning |
| 1 | solution | Link to priority needs, design completeness |
| 1 | status | Working features, reliability, usability, depth and breadth |
| 1 | testing | Paper concepts, feature priorities, implementation alternatives, real use |
| 1 | competition | Alternatives, perceptual map, meaningful differentiation |
| 1 | defense | IP, speed to market and time before rivals respond |
| 1 | roadmap | Product evolution, milestones and sequencing |
| 1–2 | delivery | Design, development, support, production, partner options and necessity |
| 2 | channels | Ranked channels, customer relationships, acquisition efficiency, funnel |
| 2 | economics | Pricing, CAC, churn, CLV, ratio and rationale, COGS, gross margin, legal, accounting, development and partner costs |
| 2 | finance | P&L, cash needs and funding plan |

## Release boundaries

An unanswered prompt remains open. An estimate or unknown calls for follow-up. An exclusion needs a reason. Coverage measures documentation only. A completed interview cannot change a plan, certify product readiness or establish demand. Use fictional information for demonstrations. Do not include sensitive personal or financial details.

## Delivered workflow and verification

Open a venture and choose **Founder interview** from the main screen. Select a topic or follow the suggested order. **Save topic** records a partial answer set. **Save & continue** advances to another topic with unanswered questions. Reopening after a reload selects an unfinished topic. Each question offers a way to discuss the selected answer in the existing chat. The founder can edit the prepared message before sending.

The 15 topics contain 48 separately tracked prompts. The business model section has 11. The interview report includes the venture name, workspace revision, all prompts, answer types, responses and an open question for the next meeting. A mentor brief includes coverage and a suggested follow-up alongside existing plan and evidence records.

| Acceptance check | Result |
| --- | --- |
| All 48 prompts, all four answer types, explicit exclusions and incomplete responses | API validates topic membership, answer length and required explanations. All prompts appear in the report. |
| Corrections, stale writes and persistence | API tests cover corrections, idempotent saves, clearing an answer, stale reads and writes, a fresh app instance and venture isolation. |
| Plan and evidence integrity | Tests confirm that saving an interview preserves plan and evidence records. Coverage includes unknowns and justified exclusions. |
| Mobile and desktop founder journey | Headless Chromium exercised create, enter, failed save, retry, continue, reload, estimate, unknown, review, download and coaching at 390px and 1440px viewport widths. |
| Coaching handoff | The browser sent the selected estimate and its question to the chat endpoint. A deterministic model checked interview mode, the coaching instructions and the selected answer and returned a reply in the conversation. |
| Build and regressions | 199 Python tests passed. The optional isolated PostgreSQL test was skipped. ESLint, Ruff and the production frontend build passed. |

The browser check runs the real application and SQLite with a temporary database and a deterministic model. Live model coaching quality, hosted PostgreSQL and cloud deployment require separate verification.

### Reproduce

Run these commands from the repository root with its installed dependencies and the Playwright Chromium headless shell available.

~~~powershell
apps/goat/.venv/Scripts/python.exe -m pytest tests -q -rs
node scripts/verify-interview-ui.mjs
node apps/goat/frontend/node_modules/eslint/bin/eslint.js --config eir/frontend/eslint.config.mjs eir/web
apps/goat/.venv/Scripts/python.exe -m ruff check eir tests
node scripts/build-eir-ui.mjs
~~~

### Two-minute demonstration

1. Open a fictional venture and choose **Founder interview**. Open **Business model**.
2. Enter USD 24 per new paying customer as an estimate for CAC. Mark churn as unknown and save.
3. Preview the interview report. Point out the recorded assumptions, missing answers and the follow-up on churn.
4. Choose **Discuss with coach** beside CAC. The prepared message carries the question, estimate and amount. Send it with an available model to discuss how to verify the figure.
