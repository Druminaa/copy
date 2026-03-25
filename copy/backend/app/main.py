from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import connect_db, close_db
from app.routers import auth, admin, candidate, ai, ws
from app.config import settings
from contextlib import asynccontextmanager


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    await seed_admin()
    yield
    await close_db()


app = FastAPI(
    title="Interviews Portal API",
    description="AI-powered Interview Management System",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(candidate.router)
app.include_router(ai.router)
app.include_router(ws.router)


@app.get("/")
async def root():
    return {"message": "Interviews Portal API", "version": "1.0.0", "docs": "/docs"}


@app.get("/health")
async def health():
    return {"status": "ok"}


async def seed_admin():
    """Create default admin user if not exists."""
    from app.database import get_db
    from app.services.auth_service import hash_password
    from datetime import datetime
    db = get_db()
    existing = await db.users.find_one({"email": settings.ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "email": settings.ADMIN_EMAIL,
            "full_name": "System Admin",
            "role": "admin",
            "hashed_password": hash_password(settings.ADMIN_PASSWORD),
            "is_active": True,
            "created_at": datetime.utcnow(),
        })
        print(f"✅ Admin seeded: {settings.ADMIN_EMAIL}")
    else:
        print(f"ℹ️  Admin already exists: {settings.ADMIN_EMAIL}")
