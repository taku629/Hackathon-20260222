import React, { useEffect, useState } from "react";
import { auth, provider, signInWithPopup, signOut } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";

type Assignment = {
  id: number;
  user_id: string;
  title: string;
  deadline: string;
  target_hours: number;
};

export default function App() {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [targetHours, setTargetHours] = useState<number | "">("");
  const [progressTitle, setProgressTitle] = useState("");
  const [progressHours, setProgressHours] = useState<number | "">("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [aiMessage, setAiMessage] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const API = "http://127.0.0.1:8000";

  // ログイン状態の監視
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // ユーザーが変わったら課題を再取得
  useEffect(() => {
    if (user) {
      fetchAssignments();
    } else {
      setAssignments([]);
    }
  }, [user]);

  const fetchAssignments = async () => {
    if (!user) return;
    try {
      const res = await fetch(
        `${API}/assignments?user_id=${encodeURIComponent(user.uid)}`,
      );
      const data = await res.json();
      setAssignments(data);
    } catch (error) {
      console.error("課題の取得に失敗しました", error);
    }
  };

  const addAssignment = async () => {
    if (!user) return;
    if (
      !title.trim() ||
      !deadline ||
      targetHours === "" ||
      Number(targetHours) <= 0
    ) {
      alert("タイトル・締切・目標時間をすべて正しく入力してください。");
      return;
    }
    setIsSubmitting(true);
    try {
      await fetch(`${API}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.uid,
          title,
          deadline,
          target_hours: Number(targetHours),
        }),
      });
      setTitle("");
      setDeadline("");
      setTargetHours("");
      await fetchAssignments();
    } catch (error) {
      console.error("課題の登録に失敗しました", error);
      alert("課題の登録に失敗しました。");
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteAssignment = async (id: number) => {
    if (!user) return;
    if (!window.confirm("この課題を削除しますか？")) return;
    try {
      await fetch(
        `${API}/assignments/${id}?user_id=${encodeURIComponent(user.uid)}`,
        {
          method: "DELETE",
        },
      );
      await fetchAssignments();
    } catch (error) {
      console.error("削除に失敗しました", error);
    }
  };

  const addProgress = async () => {
    if (!user) return;
    if (
      !progressTitle.trim() ||
      progressHours === "" ||
      Number(progressHours) <= 0
    ) {
      alert("課題タイトルと進捗時間を正しく入力してください。");
      return;
    }
    try {
      await fetch(`${API}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.uid,
          title: progressTitle,
          hours: Number(progressHours),
        }),
      });
      setProgressTitle("");
      setProgressHours("");
      alert("進捗を記録しました！");
    } catch (error) {
      console.error("進捗記録に失敗しました", error);
      alert("進捗の記録に失敗しました。");
    }
  };

  const analyze = async () => {
    if (!user) return;
    setIsAnalyzing(true);
    setAiMessage("");
    try {
      const res = await fetch(`${API}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.uid }),
      });
      const data = await res.json();
      setAiMessage(data.ai_message);
    } catch (error) {
      console.error("分析に失敗しました", error);
      setAiMessage(
        "⚠️ 分析に失敗しました。バックエンドが起動しているか確認してください。",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("ログインエラー:", error);
      alert("ログインに失敗しました。設定を確認してください。");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAiMessage("");
  };

  // 締切までの残り日数を計算
  const getDaysLeft = (deadline: string): { text: string; color: string } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(deadline);
    const diff = Math.ceil(
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diff < 0)
      return { text: `${Math.abs(diff)}日超過`, color: "text-red-400" };
    if (diff === 0) return { text: "今日が締切！", color: "text-orange-400" };
    if (diff <= 3) return { text: `あと${diff}日`, color: "text-yellow-400" };
    return { text: `あと${diff}日`, color: "text-emerald-400" };
  };

  // ローディング中
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400 text-lg animate-pulse">
          読み込み中...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6 md:p-12 font-sans selection:bg-blue-500/30">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* ヘッダー＆ログインボタン */}
        <header className="flex flex-col md:flex-row justify-between items-center pb-4 border-b border-slate-700/50 gap-4">
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
              🚀 Progress AI
            </h1>
            <p className="text-slate-400 mt-2">
              あなたのタスクと進捗をスマートに管理
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right hidden md:block">
                  <p className="text-sm font-bold text-slate-200">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
                <img
                  src={user.photoURL || ""}
                  alt="User Avatar"
                  onClick={handleLogout}
                  title="クリックでログアウト"
                  className="w-12 h-12 rounded-full shadow-lg border-2 border-slate-800 ring-2 ring-blue-500/50 cursor-pointer hover:opacity-75 hover:ring-red-400/70 transition-all duration-200"
                />
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="bg-white text-slate-900 font-bold py-2 px-5 rounded-full hover:bg-slate-100 active:scale-95 transition-all shadow-lg text-sm flex items-center gap-2"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Googleでログイン
              </button>
            )}
          </div>
        </header>

        {/* ── ログインしていない場合のガード ── */}
        {!user ? (
          <div className="flex flex-col items-center justify-center py-20 gap-6 text-center">
            <div className="text-6xl">🔒</div>
            <div>
              <p className="text-xl font-bold text-slate-200">
                ログインしてください
              </p>
              <p className="text-slate-400 mt-2 text-sm">
                Progress AI を使うには Google アカウントでのログインが必要です。
              </p>
            </div>
            <button
              onClick={handleLogin}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-3 px-8 rounded-full hover:opacity-90 active:scale-95 transition-all shadow-xl flex items-center gap-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="white"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="white"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="white"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="white"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Googleでログイン
            </button>
          </div>
        ) : (
          <>
            {/* ── 課題登録フォーム ── */}
            <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50">
              <h2 className="text-xl font-bold mb-5 text-white flex items-center gap-2">
                📝 <span>課題登録</span>
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                    課題タイトル
                  </label>
                  <input
                    type="text"
                    placeholder="例: 機械学習レポート"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/70 transition"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                      締切日
                    </label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/70 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                      目標時間 (h)
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      placeholder="例: 10"
                      value={targetHours}
                      onChange={(e) =>
                        setTargetHours(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                      className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/70 transition"
                    />
                  </div>
                </div>
                <button
                  onClick={addAssignment}
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl active:scale-[0.98] transition-all shadow-md"
                >
                  {isSubmitting ? "登録中..." : "＋ 課題を登録"}
                </button>
              </div>
            </section>

            {/* ── 登録済み課題リスト ── */}
            <section>
              <h2 className="text-xl font-bold mb-4 text-white flex items-center gap-2">
                📚 <span>登録済み課題</span>
                <span className="ml-auto text-sm font-normal bg-slate-700 px-2.5 py-0.5 rounded-full text-slate-300">
                  {assignments.length} 件
                </span>
              </h2>

              {assignments.length === 0 ? (
                <div className="bg-slate-800/50 border border-dashed border-slate-700 rounded-2xl py-12 text-center text-slate-500">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="text-sm">まだ課題が登録されていません。</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {assignments.map((assignment) => {
                    const daysLeft = getDaysLeft(assignment.deadline);
                    return (
                      <div
                        key={assignment.id}
                        className="bg-slate-800 border border-slate-700/60 rounded-2xl p-5 shadow-lg hover:border-slate-600 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-base font-bold text-slate-100 truncate">
                              {assignment.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 mt-2">
                              <span className="flex items-center gap-1 text-xs text-slate-400">
                                📅
                                <span>{assignment.deadline}</span>
                              </span>
                              <span
                                className={`text-xs font-semibold ${daysLeft.color}`}
                              >
                                {daysLeft.text}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <p className="text-lg font-extrabold text-blue-400">
                                {assignment.target_hours}
                                <span className="text-xs font-normal text-slate-400 ml-0.5">
                                  h
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">目標</p>
                            </div>
                            <button
                              onClick={() => deleteAssignment(assignment.id)}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                              title="削除"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ── 進捗記録フォーム ── */}
            <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50">
              <h2 className="text-xl font-bold mb-5 text-white flex items-center gap-2">
                ⏱️ <span>進捗を記録</span>
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                    課題タイトル
                  </label>
                  <input
                    type="text"
                    placeholder="例: 機械学習レポート"
                    value={progressTitle}
                    onChange={(e) => setProgressTitle(e.target.value)}
                    list="assignment-titles"
                    className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/70 transition"
                  />
                  <datalist id="assignment-titles">
                    {assignments.map((a) => (
                      <option key={a.id} value={a.title} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                    作業時間 (h)
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    placeholder="例: 2.5"
                    value={progressHours}
                    onChange={(e) =>
                      setProgressHours(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/70 transition"
                  />
                </div>
                <button
                  onClick={addProgress}
                  className="w-full bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-bold py-3 rounded-xl active:scale-[0.98] transition-all shadow-md"
                >
                  ✅ 進捗を記録
                </button>
              </div>
            </section>

            {/* ── AI 分析 ── */}
            <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50">
              <h2 className="text-xl font-bold mb-4 text-white flex items-center gap-2">
                🤖 <span>AI 進捗分析</span>
              </h2>
              <p className="text-slate-400 text-sm mb-5">
                登録した課題と進捗データをもとに、AI
                が具体的なアドバイスを提供します。
              </p>
              <button
                onClick={analyze}
                disabled={isAnalyzing}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <svg
                      className="animate-spin w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z"
                      />
                    </svg>
                    AI が分析中...
                  </>
                ) : (
                  "✨ AI に分析してもらう"
                )}
              </button>

              {aiMessage && (
                <div className="mt-5 bg-slate-700/50 border border-slate-600/50 rounded-xl p-5">
                  <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                    {aiMessage}
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="text-center text-slate-600 text-xs pt-4 pb-2">
          Progress AI &copy; {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
