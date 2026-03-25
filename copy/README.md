# 🎯 Interviews Portal — AI-Powered Interview Management System

A production-ready, full-stack web application for conducting AI-powered technical interviews.

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS + Framer Motion |
| Backend | Python 3.11 + FastAPI + WebSockets |
| Database | MongoDB (Motor async driver) |
| Auth | JWT (access + refresh tokens) |
| AI | OpenAI GPT-4 |
| PDF | ReportLab |
| Email | aiosmtplib (SMTP) |

---

## ⚡ Quick Start (Local Development)

### 1. Clone & Setup

```bash
cd "TimePass Project/copy"
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# ✏️ Edit .env — add your MongoDB URL, OpenAI key, SMTP credentials

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

> The server seeds a default admin on first run:
> - Email: `admin@interviewsportal.com`
> - Password: `Admin@123456`

### 3. Frontend

```bash
cd frontend
npm install     # already done if you ran setup
npm run dev
```

Visit: **http://localhost:5173**

---

## 📱 Pages

| URL | Description |
|---|---|
| `/` | Landing page |
| `/candidate/login` | Candidate login (credentials from admin) |
| `/admin/login` | Admin login |
| `/interview` | Interview interface (AI questions, timer, anti-cheat) |
| `/interview/complete` | Results page with AI feedback |
| `/admin/dashboard` | Stats + charts |
| `/admin/candidates` | Manage candidates |
| `/admin/interviews` | Create interview sets + AI generator |
| `/admin/reports` | Ranked reports + PDF download |
| `/admin/monitor` | Live session monitoring |

---

## 🔑 Environment Variables

### Backend (`.env`)

| Variable | Description |
|---|---|
| `MONGODB_URL` | MongoDB connection string (Atlas or local) |
| `SECRET_KEY` | JWT signing secret (change in production!) |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `SMTP_*` | Gmail/SendGrid SMTP credentials |
| `ADMIN_EMAIL` | Default admin email |
| `ADMIN_PASSWORD` | Default admin password |

### Frontend (`.env`)

| Variable | Default |
|---|---|
| `VITE_API_URL` | `http://localhost:8000` |
| `VITE_WS_URL` | `ws://localhost:8000` |

---

## 🧠 AI Features

- **Question Generation** — `/ai/generate-questions`: GPT-4 generates role-specific questions from job title, difficulty, and skills
- **Answer Evaluation** — `/ai/evaluate-answer`: Scores on relevance, technical accuracy, communication, and confidence (0-10 each)
- **Report Generation** — Auto-generated after interview completion: AI summary, strengths, weaknesses
- **Text-to-Speech** — Browser Web Speech API reads questions aloud
- **Speech-to-Text** — Browser Web Speech API transcribes candidate voice answers

---

## 🛡️ Anti-Cheat System

- Fullscreen enforcement (auto re-enter on exit)
- Tab-switch detection → warning toasts, stored as flags
- 3 violations → auto-submit
- All flags stored per session and visible in admin monitor

---

## 🐳 Docker

```bash
cp backend/.env.example backend/.env
# Edit backend/.env

docker compose up --build
```

Services: MongoDB on 27017, Backend on 8000, Frontend on 5173

---

## 🚀 Deployment

### Vercel (Frontend)
```bash
cd frontend && npm run build
# Deploy /dist to Vercel
```

### Railway (Backend)
```bash
# Link GitHub repo → Railway
# Set env vars from .env in Railway dashboard
# Deploy from main branch
```

### MongoDB Atlas
Free M0 cluster → copy connection string to `MONGODB_URL`

---

## 📁 Project Structure

```
interviews-website/
├── backend/
│   ├── app/
│   │   ├── main.py           ← FastAPI entry + admin seeding
│   │   ├── config.py         ← Settings (pydantic)
│   │   ├── database.py       ← Motor async MongoDB client
│   │   ├── models/           ← Pydantic models (user, interview, report)
│   │   ├── routers/          ← auth, admin, candidate, AI, WebSocket
│   │   ├── services/         ← auth_service, ai_service, email_service, report_service (PDF)
│   │   └── middleware/       ← JWT auth middleware
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx            ← Router with role-based protected routes
│   │   ├── store/authStore.js ← Zustand auth state (persisted)
│   │   ├── api/axios.js       ← Axios with auto token refresh
│   │   ├── pages/             ← Landing, Login, Interview, InterviewComplete
│   │   │   └── admin/         ← Dashboard, Candidates, Interviews, Reports, Monitor
│   │   └── components/        ← AdminLayout, ProtectedRoute
│   └── package.json
└── docker-compose.yml
```
# copy
