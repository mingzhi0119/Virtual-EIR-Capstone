# Virtual EIR scope and evidence

**Recommended use:** supervised evaluation with fictional ventures. The prototype supports preparation and follow-up between mentor meetings. A founder or mentor must judge the quality of the advice and decide what to do.

## What the team implemented and checked

The December 7 Virtual EIR pre-meeting notes supplied interview questions. The team grouped them into 15 topics with 48 individually tracked prompts. The answer types, progress counter and review workflow are implementation choices. The notes supplied no pass threshold. See the [topic-by-topic mapping and interview checks](EIR_INTERVIEW.md) and the [release test report](TEST_REPORT.md) for the distinction between earlier evidence and current checks.

| Feedback or demonstration | Implementation | Evidence and user instructions |
| --- | --- | --- |
| Dec 7, p. 1 — founder, idea, segment, priorities and discovery methods | First five topics in [the interview guide](../eir/interview.py) capture what the founder reports and what remains open. | [Interview tests](../tests/test_interview.py) exercise topic storage and reopening. See [first conversation](USER_GUIDE.md#prepare-for-the-first-conversation). |
| Dec 7, p. 1 — solution maturity, testing, competition, protection and roadmap | Six topics distinguish paper exercises, feature priorities, implementation choices and actual use. Estimates can become coaching questions. | [Browser scenario](../scripts/verify-interview-ui.mjs) checks the handoff of a selected answer. It does not evaluate every possible answer. See [interview instructions](USER_GUIDE.md#prepare-for-the-first-conversation). |
| Dec 7, pp. 1–2 — delivery partners, channels, business model and finances | Four topics include acquisition cost, churn, lifetime value, margins, operating costs, cash and funding. The [interview interface](../eir/web/interview.js) supports partial answers and a full report. | [Report and correction tests](../tests/test_interview.py) check saved responses. Figures are founder inputs. No automatic financial audit takes place. See [report download](USER_GUIDE.md#prepare-for-the-first-conversation). |
| Dec 11, slides 2–5 — continuity and a mentor handoff | [Planning](../eir/web/workspace.js), [observations](../eir/web/reviews.js) and [brief export](../eir/web/labs.js) separate task counts from findings. | [Workspace tests](../tests/test_workspace.py) and [earlier acceptance runs](../deliverables/2026-11-16/Friday-Readiness.md). Try the [dinner case](USER_GUIDE.md#try-the-dinner-case-from-the-final-presentation) and [brief](USER_GUIDE.md#share-a-meeting-brief). |
| Dec 11, slides 6–7 — proposed tests and commercial questions | [Learning tools](../eir/web/labs.js) support experiment planning and decision practice. | [Learning tests](../tests/test_labs.py) exercise the workflow. See [tool examples](USER_GUIDE.md#decide-what-to-do-next). The team did not operate a campus dinner service. |

## What still needs human evaluation

Slides 8–10 describe **November 16** evidence. Three fictional ventures completed workflows and 12 browser/API groups passed. In a separate [coaching-style review](../deliverables/2026-11-16/Persona-Review.md), four of four follow-ups preserved the counts. One still proposed five observations when the founder had capacity for three interviews. This changed the suggested method and workload without changing saved progress. Treat similar suggestions as a reason to check the approved plan before acting.

Coaching style, causal reasoning, readiness judgments and simulated pitch reactions need independent EIR review. Scripted model responses check application behavior. They cannot establish the quality of a live model, improved founder decisions or approval from Ain. A useful next evaluation would ask mentors to review the three fictional cases and record which follow-ups they would change and why.

## Operating limits and future work

| Priority | Current boundary | Implication |
| --- | --- | --- |
| P1 for real founder use | The local service assumes one trusted user. Visitors admitted to the classroom demo can share records. | Keep the local service private and use fictional data. Before a real pilot, establish individual access, record isolation, data retention and an approved provider policy. |
| P1 for hosted use | The protected demo and historical recording are separate from the local release. A recording cannot accept edits. | Use the local release for evaluation. Require deployment and persistence checks against the intended release before relying on a hosted copy. |
| P2 for coaching | Coverage, completed tasks and provisional readiness can coexist with weak evidence. | Ask what would disprove an assumption. Verify numeric recommendations against the saved plan and review all exports. |
| P3 for expansion | No automatic mentor delivery, scheduling, Blackboard integration, official Foundry decisions or funding approvals. | Keep sharing and decisions manual. Agree on an authorized rubric and access model before considering integrations. |
