"""Thin venture-scoped workspace HTTP routes."""

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import JSONResponse

from eir.coaching import ModelClient
from eir.feature_models import (
    DraftEdit,
    DraftRequest,
    GoalUpdate,
    PlanDecision,
    TaskUpdate,
    Workspace,
    EvidenceInput,
    ReviewInput,
    CheckInInput,
)
from eir.feature_store import FeatureStore
from eir.planning import Planner, WorkspaceInvalid, event
from eir.interview import GUIDE, InterviewEdit, transcript
from eir.store import Store
from eir.reviews import Reviews
from eir.labs import LearningLab
from eir.lab_models import (
    ArtifactRequest,
    ArtifactGenerate,
    ArtifactConfirm,
    BriefRequest,
)


def install_workspace_routes(app: FastAPI, store: Store, goat: ModelClient) -> None:
    features = FeatureStore(store)
    planner = Planner(features, goat)
    reviews = Reviews(features)
    lab = LearningLab(features, goat)
    app.state.feature_store = features
    router = APIRouter(prefix="/api/ventures/{venture_id}/workspace")

    @app.exception_handler(WorkspaceInvalid)
    async def invalid(_: Request, exc: WorkspaceInvalid) -> JSONResponse:
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)

    @router.get("")
    def read(venture_id: str) -> Workspace:
        return features.get(venture_id)

    @app.get("/api/interview-guide")
    def guide() -> dict:
        return {
            key: {"title": title, "questions": prompts}
            for key, (title, prompts) in GUIDE.items()
        }

    @router.put("/interview")
    def interview(venture_id: str, request: InterviewEdit) -> Workspace:
        def change(workspace):
            answers = workspace.interview
            changed = []
            for key, answer in request.changes.items():
                if answers.get(key) == answer:
                    continue
                changed.append(key)
                answers.pop(key, None)
                if answer is not None:
                    answers[key] = answer
            if changed:
                return event(
                    "interview_updated",
                    detail={"topic": request.topic, "fields": changed},
                )
            return None

        return features.mutate(venture_id, request.expected_revision, change)

    @router.get("/interview/report")
    def interview_report(venture_id: str, revision: int) -> dict:
        saved = features.require_revision(venture_id, revision)
        return {
            "revision": saved.revision,
            "text": transcript(
                saved.interview, store.get(venture_id).profile.name, revision
            ),
        }

    @router.post("/draft")
    async def draft(venture_id: str, request: DraftRequest) -> Workspace:
        return await planner.draft(venture_id, request)

    @router.put("/draft")
    def edit(venture_id: str, request: DraftEdit) -> Workspace:
        return planner.edit(venture_id, request)

    @router.post("/approve")
    def approve(venture_id: str, request: PlanDecision) -> Workspace:
        return planner.approve(venture_id, request)

    @router.post("/reject")
    def reject(venture_id: str, request: PlanDecision) -> Workspace:
        return planner.reject(venture_id, request)

    @router.post("/tasks/{task_id}")
    def task(venture_id: str, task_id: str, request: TaskUpdate) -> Workspace:
        return planner.update_task(venture_id, task_id, request)

    @router.post("/goal")
    def goal(venture_id: str, request: GoalUpdate) -> Workspace:
        return planner.update_goal(venture_id, request)

    @router.post("/evidence")
    def evidence(venture_id: str, request: EvidenceInput) -> Workspace:
        return reviews.add_evidence(venture_id, request)

    @router.post("/reviews")
    def review(venture_id: str, request: ReviewInput) -> Workspace:
        return reviews.review(venture_id, request)

    @router.post("/checkins")
    def checkin(venture_id: str, request: CheckInInput) -> Workspace:
        return reviews.checkin(venture_id, request)

    @router.post("/artifacts")
    def artifact(venture_id: str, request: ArtifactRequest) -> Workspace:
        return lab.save(venture_id, request)

    @router.post("/artifacts/generate")
    async def generate_artifact(
        venture_id: str, request: ArtifactGenerate
    ) -> Workspace:
        return await lab.generate(venture_id, request)

    @router.post("/artifacts/confirm")
    def confirm_artifact(venture_id: str, request: ArtifactConfirm) -> Workspace:
        return lab.confirm(venture_id, request)

    @router.post("/brief/preview")
    def brief(venture_id: str, request: BriefRequest) -> dict:
        return lab.brief(venture_id, request.expected_revision, request.questions)

    app.include_router(router)
