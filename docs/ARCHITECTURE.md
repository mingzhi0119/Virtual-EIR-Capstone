# Architecture and extension boundaries

Updated December 15, 2026. The local and hosted editions share the FastAPI routes, browser interface and venture records contract. They use different inference and storage adapters.

## Founder interview

`eir/interview.py` defines the 15 topics, 48 questions, answer validation, coaching excerpt and report renderer. `eir/web/interview.js` presents the guide and submits changes through `eir/feature_routes.py`. An edit affects only the submitted fields. A null answer clears that field. Workspace revisions preserve earlier states. A report reads a specific saved revision and renders text without a model request. An interview coaching request uses chat and can consume model quota. The coach sees a bounded selection of context, so the full saved report is the reference for review. See [interview behavior](EIR_INTERVIEW.md).

## Internal HTTP interfaces

Requests and responses use JSON. These same-origin routes serve the interface. For exact fields consult `eir/models.py`, `eir/feature_models.py`, `eir/interview.py` and `eir/lab_models.py`.

| Resource | Methods and purpose |
| --- | --- |
| `/api/health`, `/api/models`, `/api/interview-guide` | GET service status, model choices and guide, respectively |
| `/api/ventures` and `/api/ventures/{venture_id}` | GET list or detail, POST to create, PUT to update a profile |
| `/api/ventures/{venture_id}/sessions` | GET list, POST to start, GET `/{session_id}` to read, POST `/{session_id}/chat` for a reply |
| `/api/ventures/{venture_id}/workspace` | GET current state and revision. All following paths are relative to this workspace |
| `/interview` and `/interview/report?revision=N` | PUT answer changes with expected revision, GET saved report at revision N |
| `/draft`, `/approve`, `/reject` | POST draft generation, PUT draft edits, POST explicit decisions |
| `/tasks/{task_id}`, `/goal`, `/evidence`, `/reviews`, `/checkins` | POST progress, goal updates, observations, reviews or check-ins |
| `/artifacts`, `/artifacts/generate`, `/artifacts/confirm`, `/brief/preview` | POST manual draft, AI draft, confirmation or brief preview |

On a revision conflict reload and compare the saved record before reapplying edits. For validation errors inspect the response detail and correct the input. After a timeout check saved state before retrying paid generation.

## Hosted storage and trade-offs

`hosting/main.py` supplies `PostgresStore` and `HostedOpenAI`. The shared schema has `ventures` and `revisions` for profiles, `sessions` for conversations, and `workspaces` and `workspace_revisions` for the current venture workspace and its snapshots. The PostgreSQL adapter translates the small SQL subset and serializes revision checks with a transaction advisory lock. This keeps local and hosted behavior aligned but limits write throughput. JSON snapshots simplify history while increasing storage and making broad analytics harder. Test old snapshots before changing fields.

`eir/hosted.py` adds a shared `demo_calls` ledger and checks the configured hosts and origins. Access control relies on deployment protection. Anyone admitted shares the same venture list and can edit its records. Do not use real founder data. See [operations and recovery](VERCEL_DEMO.md).

## Learning tools

`eir/lab_models.py`, `eir/labs.py` and `eir/web/labs.js` add typed experiment, decision, pitch and step-review artifacts inside the existing revisioned workspace JSON. Artifacts have separate contracts, draft confirmation and immutable revisions. Models generate advice fields; task IDs, original hypotheses, costs, original pitches and execution state remain server-held. Unknown optional task metadata defaults safely, and empty metadata is omitted from plan fingerprints to preserve pre-upgrade drafts. The Mentor Brief is a compact deterministic projection with reviewed Markdown download. Hosted call limits cover artifact generation. See the [acceptance report](../deliverables/2026-11-05/Pre-Week8-Implementation.md).

## Request flow

1. The browser loads the EIR interface on port 62607 and calls EIR's FastAPI routes.
2. `eir/app.py` handles venture/session routes; `eir/feature_routes.py` installs workspace routes. The local boundary rejects non-loopback clients and unexpected browser origins.
3. `eir/store.py` loads confirmed profiles, revisions and session history. `eir/feature_store.py` manages separately revisioned planning records in the **same EIR SQLite database**.
4. `eir/coaching.py` composes common policy, Persona instructions, bounded saved context and messages. `eir/planning.py` validates structured proposals and applies explicit founder decisions.
5. `eir/runtime.py` selects the model provider. By default, `GoatClient` calls GOAT on 62606 and consumes SSE; GOAT calls local Ollama on 11434. With explicit OpenAI configuration, `eir/openai_client.py` calls the official Responses API directly, keeps the key in the backend, and supplies a strict JSON schema for planning. Both use the same bounded context and founder approval rules.
6. The browser receives the reply/proposal. Generation does not approve plans, alter confirmed facts or complete real-world work.

## Responsibilities

| Component | Owns | Does not establish |
| --- | --- | --- |
| `eir/web/`, `eir/frontend/` | Profile/workspace controls and inherited appearance | Automatic approval or factual reliability |
| `eir/personas.py` | Communication adaptation, override and general default | Independent finance/legal experts or autonomous agents |
| `eir/coaching.py` | Coaching policy, selected context and GOAT client | Unlimited memory or verified external facts |
| `eir/runtime.py`, `openai_client.py` | Explicit provider choice, private key loading and Responses transport | Offline cloud inference or automatic paid retries |
| `eir/planning.py`, `feature_models.py` | Proposals, validation, revision and progress rules | Automatic task execution or automatic success claims |
| `eir/reviews.py`, `web/reviews.js` | Sourced observations, immutable corrections, criterion review, explicit founder-confirmed achievement and weekly check-in history | Independent verification, AIN approval or automatic reminders |
| `eir/store.py`, `feature_store.py` | Persistent state and revision history | Multi-user authorization or automatic profile/workspace synchronization |
| `apps/goat/` | Pre-existing platform, original UI and reused inference API | New Capstone ownership or acceptance of every upstream feature |
| Ollama | Local model serving | Hosted handoff, unlimited GPU capacity or validated coaching quality |

## Persistence and context

`var/eir/ventures.sqlite3` holds EIR profiles, sessions and separate workspace/revision tables; the workspace is not a second live database. GOAT runtime metadata uses `var/goat/chat_logs.db`. Both are ignored by Git.

Profiles require confirmation and revision checks. Plans have draft/approval/rejection state, version lineage and report-preserving revisions. Progress uses absolute counts, with stale-write/dependency validation. Profile actions and workspace tasks are distinct, not automatically synchronized.

Workspace JSON now also stores evidence, goal reviews and check-ins; older rows load empty defaults without a destructive migration. Achievement requires all criteria supported by active evidence, resolved tasks and explicit founder confirmation in one revision-checked transaction. Reopen to correct a closed goal. Corrections preserve original observations/reviews and flag earlier judgments as stale. Weekly reports save server-read task snapshots without changing counts. The latest report and review enter bounded coaching context with explicit limitations; complete history remains in storage.

The legacy-profile admission limit is 5,500 serialized characters excluding separately bounded Persona fields. Selected workspace context is bounded to 1,600 characters. The combined 8,000-character system-context budget reserves policies and relevant workspace context; a large profile becomes an explicitly partial view with omission metadata. Full storage is retained. Remembering a record does not mean every detail is in every model call.

## Extension rules

- Extend `eir/` first; preserve GOAT's HTTP contract unless a separately reviewed upstream change is necessary.
- Keep proposals separate from confirmed state. Test corrections, stale writes, restart and project association.
- Follow [feature gates](TEAM_ROADMAP.md); ordinary chat is not all dedicated workflows.
- `EIR_GOAT_BASE_URL` configures a GOAT-compatible endpoint. An arbitrary model provider is **not** a drop-in configuration change; it needs an adapter, compatibility checks and evaluation. The explicit OpenAI adapter is now available; see [API setup and validation](OPENAI_DEMO.md).
- No current claim of EIR web search, knowledge ingestion, scheduling, specialist-agent orchestration or real-mentor response processing.
- Portable runnable handoff needs explicit resource/model/deployment choices and safeguards. Public source and the static showcase do not fulfill runtime handoff alone.

See [local instructions](LOCAL_RUN.md) and [IP/reuse boundaries](IP_AND_REUSE.md).
