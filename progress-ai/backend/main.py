from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ルートAPI
@app.get("/")
def root():
    return {"message": "Backend Connected 🚀"}
from pydantic import BaseModel
from datetime import date

class Assignment(BaseModel):
    title: str
    deadline: date
    target_hours: int

class Progress(BaseModel):
    title: str
    hours: int

assignments = []
progress_logs = []

@app.post("/assignments")
def create_assignment(a: Assignment):
    assignments.append(a)
    return a

@app.get("/assignments")
def get_assignments():
    return assignments

@app.post("/progress")
def log_progress(p: Progress):
    progress_logs.append(p)
    return p

@app.post("/analyze")
def analyze():
    if not assignments:
        return {"message": "No assignments yet"}

    total_target = sum(a.target_hours for a in assignments)
    total_done = sum(p.hours for p in progress_logs)

    if total_done < total_target * 0.5:
        status = "⚠️ 遅れ気味。今日は集中して2時間やろう。"
    else:
        status = "✅ 順調！このペースを維持しよう。"

    return {
        "total_target": total_target,
        "total_done": total_done,
        "ai_message": status
    }