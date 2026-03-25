from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from app.database import get_db
from app.middleware.auth_middleware import require_candidate
from app.models.interview import AnswerSubmit, FlagEvent
from app.services.ai_service import evaluate_answer, generate_final_report
from app.services.email_service import send_interview_complete_notification
from app.config import settings
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/candidate", tags=["Candidate"])


def obj_id(s): return ObjectId(s)


@router.get("/interview")
async def get_my_interview(candidate=Depends(require_candidate), db=Depends(get_db)):
    interview_id = candidate.get("interview_id")
    if not interview_id:
        raise HTTPException(status_code=404, detail="No interview assigned")

    interview = await db.interviews.find_one({"_id": interview_id})
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    session = await db.sessions.find_one({
        "candidate_id": obj_id(candidate["id"]),
        "interview_id": interview_id,
    })

    interview["id"] = str(interview["_id"])
    del interview["_id"]
    interview["session_status"] = session["status"] if session else "pending"
    interview["session_id"] = str(session["_id"]) if session else None
    return interview


@router.post("/session/start")
async def start_session(candidate=Depends(require_candidate), db=Depends(get_db)):
    interview_id = candidate.get("interview_id")
    if not interview_id:
        raise HTTPException(status_code=404, detail="No interview assigned")

    session = await db.sessions.find_one({
        "candidate_id": obj_id(candidate["id"]),
        "interview_id": interview_id,
    })
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session["status"] == "completed":
        raise HTTPException(status_code=400, detail="Interview already completed")

    await db.sessions.update_one(
        {"_id": session["_id"]},
        {"$set": {"status": "in_progress", "started_at": datetime.utcnow()}}
    )
    return {"session_id": str(session["_id"]), "status": "in_progress"}


@router.post("/session/answer")
async def submit_answer(
    payload: AnswerSubmit,
    background_tasks: BackgroundTasks,
    candidate=Depends(require_candidate),
    db=Depends(get_db)
):
    interview_id = candidate.get("interview_id")
    session = await db.sessions.find_one({
        "candidate_id": obj_id(candidate["id"]),
        "interview_id": interview_id,
        "status": "in_progress",
    })
    if not session:
        raise HTTPException(status_code=400, detail="No active session found")

    # Get question text for AI evaluation
    interview = await db.interviews.find_one({"_id": interview_id})
    question_text = ""
    if interview:
        for q in interview.get("questions", []):
            if q["question_id"] == payload.question_id:
                question_text = q["text"]
                break

    # AI evaluation (run in background for speed, store placeholder immediately)
    eval_result = await evaluate_answer(question_text, payload.answer_text, candidate.get("job_role", "professional"))

    answer_record = {
        "question_id": payload.question_id,
        "answer_text": payload.answer_text,
        "time_taken_seconds": payload.time_taken_seconds,
        "score": eval_result.get("score", 0),
        "ai_feedback": eval_result.get("feedback", ""),
        "category_scores": {
            "relevance": eval_result.get("relevance", 0),
            "technical_accuracy": eval_result.get("technical_accuracy", 0),
            "communication": eval_result.get("communication", 0),
            "confidence": eval_result.get("confidence", 0),
        }
    }

    await db.sessions.update_one(
        {"_id": session["_id"]},
        {"$push": {"answers": answer_record}}
    )
    return {"message": "Answer submitted", "evaluation": eval_result}


@router.post("/session/complete")
async def complete_session(
    background_tasks: BackgroundTasks,
    candidate=Depends(require_candidate),
    db=Depends(get_db)
):
    interview_id = candidate.get("interview_id")
    session = await db.sessions.find_one({
        "candidate_id": obj_id(candidate["id"]),
        "interview_id": interview_id,
    })
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session["status"] == "completed":
        report = await db.reports.find_one({"session_id": str(session["_id"])})
        if report:
            report["id"] = str(report["_id"])
            del report["_id"]
            return report

    answers = session.get("answers", [])
    scores = [a.get("score", 0) for a in answers if a.get("score") is not None]
    overall_score = round(sum(scores) / len(scores), 1) if scores else 0.0

    # Category averages
    def avg_cat(key):
        vals = [a.get("category_scores", {}).get(key, 0) for a in answers]
        return round(sum(vals) / len(vals), 1) if vals else 0.0

    # Time taken
    started = session.get("started_at") or datetime.utcnow()
    time_taken = (datetime.utcnow() - started).total_seconds() / 60

    # Determine final status
    flags = session.get("cheating_flags", [])
    new_status = "flagged" if session.get("tab_switches", 0) >= 3 or len(flags) >= 3 else "completed"

    await db.sessions.update_one(
        {"_id": session["_id"]},
        {"$set": {"status": new_status, "completed_at": datetime.utcnow(), "overall_score": overall_score}}
    )

    # Build answers summary for AI
    interview = await db.interviews.find_one({"_id": interview_id})
    answers_summary = []
    for a in answers:
        q_text = next((q["text"] for q in (interview or {}).get("questions", []) if q["question_id"] == a["question_id"]), a["question_id"])
        answers_summary.append({"question": q_text, "answer_text": a["answer_text"], "score": a.get("score", 0)})

    ai_report = await generate_final_report(candidate.get("job_role", "professional"), answers_summary, overall_score)

    report_doc = {
        "session_id": str(session["_id"]),
        "candidate_id": str(session["candidate_id"]),
        "interview_id": str(interview_id),
        "candidate_name": candidate["full_name"],
        "job_role": candidate.get("job_role", "N/A"),
        "overall_score": overall_score,
        "strengths": ai_report.get("strengths", []),
        "weaknesses": ai_report.get("weaknesses", []),
        "category_scores": {
            "relevance": avg_cat("relevance"),
            "technical_accuracy": avg_cat("technical_accuracy"),
            "communication": avg_cat("communication"),
            "confidence": avg_cat("confidence"),
        },
        "ai_summary": ai_report.get("ai_summary", ""),
        "answers_count": len(answers),
        "time_taken_minutes": round(time_taken, 1),
        "cheating_flags": flags,
        "tab_switches": session.get("tab_switches", 0),
        "generated_at": datetime.utcnow(),
    }

    existing_report = await db.reports.find_one({"session_id": str(session["_id"])})
    if existing_report:
        await db.reports.update_one({"session_id": str(session["_id"])}, {"$set": report_doc})
    else:
        await db.reports.insert_one(report_doc)

    background_tasks.add_task(
        send_interview_complete_notification,
        settings.ADMIN_EMAIL,
        candidate["full_name"],
        overall_score,
        candidate.get("job_role", "N/A"),
    )

    return {**report_doc, "status": new_status}


@router.post("/session/flag")
async def flag_event(payload: FlagEvent, candidate=Depends(require_candidate), db=Depends(get_db)):
    interview_id = candidate.get("interview_id")
    session = await db.sessions.find_one({
        "candidate_id": obj_id(candidate["id"]),
        "interview_id": interview_id,
        "status": "in_progress",
    })
    if not session:
        return {"message": "No active session"}

    update = {"$addToSet": {"cheating_flags": payload.event_type}}
    if payload.event_type == "tab_switch":
        update["$inc"] = {"tab_switches": 1}

    await db.sessions.update_one({"_id": session["_id"]}, update)

    current = await db.sessions.find_one({"_id": session["_id"]})
    tab_switches = current.get("tab_switches", 0)
    return {"tab_switches": tab_switches, "auto_submit": tab_switches >= 3}
