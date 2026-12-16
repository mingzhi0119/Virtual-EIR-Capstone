# Virtual EIR | Project handoff

**Ain Center for Entrepreneurship · December 15, 2026 · Simon Business School**

Team 3 · Dachen Qu, Precious Makumwaza, Julian Moyo and Mingzhi Hu

## What Ain receives

A founder often has to reconstruct the last conversation before a mentor can help. Virtual EIR retains the approved plan, completed activities, evidence and open questions across sessions. A founder can bring a short brief to an EIR and resume work afterward. The prototype supports supervised practice with fictional ventures. A human mentor remains responsible for evaluating the reasoning.

The [public repository](https://github.com/mingzhi0119/Virtual-EIR-Capstone) contains the application, vendored GOAT platform, build scripts, tests and English guides. No invitation is needed to read or clone it. The [v1.0.1-capstone-final release](https://github.com/mingzhi0119/Virtual-EIR-Capstone/releases/tag/v1.0.1-capstone-final) identifies this delivery. The accompanying Blackboard handoff PDF pins the exact Git commit for this delivery. In a Git checkout, run `git rev-parse HEAD` and compare the result with the PDF before testing. The [shared classroom demo](https://virtual-eir-demo.vercel.app) is an optional, separately administered service. After the December 15 application deployment, the interview opened and the full report loaded in a read-only check. Use the pinned source to reproduce the delivery.

## Release notes and acceptance

Version 1.0.1 aligns two date-sensitive review tests with the UTC calendar used by the service. It leaves the application behavior unchanged. The submission includes the presentation and source archive separately. Reproduction uses fictional cases and requires no external research dataset.

The December version adds the guided founder interview, topic-level saves, follow-up coaching and a separate interview report. It also includes the browser and Python interview modules in the hosted build, checks the manifest and pins the tested Starlette version for local tests.

| Need | Delivered behavior | How to verify |
| --- | --- | --- |
| Prepare for a first meeting | 15 topics and 48 questions from the December 7 notes distinguish reports, estimates, unknowns and exclusions. | [Coverage](EIR_INTERVIEW.md) and [interview tests](../tests/test_interview.py). Save a cost estimate, reload and preview the report. |
| Continue a conversation | Venture-specific profiles, sessions and editable plans retain confirmed progress. | [Founder guide](USER_GUIDE.md) and [workspace tests](../tests/test_workspace.py). Record two of five interviews and check that three remain. |
| Bring evidence to a mentor | Experiments, observations, weekly check-ins, decision and pitch exercises feed a reviewable brief. | [Feedback and presentation mapping](KNOWN_LIMITATIONS.md). Compare the brief with the saved observations before sharing. |
| Maintain a working copy | Local SQLite starts automatically. A separate hosted configuration uses PostgreSQL. | [Architecture](ARCHITECTURE.md) and [operator runbook](VERCEL_DEMO.md). Build the bundle, confirm its manifest and test recovery on a copy. |

The local EIR suite passed 199 tests with one optional PostgreSQL check skipped. The browser interview used a scripted coach. See the [test report](TEST_REPORT.md) for dependencies, builds, additional suites and exceptions. Automated checks do not establish coaching quality. In a prior case a model kept the correct counts but suggested more work than the founder could undertake.

## Taking ownership

1. Assign a technical owner to retain the source revision and review [license and reuse terms](IP_AND_REUSE.md). GOAT predates this project. The delivery includes no transfer of existing cloud accounts or model rights.
2. Choose [local Ollama](LOCAL_RUN.md) for local inference or [OpenAI](OPENAI_DEMO.md) for an operator-funded API connection. Obtain your own credentials. No database, developer keys or model weights accompany the source.
3. Ask a mentor to run the [fictional dinner case](USER_GUIDE.md#try-the-dinner-case-from-the-final-presentation). Compare the report, activity counts and next question with the evidence. Record disagreements before changing the prompts.
4. Before any real pilot, establish individual access, record isolation, consent, retention rules, provider review and backup ownership. The shared demo has no individual records boundary. No automatic Blackboard transfer, appointment booking or official Foundry decision is included.

[Documentation index](README.md) · [Project entry point](../README.md)

## AI assistance

OpenAI. (2026, December 15). [ChatGPT (Codex)](https://chatgpt.com/). AI assisted with code review, fixes, testing, documentation and release preparation.
