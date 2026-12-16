# Virtual EIR | Ain Center

Virtual EIR helps early-stage founders prepare for an Entrepreneur in Residence meeting and continue the work afterward. It keeps the approved plan, reported progress and supporting observations separate. A mentor can see what changed and what still needs investigation.

**December 15, 2026 · Team 3 · University of Rochester, Simon Business School**

Start with the [project handoff](docs/PROJECT_HANDOFF.md) or the [founder walkthrough](docs/USER_GUIDE.md). This educational prototype is for supervised evaluation with fictional information only. The [shared classroom demo](https://virtual-eir-demo.vercel.app) requires authorized access and may run an earlier revision. Use the source release for the complete workflow.

## What you can do

- Answer 48 prompts across 15 founder interview topics. Mark estimates, unknowns and exclusions, resume later and download the interview report.
- Ask for coaching in a preferred style. Confirm changes to the venture profile and review proposed plans before approval.
- Record completed work, blockers and evidence. Compare experiments, check in weekly, rehearse a pitch and prepare a Mentor Brief.

For example, two completed interviews out of five leave three to conduct. The count alone says nothing about demand. Check the observations before revising the plan.

## Run on Windows

Install Git, Python 3.14 with the Windows launcher, Node.js 24 with npm and Ollama with a compatible model. Start Ollama first. The local path uses SQLite and needs no paid API key. For a machine without Ollama, use the [OpenAI setup](docs/OPENAI_DEMO.md) instead. It uses an operator-owned API account and a private copy of [.env.example](.env.example).

~~~powershell
git clone https://github.com/mingzhi0119/Virtual-EIR-Capstone.git
Set-Location Virtual-EIR-Capstone
ollama list
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Install
~~~

Open [Virtual EIR](http://127.0.0.1:62607), create a fictional venture and send a question. On later starts omit `-Install`. For model requirements, stop commands and database recovery, see [local operations](docs/LOCAL_RUN.md). Keep both local servers on loopback. Local mode assumes one trusted operator.

## Verify and deploy

From the installed checkout run these checks. The browser scenario needs the Playwright Chromium headless shell. It uses a temporary database and a scripted model.

~~~powershell
apps/goat/.venv/Scripts/python.exe -m ruff check eir tests
apps/goat/.venv/Scripts/python.exe -m pytest tests -q -rs
node scripts/verify-interview-ui.mjs
node scripts/build-eir-vercel.mjs
~~~

The last command prepares the hosted application locally. To publish, follow the [Vercel and PostgreSQL runbook](docs/VERCEL_DEMO.md) to configure protected access, production secrets, a dedicated database and rollback. Visitors to the shared demo can edit the same records. The application has no individual founder accounts or official Foundry scoring. AI recommendations require human review.

## Repository and documentation

| Location | Responsibility |
| --- | --- |
| [eir](eir/) | Python/FastAPI, coaching prompts, storage, planning and browser UI |
| [apps/goat](apps/goat/) | Pre-existing GOAT AI platform, Ollama bridge and shared React appearance assets |
| [hosting](hosting/) | FastAPI cloud entry point and deployment settings |
| [scripts](scripts/) and [tests](tests/) | Launchers, production builds and regression checks |
| [Documentation](docs/README.md) | [Architecture](docs/ARCHITECTURE.md), [feedback coverage](docs/EIR_INTERVIEW.md), [test report](docs/TEST_REPORT.md) and [limitations](docs/KNOWN_LIMITATIONS.md) |
| [deliverables](deliverables/) and [showcase](showcase/) | Dated evidence and an older read-only recording |
| `var/` | Ignored local data, logs and generated artifacts |

Contribute through a fork and a reviewed pull request to [main](https://github.com/mingzhi0119/Virtual-EIR-Capstone). See [contribution instructions](CONTRIBUTING.md).


## License

Original material made available by Mingzhi Hu here is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md), subject to [scope and third-party exceptions](docs/IP_AND_REUSE.md). This is **source-available, not OSI open source**. Permitted purposes include noncommercial use and organizational uses expressly allowed by the license; uses outside those permissions require separate authorization.

For commercial licensing, contact [Mingzhi Hu](https://github.com/mingzhi0119). This publication does not change the separate GOAT AI upstream repository's license, assign its ownership to the Capstone, or override applicable institutional agreements. Model weights, dependencies, third-party assets and trademarks keep their own terms.
