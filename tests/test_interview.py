"""Exercise the customer interview through the same API as the browser."""

from fastapi.testclient import TestClient
import pytest

from eir.app import create_app
from eir.feature_store import FeatureStore
from eir.store import Store
from test_workspace import env as env, approved


def put(client, base, topic, changes, revision):
    return client.put(
        base + "/interview",
        json={
            "topic": topic,
            "expected_revision": revision,
            "changes": changes,
        },
    )


def test_all_topics_and_restart(env):
    client, store, _, venture, base = env
    guide = client.get("/api/interview-guide").json()
    assert (
        list(guide)
        == "founder idea segment needs discovery solution status testing competition defense roadmap delivery channels economics finance".split()
    )
    assert len({k for item in guide.values() for k in item["questions"]}) == 48
    assert set(guide["economics"]["questions"]) == set(
        "pricing cac churn clv ratio cogs margin legal accounting development compensation".split()
    )
    rev = 0
    for topic, item in guide.items():
        values = {key: {"status": "unknown"} for key in item["questions"]}
        response = put(client, base, topic, values, rev)
        assert response.status_code == 200, response.text
        rev = response.json()["revision"]
    saved = response.json()
    assert saved["goal"] is None and saved["evidence"] == [] and saved["plans"] == []
    excluded = {"status": "excluded", "text": "Our service has no physical production."}
    exempt = put(client, base, "delivery", {"production": excluded}, rev).json()
    exempt_report = client.get(
        base + "/interview/report", params={"revision": exempt["revision"]}
    ).json()["text"]
    assert "1 excluded" in exempt_report and "[excluded] Our service" in exempt_report
    saved = put(
        client,
        base,
        "delivery",
        {"production": {"status": "unknown"}},
        exempt["revision"],
    ).json()
    rev = saved["revision"]
    restarted = TestClient(create_app(store=Store(store.path)))
    assert restarted.get(base).json() == saved
    report = restarted.get(base + "/interview/report", params={"revision": rev}).json()[
        "text"
    ]
    assert "48/48 recorded, 0 unanswered, 48 unknown" in report
    assert report.count("[unknown]") == 48
    for item in guide.values():
        assert all(prompt in report for prompt in item["questions"].values())
    other = client.post(
        "/api/ventures", json={"name": "Second fictional founder"}
    ).json()
    assert not client.get(f"/api/ventures/{other['venture_id']}/workspace").json()[
        "interview"
    ]
    assert (
        "48 unknown"
        in FeatureStore(store).workspace_context(venture["venture_id"])["interview"][
            "counts"
        ]
    )


@pytest.mark.parametrize(
    "topic,changes",
    [
        ("invalid", {"cac": {"status": "unknown"}}),
        ("founder", {"cac": {"status": "unknown"}}),
        ("economics", {"cac": {"status": "excluded", "text": "   "}}),
        ("economics", {"cac": {"status": "estimate"}}),
        ("economics", {"cac": {"status": "verified", "text": "4"}}),
        ("economics", {"cac": {"status": "reported", "text": "x" * 1001}}),
    ],
)
def test_atomic_rejection(env, topic, changes):
    client, _, _, _, base = env
    assert put(client, base, topic, changes, 0).status_code == 422
    assert client.get(base).json()["revision"] == 0


def test_followup_correction_and_handoff(env):
    client, store, _, venture, base = env
    w = approved(client, base)
    estimate = {
        "status": "estimate",
        "text": "USD 24 acquisition cost based on 3 paying customers",
    }
    w2 = put(
        client,
        base,
        "economics",
        {"cac": estimate, "churn": {"status": "unknown"}},
        w["revision"],
    ).json()
    assert w2["plans"] == w["plans"]
    assert (
        put(client, base, "economics", {"cac": None}, w["revision"]).status_code == 409
    )
    assert (
        client.get(
            base + "/interview/report", params={"revision": w["revision"]}
        ).status_code
        == 409
    )
    assert (
        "churn"
        in FeatureStore(store).workspace_context(venture["venture_id"])["interview"][
            "next"
        ]
    )
    w3 = put(client, base, "economics", {"churn": None}, w2["revision"]).json()
    ctx = FeatureStore(store).workspace_context(venture["venture_id"])["interview"]
    assert "estimate" in ctx["next"] and "acquisition" in ctx["next"]
    assert ctx["excerpt"] == estimate["text"]
    assert w3["evidence"] == w["evidence"]
    assert (
        put(client, base, "economics", {"cac": estimate}, w3["revision"]).json() == w3
    )
    brief = client.post(
        base + "/brief/preview",
        json={
            "reviewed": True,
            "questions": ["Which claim needs testing?"],
            "expected_revision": w3["revision"],
        },
    )
    assert "1 estimated" in brief.json()["text"]
    assert (
        put(client, base, "economics", {"cac": None}, w3["revision"]).json()[
            "interview"
        ]
        == {}
    )
