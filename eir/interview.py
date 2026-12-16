"""The December 7 EIR interview guide and its founder-reported answers."""

from typing import Literal

from pydantic import Field, model_validator

from eir.models import StrictModel

# Stable question keys are persisted. Order defines the suggested interview path.
GUIDE = {
    "founder": (
        "Founder background",
        {
            "background": "What is your role, relevant experience and connection to this problem?",
        },
    ),
    "idea": (
        "Venture idea",
        {
            "concept": "What do you want to build, for whom, and what should change for them?",
        },
    ),
    "segment": (
        "Target customer",
        {
            "customer": "Who is the first customer? Distinguish the user, buyer and decision maker.",
            "boundaries": "Which traits or behaviors define this group? Who falls outside it?",
        },
    ),
    "needs": (
        "Customer needs",
        {
            "problems": "What happened the last time a customer faced this problem? What did it cost them?",
            "priorities": "Rank the needs by urgency. What makes the first one matter most?",
        },
    ),
    "discovery": (
        "Market validation",
        {
            "extent": "How many people in the target group have you reached? What remains uncertain?",
            "method": "How did you recruit and study them? What did you learn about their needs, including contrary findings?",
        },
    ),
    "solution": (
        "Solution design",
        {
            "fit": "How does each part of your solution address a priority need?",
            "design_gaps": "What is already specified and which design decisions still need testing?",
        },
    ),
    "status": (
        "Product maturity",
        {
            "features": "What works today? Describe a task someone can actually complete.",
            "reliability": "How stable is it? Where does it fail and how often?",
            "usability": "How easy is it to use without help? Where do people get stuck?",
            "depth": "Which single need does the product address in depth? What is still missing?",
            "breadth": "Which other needs are partly covered or untouched?",
        },
    ),
    "testing": (
        "Solution validation",
        {
            "paper": "What have you tested with sketches or a concept on paper? What did you learn?",
            "ranking": "How did customers rank features or make trade-offs?",
            "alternatives": "Which ways of implementing a feature did you compare? Which worked better and why?",
            "usage": "Who tried the working product? What did you observe them doing, and where did they fail?",
        },
    ),
    "competition": (
        "Competitive position",
        {
            "rivals": "Which competitors, workarounds or do-nothing options do customers use today?",
            "map": "On a perceptual map, which two dimensions matter to buyers? Place your offer and the alternatives on both.",
            "difference": "Why would a customer switch? What evidence suggests the difference is large enough?",
        },
    ),
    "defense": (
        "Defending the advantage",
        {
            "ip": "What intellectual property or other hard-to-copy assets do you control?",
            "speed": "How fast could rivals respond? What share could you reach before then, and how?",
        },
    ),
    "roadmap": (
        "Product roadmap",
        {
            "milestones": "What will you release now, next and later? Give dates and the evidence needed to move ahead.",
        },
    ),
    "delivery": (
        "Launch operations",
        {
            "build": "Who will design and develop the product? What people, resources or dependencies are missing?",
            "production": "How will you manufacture or deliver at scale? What limits capacity?",
            "support": "Who will onboard and support customers after launch?",
            "partners": "Which partners have you considered and what could each provide?",
            "required": "Which partners are essential? What can you do in-house if a partner falls through?",
        },
    ),
    "channels": (
        "Go to market",
        {
            "channel_rank": "Rank your acquisition channels. Which one will you try first and why?",
            "relationship": "How will you sell to, serve and retain customers? What will be self-service?",
            "efficiency": "Which acquisition method looks most efficient? Compare cost and conversions across channels.",
            "funnel": "Walk through your sales funnel from first contact to payment. Where do prospects drop out?",
        },
    ),
    "economics": (
        "Business model",
        {
            "pricing": "Who pays, how much, in what currency and how often? How was pricing tested?",
            "cac": "What is customer acquisition cost (CAC)? Divide acquisition spend by new paying customers in the same period.",
            "churn": "What share of starting customers left during the period? Specify the churn period and cohort.",
            "clv": "What is customer lifetime value (CLV)? State the margin, retention and time assumptions.",
            "ratio": "What is CLV/CAC for comparable customers? Explain whether it covers your risks and payback needs.",
            "cogs": "What direct costs make up cost of goods sold (COGS)? Give the volume and period.",
            "margin": "What gross margin do you forecast? Compare revenue and COGS for the same period.",
            "legal": "What legal fees will you incur, once and on an ongoing basis?",
            "accounting": "What accounting and bookkeeping costs do you expect?",
            "development": "What will development and maintenance cost? Separate one-time and recurring costs.",
            "compensation": "What fees, commissions or revenue share will partners receive?",
        },
    ),
    "finance": (
        "Financial plan",
        {
            "pnl": "Summarize a basic profit and loss statement (P&L) for one period. Include revenue, direct costs, operating expenses and profit or loss.",
            "cash": "How much cash do you need, when, and how long will current funds last?",
            "funding": "How will you fund the gap? Give sources, timing, milestones and a fallback.",
        },
    ),
}
QUESTIONS = {
    key: text for _, prompts in GUIDE.values() for key, text in prompts.items()
}


class Answer(StrictModel):
    status: Literal["reported", "estimate", "unknown", "excluded"]
    text: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def require_detail(self):
        if self.status != "unknown" and not self.text:
            raise ValueError(
                "Add an answer or explain why this question does not apply."
            )
        return self


class InterviewEdit(StrictModel):
    expected_revision: int = Field(strict=True, ge=0)
    topic: str
    changes: dict[str, Answer | None] = Field(min_length=1, max_length=11)

    @model_validator(mode="after")
    def check_keys(self):
        if (
            self.topic not in GUIDE
            or not self.changes.keys() <= GUIDE[self.topic][1].keys()
        ):
            raise ValueError("Choose questions from one valid interview topic.")
        return self


def overview(answers):
    """Keep unanswered questions distinct from explicit gaps and estimates."""
    missing = [key for key in QUESTIONS if key not in answers]
    unknown = [
        key for key in QUESTIONS if key in answers and answers[key].status == "unknown"
    ]
    estimates = [
        key for key in QUESTIONS if key in answers and answers[key].status == "estimate"
    ]
    excluded = sum(a.status == "excluded" for a in answers.values())
    if unknown:
        followup = "What would help you answer this? " + QUESTIONS[unknown[0]]
    elif estimates:
        followup = (
            "How could you check the assumptions behind this estimate? "
            + QUESTIONS[estimates[0]]
        )
    elif missing:
        followup = QUESTIONS[missing[0]]
    else:
        followup = "Which reported claim has the weakest evidence?"
    return {
        "counts": f"{len(answers)}/{len(QUESTIONS)} recorded, {len(missing)} unanswered, {len(unknown)} unknown, {len(estimates)} estimated, {excluded} excluded",
        "next": followup,
    }


def interview_context(answers):
    if not answers:
        return {}
    key = next(reversed(answers))
    answer = answers[key]
    return {
        "interview": {
            **overview(answers),
            "last_field": key,
            "status": answer.status,
            "excerpt": answer.text[:120],
            "partial": True,
        }
    }


def transcript(answers, venture_name, revision):
    review = overview(answers)
    lines = [
        "Virtual EIR | Founder interview",
        f"Venture: {venture_name}",
        f"Workspace revision: {revision}",
        review["counts"],
        "Founder reports and assumptions only. Coverage does not establish demand.",
        "",
        "Suggested follow-up",
        review["next"],
    ]
    for title, prompts in GUIDE.values():
        lines += ["", title.upper()]
        for key, question in prompts.items():
            item = answers.get(key)
            lines += [
                question,
                f"[{item.status}] {item.text}" if item else "[unanswered]",
            ]
    return "\n".join(lines)
