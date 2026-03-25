from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class Difficulty(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


class QuestionType(str, Enum):
    technical = "technical"
    behavioral = "behavioral"
    situational = "situational"


class Question(BaseModel):
    question_id: str
    text: str
    type: QuestionType = QuestionType.technical
    time_limit_seconds: int = 120
    order: int


class InterviewDB(BaseModel):
    id: Optional[str] = None
    title: str
    job_role: str
    difficulty: Difficulty = Difficulty.medium
    skills: List[str] = []
    questions: List[Question] = []
    total_time_minutes: int = 30
    assigned_candidates: List[str] = []
    created_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)


class InterviewCreate(BaseModel):
    title: str
    job_role: str
    difficulty: Difficulty = Difficulty.medium
    skills: List[str] = []
    questions: List[Question] = []
    total_time_minutes: int = 30


class InterviewResponse(BaseModel):
    id: str
    title: str
    job_role: str
    difficulty: Difficulty
    skills: List[str]
    questions: List[Question]
    total_time_minutes: int
    assigned_candidates: List[str]
    created_by: str
    created_at: datetime


class SessionStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    flagged = "flagged"


class AnswerSubmit(BaseModel):
    question_id: str
    answer_text: str
    time_taken_seconds: int


class AnswerRecord(BaseModel):
    question_id: str
    answer_text: str
    time_taken_seconds: int
    score: Optional[float] = None
    ai_feedback: Optional[str] = None
    category_scores: Optional[dict] = None


class SessionDB(BaseModel):
    id: Optional[str] = None
    candidate_id: str
    interview_id: str
    status: SessionStatus = SessionStatus.pending
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    tab_switches: int = 0
    answers: List[AnswerRecord] = []
    overall_score: Optional[float] = None
    cheating_flags: List[str] = []


class FlagEvent(BaseModel):
    event_type: str  # "tab_switch" | "fullscreen_exit" | "copy_detected"
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AIGenerateRequest(BaseModel):
    job_role: str
    difficulty: Difficulty = Difficulty.medium
    skills: List[str] = []
    count: int = Field(default=10, ge=1, le=20)


class AIEvaluateRequest(BaseModel):
    question: str
    answer: str
    job_role: str
