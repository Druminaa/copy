from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class UserRole(str, Enum):
    admin = "admin"
    candidate = "candidate"


class UserDB(BaseModel):
    id: Optional[str] = None
    email: EmailStr
    hashed_password: str
    role: UserRole
    full_name: str
    job_role: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    interview_id: Optional[str] = None


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    job_role: Optional[str] = None
    role: UserRole = UserRole.candidate


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    job_role: Optional[str] = None
    is_active: bool
    created_at: datetime
    interview_id: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: str
    full_name: str
