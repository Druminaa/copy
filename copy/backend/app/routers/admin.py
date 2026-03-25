from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from app.database import get_db
from app.middleware.auth_middleware import require_admin
from app.models.user import UserCreate, UserResponse
from app.models.interview import InterviewCreate, InterviewResponse, AIGenerateRequest
from app.services.auth_service import hash_password, generate_temp_password
from app.services.email_service import send_candidate_credentials
from app.services.ai_service import generate_questions
from app.services.report_service import generate_report_pdf
from bson import ObjectId
from datetime import datetime
from fastapi.responses import Response
from typing import List

router = APIRouter(prefix="/admin", tags=["Admin"])


def obj_id(id_str: str):
    try:
        return ObjectId(id_str)
    except Exception:
        raise HTTPException(status_code=400, detail=f"Invalid ID: {id_str}")


# ── Dashboard ────────────────────────────────────────────────────────────────
@router.get("/dashboard")
async def get_dashboard(admin=Depends(require_admin), db=Depends(get_db)):
    total_candidates = await db.users.count_documents({"role": "candidate"})
    total_interviews = await db.interviews.count_documents({})
    completed = await db.sessions.count_documents({"status": "completed"})
    pending = await db.sessions.count_documents({"status": {"$in": ["pending", "in_progress"]}})
    flagged = await db.sessions.count_documents({"status": "flagged"})

    # Average score from reports
    pipeline = [{"$group": {"_id": None, "avg": {"$avg": "$overall_score"}}}]
    avg_cursor = db.reports.aggregate(pipeline)
    avg_result = await avg_cursor.to_list(1)
    avg_score = round(avg_result[0]["avg"], 2) if avg_result else 0

    # Score distribution for graph
    score_dist = []
    for threshold in [2, 4, 6, 8, 10]:
        count = await db.reports.count_documents({"overall_score": {"$lte": threshold, "$gt": threshold - 2}})
        score_dist.append({"range": f"{threshold-2}-{threshold}", "count": count})

    # Recent sessions
    cursor = db.sessions.find({"status": "completed"}).sort("completed_at", -1).limit(5)
    recent = []
    async for s in cursor:
        candidate = await db.users.find_one({"_id": s["candidate_id"]})
        recent.append({
            "session_id": str(s["_id"]),
            "candidate_name": candidate["full_name"] if candidate else "Unknown",
            "status": s["status"],
            "score": s.get("overall_score", 0),
            "completed_at": s.get("completed_at"),
        })

    return {
        "total_candidates": total_candidates,
        "total_interviews": total_interviews,
        "completed_sessions": completed,
        "pending_sessions": pending,
        "flagged_sessions": flagged,
        "average_score": avg_score,
        "score_distribution": score_dist,
        "recent_sessions": recent,
    }


# ── Candidate Management ─────────────────────────────────────────────────────
@router.post("/candidates", response_model=UserResponse)
async def add_candidate(
    payload: UserCreate,
    background_tasks: BackgroundTasks,
    admin=Depends(require_admin),
    db=Depends(get_db),
):
    existing = await db.users.find_one({"email": payload.email})
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    temp_password = generate_temp_password()
    user_doc = {
        "email": payload.email,
        "full_name": payload.full_name,
        "job_role": payload.job_role,
        "role": "candidate",
        "hashed_password": hash_password(temp_password),
        "is_active": True,
        "created_at": datetime.utcnow(),
        "interview_id": None,
    }
    result = await db.users.insert_one(user_doc)
    user_doc["id"] = str(result.inserted_id)

    # Send credentials email in background
    background_tasks.add_task(send_candidate_credentials, payload.email, payload.full_name, temp_password)

    return {**user_doc, "id": str(result.inserted_id), "created_at": user_doc["created_at"]}


@router.get("/candidates")
async def list_candidates(admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.users.find({"role": "candidate"}).sort("created_at", -1)
    candidates = []
    async for u in cursor:
        # Get session info
        session = await db.sessions.find_one({"candidate_id": u["_id"]})
        candidates.append({
            "id": str(u["_id"]),
            "email": u["email"],
            "full_name": u["full_name"],
            "job_role": u.get("job_role"),
            "is_active": u.get("is_active", True),
            "interview_id": str(u["interview_id"]) if u.get("interview_id") else None,
            "session_status": session["status"] if session else "not_started",
            "overall_score": session.get("overall_score") if session else None,
            "created_at": u["created_at"],
        })
    return candidates


@router.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: str, admin=Depends(require_admin), db=Depends(get_db)):
    result = await db.users.delete_one({"_id": obj_id(candidate_id), "role": "candidate"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return {"message": "Candidate deleted"}


@router.patch("/candidates/{candidate_id}/toggle")
async def toggle_candidate(candidate_id: str, admin=Depends(require_admin), db=Depends(get_db)):
    user = await db.users.find_one({"_id": obj_id(candidate_id)})
    if not user:
        raise HTTPException(status_code=404, detail="Candidate not found")
    await db.users.update_one({"_id": obj_id(candidate_id)}, {"$set": {"is_active": not user["is_active"]}})
    return {"is_active": not user["is_active"]}


# ── Interview Management ─────────────────────────────────────────────────────
@router.post("/interviews")
async def create_interview(payload: InterviewCreate, admin=Depends(require_admin), db=Depends(get_db)):
    doc = payload.model_dump()
    doc["created_by"] = admin["id"]
    doc["created_at"] = datetime.utcnow()
    doc["assigned_candidates"] = []
    result = await db.interviews.insert_one(doc)
    return {**doc, "id": str(result.inserted_id)}


@router.get("/interviews")
async def list_interviews(admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.interviews.find().sort("created_at", -1)
    interviews = []
    async for i in cursor:
        i["id"] = str(i["_id"])
        del i["_id"]
        interviews.append(i)
    return interviews


@router.put("/interviews/{interview_id}")
async def update_interview(interview_id: str, payload: InterviewCreate, admin=Depends(require_admin), db=Depends(get_db)):
    result = await db.interviews.update_one(
        {"_id": obj_id(interview_id)},
        {"$set": payload.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Interview not found")
    return {"message": "Updated"}


@router.delete("/interviews/{interview_id}")
async def delete_interview(interview_id: str, admin=Depends(require_admin), db=Depends(get_db)):
    result = await db.interviews.delete_one({"_id": obj_id(interview_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Interview not found")
    return {"message": "Deleted"}


@router.post("/interviews/{interview_id}/assign")
async def assign_interview(interview_id: str, body: dict, admin=Depends(require_admin), db=Depends(get_db)):
    candidate_ids = body.get("candidate_ids", [])
    for cid in candidate_ids:
        await db.users.update_one({"_id": obj_id(cid)}, {"$set": {"interview_id": obj_id(interview_id)}})
        # Create pending session if not exists
        existing = await db.sessions.find_one({"candidate_id": obj_id(cid), "interview_id": obj_id(interview_id)})
        if not existing:
            await db.sessions.insert_one({
                "candidate_id": obj_id(cid),
                "interview_id": obj_id(interview_id),
                "status": "pending",
                "started_at": None,
                "completed_at": None,
                "tab_switches": 0,
                "answers": [],
                "overall_score": None,
                "cheating_flags": [],
            })
    await db.interviews.update_one(
        {"_id": obj_id(interview_id)},
        {"$addToSet": {"assigned_candidates": {"$each": [obj_id(c) for c in candidate_ids]}}}
    )
    return {"message": f"Assigned to {len(candidate_ids)} candidates"}


# ── Sessions & Monitoring ────────────────────────────────────────────────────
@router.get("/sessions")
async def list_sessions(admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.sessions.find().sort("started_at", -1)
    sessions = []
    async for s in cursor:
        candidate = await db.users.find_one({"_id": s["candidate_id"]})
        interview = await db.interviews.find_one({"_id": s["interview_id"]})
        sessions.append({
            "id": str(s["_id"]),
            "candidate_name": candidate["full_name"] if candidate else "Unknown",
            "candidate_email": candidate["email"] if candidate else "Unknown",
            "interview_title": interview["title"] if interview else "Unknown",
            "job_role": interview["job_role"] if interview else "Unknown",
            "status": s["status"],
            "overall_score": s.get("overall_score"),
            "tab_switches": s.get("tab_switches", 0),
            "cheating_flags": s.get("cheating_flags", []),
            "started_at": s.get("started_at"),
            "completed_at": s.get("completed_at"),
        })
    return sessions


# ── Reports ──────────────────────────────────────────────────────────────────
@router.get("/reports")
async def list_reports(admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.reports.find().sort("generated_at", -1)
    reports = []
    async for r in cursor:
        r["id"] = str(r["_id"])
        del r["_id"]
        reports.append(r)
    return reports


@router.get("/reports/{session_id}")
async def get_report(session_id: str, admin=Depends(require_admin), db=Depends(get_db)):
    report = await db.reports.find_one({"session_id": session_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report["id"] = str(report["_id"])
    del report["_id"]
    # Get answer details
    session = await db.sessions.find_one({"_id": obj_id(session_id)})
    if session:
        report["answers"] = session.get("answers", [])
    return report


@router.get("/reports/{session_id}/pdf")
async def download_report_pdf(session_id: str, admin=Depends(require_admin), db=Depends(get_db)):
    report = await db.reports.find_one({"session_id": session_id})
    session = await db.sessions.find_one({"_id": obj_id(session_id)})
    if not report or not session:
        raise HTTPException(status_code=404, detail="Report or session not found")
    candidate = await db.users.find_one({"_id": session["candidate_id"]})

    report_dict = {k: v for k, v in report.items() if k != "_id"}
    if isinstance(report_dict.get("generated_at"), datetime):
        report_dict["generated_at"] = report_dict["generated_at"].strftime("%Y-%m-%d")
    report_dict["app_name"] = "Interviews Portal"

    candidate_dict = {
        "full_name": candidate["full_name"] if candidate else "Unknown",
        "email": candidate["email"] if candidate else "Unknown",
    }
    session_dict = {"status": session["status"]}

    pdf_bytes = generate_report_pdf(report_dict, candidate_dict, session_dict)
    filename = f"report_{candidate_dict['full_name'].replace(' ', '_')}_{session_id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
