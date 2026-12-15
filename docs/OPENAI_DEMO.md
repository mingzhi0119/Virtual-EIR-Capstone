# Local OpenAI setup

Use this route without a local GPU or Ollama. For local inference without API charges, see [GOAT and Ollama](LOCAL_RUN.md). The [hosted installation](VERCEL_DEMO.md) uses separate settings.

## Prepare a fresh checkout

Use Windows PowerShell, Git, Python 3.14 and Node.js 24 with npm. From the cloned repository root run these commands once. Skip the first four commands if the local launcher already installed the dependencies.

```powershell
py -3.14 -m venv apps/goat/.venv
apps/goat/.venv/Scripts/python.exe -m pip install -r apps/goat/requirements-ci.txt
npm.cmd ci --prefix apps/goat/frontend
node scripts/build-eir-ui.mjs
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

## Configure an operator-owned key

1. Sign in to the [OpenAI API platform](https://platform.openai.com/api-keys). Select the intended project and confirm API billing, model access and a spending policy with its owner. On the project's API keys page choose **Create new secret key**. See [project management](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform).
2. Store the key privately. Edit the ignored root file `.env.local` in a local editor. Fill in `OPENAI_API_KEY`. Set `EIR_OPENAI_MODEL` to a Responses-compatible model available to your project and `EIR_OPENAI_MODELS` to a comma-separated list of approved IDs. Start with only the default. The example ID is illustrative. Each model must support the required response formats and be accessible. Local startup reads model details via GET and generation uses POST to the Responses API.
3. Use one unquoted value per line. The parser rejects duplicate or unknown names. The demo launcher selects this file explicitly and clears inherited API credentials. Keep keys out of frontend code, command arguments, prompts, screenshots and deliverables. Revoke an exposed credential, review usage and configure a replacement.
4. Use only fictional data. The app saves records locally in SQLite but sends selected context, conversation turns and generation inputs to OpenAI. API usage may incur charges.

## First use

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-role1-demo.ps1 -Provider openai -Scene empty
```

Open [Virtual EIR](http://127.0.0.1:62609), create a fictional venture and send a short question. Verify a reply, then generate a draft plan and review it before approval. A successful model lookup alone does not demonstrate generation. SQLite initializes automatically. See `var/role1-demo/takes/` for the isolated database and server logs.

**Use -Resume to continue with the same data.** Starting another empty scene creates a separate database and updates the latest take reference. Run each command when needed.

```powershell
# Stop the server while keeping the take
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-role1-demo.ps1 -Stop
# Restart the latest take, including after changing settings
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-role1-demo.ps1 -Resume
```

## Optional recording checkpoints

Prepared scenes are absent from a new checkout. For the historical recording procedure, start a **new empty** OpenAI scene and run `node scripts/prepare-role1-demo.mjs` from the root. This rehearsal makes paid requests and writes snapshots under `var/role1-demo/snapshots-openai/`. Preserve existing snapshots first. Only after successful preparation can you use `-Provider openai -Scene ready` in place of the empty scene. See the [original recording script](../deliverables/2026-10-22/Recording-Script.md).

## Failures and data handling

| Symptom | Action |
| --- | --- |
| HTTP 401 | Replace/check the private key, then restart |
| HTTP 403 or 404 | Check project permission and configured model |
| HTTP 429 | Check API billing, quota and rate limits before retrying |
| Network timeout or HTTP 5xx | Check connectivity/service availability; retain the take and retry deliberately |
| Invalid plan | No proposal is saved; inspect the request/model before retrying |
| Key changed but behavior unchanged | Restart the backend; refreshing the page does not reload its config |

Failures do not save partial chat turns or approve plans. There are no automatic paid retries or silent fallback to Ollama. Plan generation requests a strict JSON schema and still passes through the existing local validation and explicit approval rules. The API adapter does not follow redirects or accept an arbitrary remote base URL.

Requests use `store: false` and rebuild context from local records. This disables Responses application-state storage; it is not a claim of zero data retention across all OpenAI systems. See the official [Responses guide](https://developers.openai.com/api/docs/guides/migrate-to-responses) and [structured output guide](https://developers.openai.com/api/docs/guides/structured-outputs). Recorded validation and actual replies are in the [OpenAI integration report](../deliverables/2026-10-22/OpenAI-Integration.md).
