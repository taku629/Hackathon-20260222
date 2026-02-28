from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

app = FastAPI()

# React(フロントエンド)からの通信を許可するCORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # ハッカソン用なので全許可
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# フロントエンドから送られてくるデータの型定義
class Assignment(BaseModel):
    title: str
    deadline: str
    target_hours: float

class Progress(BaseModel):
    title: str
    hours: float

# 一時的なデータベース（辞書のリストとして保存）
assignments_db = []
progress_db = []

@app.get("/assignments")
def get_assignments():
    return assignments_db

@app.post("/assignments")
def add_assignment(assignment: Assignment):
    assignments_db.append(assignment.model_dump())
    return {"message": "課題を追加しました"}

@app.post("/progress")
def add_progress(progress: Progress):
    progress_db.append(progress.model_dump())
    return {"message": "進捗を記録しました"}

@app.post("/analyze")
def analyze():
    # ※ここは一旦ダミーのAIロジックを入れています
    if not assignments_db:
        return {"ai_message": "まだ課題が登録されていません。まずは課題を追加しましょう！"}
    
    total_target = sum(a["target_hours"] for a in assignments_db)
    total_progress = sum(p["hours"] for p in progress_db)
    
    if total_progress == 0:
        msg = f"目標合計は {total_target} 時間です。そろそろ最初のタスクに取り掛かりましょう！"
    elif total_progress >= total_target:
        msg = f"素晴らしい！目標の {total_target} 時間を達成しましたね！お疲れ様でした。"
    else:
        remaining = total_target - total_progress
        msg = f"現在 {total_progress} 時間進んでいます。目標まであと {remaining} 時間です。この調子で頑張りましょう！"

    return {"ai_message": f"🤖 AI分析結果:\n{msg}\n\n※ここに本物のAI APIを連携させます！"}