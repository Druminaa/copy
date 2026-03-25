from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class CategoryScores(BaseModel):
    relevance: float = 0.0
    technical_accuracy: float = 0.0
    communication: float = 0.0
    confidence: float = 0.0


class ReportDB(BaseModel):
    id: Optional[str] = None
    session_id: str
    candidate_id: str
    interview_id: str
    candidate_name: str
    job_role: str
    overall_score: float
    strengths: List[str] = []
    weaknesses: List[str] = []
    category_scores: CategoryScores
    ai_summary: str
    answers_count: int
    time_taken_minutes: float
    cheating_flags: List[str] = []
    tab_switches: int = 0
    generated_at: datetime = Field(default_factory=datetime.utcnow)


class ReportResponse(BaseModel):
    id: str
    session_id: str
    candidate_id: str
    candidate_name: str
    job_role: str
    overall_score: float
    strengths: List[str]
    weaknesses: List[str]
    category_scores: CategoryScores
    ai_summary: str
    answers_count: int
    time_taken_minutes: float
    cheating_flags: List[str]
    tab_switches: int
    generated_at: datetime
