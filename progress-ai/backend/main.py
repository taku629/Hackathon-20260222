import os
from contextlib import asynccontextmanager
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()  # .env ファイルから環境変数を読み込む

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import Field, Session, SQLModel, create_engine, select

# ---------------------------------------------------------------------------
# DB セットアップ
# ---------------------------------------------------------------------------
DATABASE_URL = "sqlite:///./progress_ai.db"
engine = create_engine(DATABASE_URL, echo=False)


def create_db_and_tables():
    SQLModel.metadata.create_all(engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(lifespan=lifespan)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# SQLModel テーブル定義
# ---------------------------------------------------------------------------
class AssignmentTable(SQLModel, table=True):
    __tablename__ = "assignments"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    title: str
    deadline: str
    target_hours: float


class ProgressTable(SQLModel, table=True):
    __tablename__ = "progress"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    title: str
    hours: float


# ---------------------------------------------------------------------------
# リクエスト / レスポンス用 Pydantic モデル
# ---------------------------------------------------------------------------
class AssignmentCreate(BaseModel):
    user_id: str
    title: str
    deadline: str
    target_hours: float


class AssignmentRead(BaseModel):
    id: int
    user_id: str
    title: str
    deadline: str
    target_hours: float


class ProgressCreate(BaseModel):
    user_id: str
    title: str
    hours: float


class AnalyzeRequest(BaseModel):
    user_id: str


# ---------------------------------------------------------------------------
# エンドポイント
# ---------------------------------------------------------------------------


@app.get("/assignments", response_model=List[AssignmentRead])
def get_assignments(user_id: str):
    """指定ユーザーの課題一覧を取得する"""
    with Session(engine) as session:
        statement = select(AssignmentTable).where(AssignmentTable.user_id == user_id)
        results = session.exec(statement).all()
        return results


@app.post("/assignments", response_model=AssignmentRead)
def add_assignment(assignment: AssignmentCreate):
    """課題を登録する"""
    db_assignment = AssignmentTable(
        user_id=assignment.user_id,
        title=assignment.title,
        deadline=assignment.deadline,
        target_hours=assignment.target_hours,
    )
    with Session(engine) as session:
        session.add(db_assignment)
        session.commit()
        session.refresh(db_assignment)
        return db_assignment


@app.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: int, user_id: str):
    """課題を削除する（自分のデータのみ）"""
    with Session(engine) as session:
        assignment = session.get(AssignmentTable, assignment_id)
        if not assignment:
            raise HTTPException(status_code=404, detail="課題が見つかりません")
        if assignment.user_id != user_id:
            raise HTTPException(
                status_code=403, detail="他のユーザーの課題は削除できません"
            )
        session.delete(assignment)
        session.commit()
        return {"message": "課題を削除しました"}


@app.post("/progress")
def add_progress(progress: ProgressCreate):
    """進捗を記録する"""
    db_progress = ProgressTable(
        user_id=progress.user_id,
        title=progress.title,
        hours=progress.hours,
    )
    with Session(engine) as session:
        session.add(db_progress)
        session.commit()
        return {"message": "進捗を記録しました"}


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    """
    ユーザーの進捗データを元に Gemini API でアドバイスを生成する。
    GEMINI_API_KEY 環境変数が未設定の場合はダミーメッセージを返す。
    """
    user_id = req.user_id

    with Session(engine) as session:
        assignments = session.exec(
            select(AssignmentTable).where(AssignmentTable.user_id == user_id)
        ).all()

        progress_records = session.exec(
            select(ProgressTable).where(ProgressTable.user_id == user_id)
        ).all()

    if not assignments:
        return {
            "ai_message": "まだ課題が登録されていません。まずは課題を追加しましょう！"
        }

    # --- プロンプト用サマリを構築 ---
    total_target = sum(a.target_hours for a in assignments)
    total_progress = sum(p.hours for p in progress_records)
    remaining = max(0.0, total_target - total_progress)
    progress_pct = (total_progress / total_target * 100) if total_target > 0 else 0

    assignment_lines = "\n".join(
        f"  - 「{a.title}」 締切: {a.deadline}、目標時間: {a.target_hours}h"
        for a in assignments
    )
    progress_lines = (
        "\n".join(f"  - 「{p.title}」 記録時間: {p.hours}h" for p in progress_records)
        or "  （まだ進捗なし）"
    )

    prompt = f"""あなたは学習・課題管理をサポートするAIアドバイザーです。
以下のユーザーの課題・進捗情報を元に、具体的で励みになるアドバイスを日本語で200字以内で提供してください。

【登録課題】
{assignment_lines}

【進捗記録】
{progress_lines}

【サマリ】
- 合計目標時間: {total_target:.1f}h
- 合計進捗時間: {total_progress:.1f}h
- 達成率: {progress_pct:.1f}%
- 残り時間: {remaining:.1f}h

アドバイスは短く・具体的に・ポジティブなトーンでお願いします。"""

    # --- Gemini API 呼び出し ---
    api_key = os.environ.get("GEMINI_API_KEY", "")

    if not api_key:
        # API キー未設定時はローカル生成メッセージを返す
        if total_progress == 0:
            msg = f"目標合計は {total_target:.1f} 時間です。最初の一歩を踏み出しましょう！"
        elif total_progress >= total_target:
            msg = f"素晴らしい！目標 {total_target:.1f} 時間を達成しました！お疲れ様でした 🎉"
        else:
            msg = (
                f"現在 {total_progress:.1f}h 進んでいます（達成率 {progress_pct:.1f}%）。"
                f"目標まであと {remaining:.1f}h です。この調子で頑張りましょう！💪"
            )
        return {
            "ai_message": f"🤖 AI分析結果:\n{msg}\n\n※ GEMINI_API_KEY を設定するとリアルな AI アドバイスが届きます！"
        }

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                max_output_tokens=512,
                temperature=0.7,
                thinking_config=types.ThinkingConfig(thinking_budget=0),
            ),
        )
        ai_text = response.text.strip()
        return {"ai_message": f"🤖 AI分析結果:\n{ai_text}"}

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Gemini API の呼び出しに失敗しました: {str(e)}"
        )
