# Protected classroom deployment and maintenance

December 15, 2026. This guide covers a shared fictional demonstration. Do not use this design for confidential intake. Before wider use, assign a service owner, define record retention, implement per-user authorization and arrange data protection and quality review.

## Set up an independent deployment

1. Obtain authorized access to the source and [review the license](IP_AND_REUSE.md). The original [classroom site](https://virtual-eir-demo.vercel.app) and its private settings are separate from GitHub. Use an operator-controlled Vercel project, PostgreSQL database and OpenAI API project. Keep production credentials out of fork and preview builds.
2. Connect the repository to Vercel with production branch `main`. Select FastAPI, set Root Directory to `hosting` and include files outside that directory in the build step. Enable Vercel Authentication for **all** deployments including production before supplying credentials. If full protection is unavailable, use the [local edition](LOCAL_RUN.md).
3. Provision a dedicated empty PostgreSQL database using TLS. The runtime account needs schema usage, table and index creation, and access to read and update its tables. Application initialization creates the necessary tables in the public schema. No seed file or manual migration is required for a new database.
4. Configure these server-side production settings in Vercel. Never upload the developer's local configuration or database.

| Name | Setting |
| --- | --- |
| `DATABASE_URL` | Private PostgreSQL connection URI with `sslmode=require`, `verify-ca` or `verify-full` |
| `OPENAI_API_KEY` | Operator-owned project key, acquired as in [OpenAI setup](OPENAI_DEMO.md) |
| `EIR_OPENAI_MODEL` | Explicit default model ID approved for the project |
| `EIR_OPENAI_MODELS` | Comma-separated allowed model IDs. The backend also includes the default |
| `EIR_DEPLOYMENT_PROTECTED` | Set to `1` only after enabling actual deployment protection. This flag alone provides no login control |
| `EIR_DEMO_DISABLED` | Optional. Set to `1` to pause hosted AI requests. Database edits remain possible |
| `VERCEL` and deployment host variables | Supplied by the platform. The entrypoint requires `VERCEL=1` and accepts hosts from `VERCEL_URL`, `VERCEL_BRANCH_URL` and `VERCEL_PROJECT_PRODUCTION_URL` |

5. With frontend dependencies installed, run `node scripts/build-eir-vercel.mjs` locally. Check the generated manifest in `var/eir-hosted-proof/bundle.json` for the interview module, browser script and appearance assets. Commit source and build instructions only. The build regenerates `hosting/eir/` from the allowlist in `scripts/build-eir-hosted.mjs`. Add new runtime modules and assets there before release.
6. Deploy the reviewed `main` revision. The Git configuration in `hosting/vercel.json` enables main only. The cloud build installs frontend dependencies from the GOAT lockfile and runs the build script. The hosted backend uses `hosting/requirements.txt` and `hosting/pyproject.toml` with Python 3.12 or later. It does not start GOAT or Ollama.
7. Compare the Ready deployment's source SHA with the intended Git commit. Verify that an unauthenticated visitor cannot see venture records. With approved access, check `/api/health`, open the Founder interview, save and reload a fictional answer, and preview the report. With budget approval, request one chat reply and a draft plan. Hosted model discovery returns the allowlist without validating API access. Record deployment ID, SHA and outcomes separately from CI. A successful local bundle build does not verify the live revision.

## Access and monitoring

Grant only approved reviewers access through the deployment owner. Keep any invitation URL out of repositories and handoff documents. All admitted users can read and edit all fictional ventures. Use a separate venture per trial. Replace or revoke invitations that have circulated beyond the intended audience.

## Usage limits and monitoring

All visitors share these limits, recorded in PostgreSQL so separate Vercel workers cannot reset them:

| Control | Behavior |
| --- | --- |
| Rolling minute | At most 6 AI request attempts in 60 seconds |
| Calendar day | At most 200 AI request attempts per UTC day |
| Concurrent generation | One AI request at a time across the demo |
| Abandoned worker | Reservation expires after 240 seconds; attempt still counts |
| Input body | Mutating request bodies capped at 65,536 bytes |
| Session history | Start a follow-up once saved turns exceed 16,000 characters |
| Output | At most 4,096 output tokens per AI request |
| Failure | No automatic OpenAI retries; unavailable quota storage prevents AI calls |

Chat, AI plan generation and artifact generation all consume quota; failed/invalid attempts also count. The request cap is not a dollar budget or a promise about the API account's total spending. It applies to this app, not other users of the operator's key. Usage limits do not isolate records by visitor.

Use the project's **Logs** tab to inspect `openai_call` events. Successful calls record model, input/output token counts and elapsed milliseconds; failures record a generic failure event. The application does not log prompts, profiles or the API key. Vercel's own request logs may contain request metadata. This config does not create automated alert notifications. Check the operator's OpenAI usage dashboard for authoritative API account usage.

To pause AI calls, set `EIR_DEMO_DISABLED=1` in Vercel production environment variables and redeploy; existing deployments do not receive changed environment variables automatically. To withdraw recipient access, use Share to change access back to **Only people with access**. API credentials and CLI automation bypass credentials are separate secrets and must not be put in a recipient URL.

## Maintenance and recovery

- **Dependencies.** Review the Python pins in `apps/goat/requirements*.txt`, the frontend manifest and npm lockfile, and the separate hosted Python dependency ranges. Update matching manifests together on a branch. Reinstall from a clean checkout, run the [local checks](LOCAL_RUN.md), build the hosted bundle and retest both persistence adapters. Hosted Python ranges may resolve to different versions over time. Record resolved versions for each deployment.
- **Prompts and models.** Review `eir/prompts/coach.txt` for common policy, `eir/prompts/goat-english.txt` for the local GOAT system prompt, `eir/personas.py` for tone and `eir/coaching.py`, `eir/planning.py` and `eir/labs.py` for task instructions. For model changes inspect `eir/openai_client.py` for reasoning parameters, output limits and schema handling. Restart local services or redeploy after changes. Compare the same fictional examples across profiles, interview coaching, plan generation and follow-up. Check saved facts and counts independently of wording.
- **Failures.** For 403 check deployment access and the exact deployment hostname. For 413 reduce the submitted payload. For 429 check concurrent requests, the pause setting, daily limits and provider quota. For 503 inspect storage connectivity, TLS and API availability. Reload before retrying a write or a billable call. Retain sanitized timestamps and request outcomes only.
- **Backups.** Before changing the schema or runtime, record the working deployment and take a provider-managed database snapshot or encrypted export. Confirm the owner's retention and restore options. Test recovery against a separate protected database by comparing venture, session, interview and workspace history. Local backup instructions are in [Local run](LOCAL_RUN.md).
- **Rollback.** Restrict writers, retain the current database and restore the previous known-good protected deployment only after confirming schema and configuration compatibility. If necessary redeploy its source with current credentials. A code rollback does not restore records. For data loss, restore a separate database, reconcile newer changes with the owner, then update the production connection and redeploy. Recheck protection and repeat the smoke tests before reopening access. Recovery drills remain an operator responsibility.
- **Historical reference.** See the [November 5 release record](../deliverables/2026-11-05/Week8/Deployment-Record.md) and the [November 16 readiness report](../deliverables/2026-11-16/Friday-Readiness.md). Their model lists and previous deployment checks apply only to those releases.
