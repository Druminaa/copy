from fastapi import APIRouter, Depends
from app.database import get_db
from app.middleware.auth_middleware import require_admin
from app.models.interview import AIGenerateRequest, AIEvaluateRequest
from app.services.ai_service import generate_questions, evaluate_answer

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/generate-questions")
async def ai_generate_questions(payload: AIGenerateRequest, admin=Depends(require_admin), db=Depends(get_db)):
    questions = await generate_questions(
        job_role=payload.job_role,
        difficulty=payload.difficulty,
        skills=payload.skills,
        count=payload.count,
    )
    return {"questions": questions, "count": len(questions)}


@router.post("/evaluate-answer")
async def ai_evaluate_answer(payload: AIEvaluateRequest, db=Depends(get_db)):
    result = await evaluate_answer(
        question=payload.question,
        answer=payload.answer,
        job_role=payload.job_role,
    )
    return result
